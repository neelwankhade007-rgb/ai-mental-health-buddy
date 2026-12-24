import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import dns from "dns";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";
import authRouter from "./routes/auth.js";
import { Session } from "./models/Session.js";
import { RESPONDER_PROMPT } from "./prompts.js";
import {
  analyze,
  handleCrisisGate,
  isValidSessionId,
  refreshSummary,
  resolveSessionLanguage,
  streamWithFallback,
  validateChatOptions,
} from "./services/ai.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fix Node.js Windows SRV DNS resolution issues for MongoDB Atlas (Windows only)
if (process.platform === "win32") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch (e) {
    console.warn("DNS custom servers fallback warning:", e.message);
  }
}

dotenv.config();

const DEFAULT_MODEL_ENTRIES = [
  { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Flagship)" },
  { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B (Fast & Instant)" },
  { id: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B (Balanced)" },
];

function loadModelEntries() {
  try {
    const filePath = path.join(__dirname, "models.json");
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.models) && parsed.models.length > 0) {
      return parsed.models;
    }
  } catch (err) {
    console.warn("models.json missing or invalid, using fallback list:", err.message);
  }
  return DEFAULT_MODEL_ENTRIES;
}

const MODEL_ENTRIES = loadModelEntries();

// Active Groq Models
const MODELS = {
  analyzer: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"],
  responder: MODEL_ENTRIES.map((m) => m.id),
  summary: "openai/gpt-oss-20b",
  safety: "openai/gpt-oss-safeguard-20b",
  inputGuard: "llama-prompt-guard-2-86m", // verify exact ID in Groq Console
};

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGINS = (
  process.env.CLIENT_ORIGIN ||
  process.env.FRONTEND_ORIGIN ||
  "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || CLIENT_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
  })
);
app.use(express.json());

// Connect MongoDB Atlas
const mongoURI = process.env.MONGODB_URI;
if (mongoURI) {
  mongoose
    .connect(mongoURI)
    .then(() => console.log("Connected to MongoDB Atlas 🍃"))
    .catch((err) => console.error("❌ MongoDB Atlas Connection Error:", err.message));
} else {
  console.warn("⚠️ MONGODB_URI not found in environment variables.");
}

// Routes
app.use("/api/auth", authRouter);

app.get("/api/models", (req, res) => {
  res.json({ models: MODEL_ENTRIES });
});

app.get("/api/health", async (req, res) => {
  try {
    const dbConnected = mongoose.connection.readyState === 1;
    if (dbConnected) {
      await mongoose.connection.db.admin().ping();
    }
    res.json({
      status: "ok",
      dbConnected,
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      dbConnected: false,
      error: err.message,
    });
  }
});

app.delete("/api/session/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!isValidSessionId(sessionId)) {
      return res.status(400).json({ error: "Invalid sessionId format. Expected UUID." });
    }
    await Session.deleteOne({ sessionId });
    return res.json({ ok: true });
  } catch (error) {
    console.error("Delete session error:", error);
    return res.status(500).json({ error: error.message || "Failed to delete session." });
  }
});

const openai = new OpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: process.env.GROQ_API_KEY || "",
});

const NO_PROFANITY_REGEX = /no ?profanity|gali mat|don't cuss|stop (cussing|swearing)/i;

app.post("/chat", async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required." });
    }

    const { sensitivity, tone, language, detectMood, model: selectedModel } =
      validateChatOptions(req.body, MODELS.responder);

    const effectiveSessionId = sessionId ? String(sessionId) : "default";
    const session = await Session.findOrCreate(effectiveSessionId);

    // Always run the crisis check (analyzer + keyword backstop) regardless of detectMood
    const analytics = await analyze(message, session.recentTurns.slice(-3), {
      client: openai,
      models: MODELS.analyzer,
    });

    if (handleCrisisGate(analytics, res)) {
      return;
    }

    const { replyLanguage, scriptRule } = resolveSessionLanguage({
      message,
      settingLanguage: language,
      detectedLanguage: analytics.language,
    });
    session.flags.language = replyLanguage;
    session.flags.pendingLanguage = "";

    const contextParts = [
      `Tone: ${tone}. ${scriptRule}`,
      `Sensitivity: ${sensitivity}.`,
      `Session summary: ${session.summary}`,
      `Flags: ${JSON.stringify(session.flags)}`,
    ];

    if (detectMood) {
      contextParts.push(
        `Mood trail: ${JSON.stringify(session.moodTrail)}`,
        `Current analysis: ${JSON.stringify(analytics)}`
      );
    }

    const messages = [
      { role: "system", content: RESPONDER_PROMPT },
      {
        role: "system",
        content: contextParts.join("\n"),
      },
      ...session.recentTurns.slice(-8),
      { role: "user", content: message },
    ];

    const priorityList = [
      selectedModel,
      ...MODELS.responder.filter((m) => m !== selectedModel),
    ];

    const { text } = await streamWithFallback(
      messages,
      res,
      detectMood ? analytics : null,
      {
        client: openai,
        models: priorityList,
      }
    );

    session.recentTurns.push(
      { role: "user", content: message },
      { role: "assistant", content: text }
    );
    if (detectMood) {
      session.moodTrail = [...session.moodTrail, analytics].slice(-5);
    }
    if (NO_PROFANITY_REGEX.test(message)) {
      session.flags.noProfanity = true;
    }
    await session.save();

    if (session.recentTurns.length > 20) {
      await refreshSummary(session, { client: openai, model: MODELS.summary });
    }
  } catch (error) {
    console.error("Chat route error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message });
    }
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT} 🚀`));
