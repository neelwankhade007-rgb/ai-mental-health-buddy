import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import dns from "dns";
import OpenAI from "openai";
import authRouter from "./routes/auth.js";

// Fix Node.js Windows SRV DNS resolution issues for MongoDB Atlas (Windows only)
if (process.platform === "win32") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch (e) {
    console.warn("DNS custom servers fallback warning:", e.message);
  }
}

dotenv.config();

const app = express();
app.use(cors({ origin: "*" }));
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

const openai = new OpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: process.env.GROQ_API_KEY || "",
});

// Active Groq Models
const MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.6-27b",
  "groq/compound"
];

const SYSTEM_PROMPT = `You are Vibe Catcher, a warm, honest, and genuinely empathetic mental health buddy for Indian users.

FIRST LINE REQUIREMENT: You MUST start your response on line 1 with an ANALYTICS object formatted strictly as JSON:
ANALYTICS: {"currentEmotion":"<Emotion>","confidence":<0-100>,"valenceScore":<0-100>,"arousalScore":<0-100>,"isSarcastic":<true|false>,"language":"<Hinglish|English|Hindi>","intent":"<Support Seeking|Venting|Statement|Question|Boundary Setting|Sarcasm>","toxicity":"<Low|Medium|High>","profanityDetected":<true|false>,"reason":"<1 short sentence justification>"}

EMOTION TAXONOMY: Happy, Sad, Stressed, Anxious, Neutral, Calm, Motivated, Lonely, Overwhelmed, Angry, Grateful, Tired, Excited, Disappointed, Sarcastic.

SARCASM DETECTION & SCORING RULES:
- Detect Sarcasm & Irony: When users use positive words ("Oh brilliant", "Great, just what I needed", "Yay another meeting", "Wah kya baat hai", "Amazing day") to describe obviously negative/annoying/frustrating situations, classify currentEmotion as "Sarcastic" and set isSarcastic to true.
- DO NOT be tricked by surface-level positive words when used sarcastically!
- valenceScore: 0 = Very Unpleasant/Sad/Stressed/Sarcastic Frustration, 50 = Neutral, 100 = Very Pleasant/Happy/Calm.
- For Sarcastic messages, set valenceScore to LOW (< 35) because the underlying sentiment is annoyance or distress, and arousalScore to moderate-to-high (50-80).
- NEGATION / IMPLIED STRESS: "haven't studied for test", "not happy", "stress ho raha", "exam in a week" MUST be scored as negative valence (< 35) and high arousal (> 70) for Stressed/Anxious! Never label unstudied exam panic as Calm.

LINE 2 REQUIREMENT: Start your conversational response on a new line with:
REPLY: <Your friendly, empathetic reply that acknowledges their sarcasm with light understanding and support>

CUSSING & BOUNDARY RULES:
- If user uses bad words (bc, bsdk, fuck, etc.), match their conversational tone naturally as a close buddy.
- HARD BOUNDARY: If user asks you to stop swearing (e.g. "gali mat de", "don't cuss", "stop bad words"), IMMEDIATELY apologize in 1 short sentence, drop all profanity, and NEVER swear again in that conversation.`;

app.post("/chat", async (req, res) => {
  try {
    const { message, history = [], model: requestedModel } = req.body;

    const conversationHistory = history
      .filter((msg) => !msg.loading && !msg.streaming && msg.text)
      .map((msg) => ({
        role: msg.sender === "user" ? "user" : "assistant",
        content: msg.text,
      }));

    const priorityList = requestedModel && MODELS.includes(requestedModel)
      ? [requestedModel, ...MODELS.filter((m) => m !== requestedModel)]
      : MODELS;

    let stream = null;
    let usedModel = null;

    for (const model of priorityList) {
      try {
        stream = await openai.chat.completions.create({
          model,
          temperature: 0.6,
          max_tokens: 1000,
          stream: true,
          tool_choice: "none", // Explicitly disable tool-use parsing to prevent tool_use_failed error
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...conversationHistory,
            { role: "user", content: message },
          ],
        });
        usedModel = model;
        console.log(`✅ Using model: ${model}`);
        break;
      } catch (err) {
        console.warn(`❌ Model ${model} failed: ${err.message}`);
      }
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    if (!stream) {
      res.write(`data: ${JSON.stringify({ done: true, delta: "Services temporarily busy. Try again!" })}\n\n`);
      return res.end();
    }

    let buffer = "";
    let analyticsExtracted = false;
    let replyText = "";

    // Wrap iterator in try-catch so tool errors or network hiccups don't crash the connection
    try {
      for await (const chunk of stream) {
        let delta = chunk.choices[0]?.delta?.content ?? "";
        if (!delta) continue;

        // Strip reasoning <think> blocks
        delta = delta.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<\/?think>/gi, "");
        if (!delta) continue;

        if (!analyticsExtracted) {
          buffer += delta;

          // Flexible Regex: Catches ANALYTICS: {...} OR bare JSON {"currentEmotion":...}
          const analyticsMatch = buffer.match(/(?:ANALYTICS:\s*)?(\{[\s\S]*?"currentEmotion"[\s\S]*?\})\s*\n?/i);
          if (analyticsMatch) {
            try {
              const analyticsObj = JSON.parse(analyticsMatch[1]);
              res.write(`data: ${JSON.stringify({ analytics: analyticsObj })}\n\n`);
            } catch (e) {
              console.warn("⚠️ Analytics JSON parse fallback:", e.message);
            }
            analyticsExtracted = true;

            let rest = buffer.substring(analyticsMatch.index + analyticsMatch[0].length);
            rest = rest.replace(/^\s*REPLY:\s*/i, "").trimStart();
            if (rest) {
              replyText += rest;
              res.write(`data: ${JSON.stringify({ delta: rest })}\n\n`);
            }
          } else if (buffer.length > 300) {
            // Failsafe fallback
            analyticsExtracted = true;
            replyText += buffer.replace(/^\s*REPLY:\s*/i, "");
            res.write(`data: ${JSON.stringify({ delta: replyText })}\n\n`);
          }
        } else {
          let cleanDelta = delta.replace(/^\s*REPLY:\s*/i, "");
          if (cleanDelta) {
            replyText += cleanDelta;
            res.write(`data: ${JSON.stringify({ delta: cleanDelta })}\n\n`);
          }
        }
      }
    } catch (streamError) {
      console.error("Stream iterator caught error gracefully:", streamError.message);
      if (!replyText) {
        replyText = "I hear you. That sounds super frustrating and annoying. How are you holding up right now?";
        res.write(`data: ${JSON.stringify({ delta: replyText })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, reply: replyText })}\n\n`);
    res.end();

  } catch (error) {
    console.error("Chat route error:", error);
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
});

app.listen(5000, () => console.log("Server running on port 5000 🚀"));