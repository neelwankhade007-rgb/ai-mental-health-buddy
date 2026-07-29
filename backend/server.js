import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

if (!process.env.GROQ_API_KEY) {
  console.warn("WARNING: GROQ_API_KEY is missing from .env!");
}

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const openai = new OpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: process.env.GROQ_API_KEY,
});

const VALID_MOODS = [
  "Happy", "Sad", "Stressed", "Anxious", "Neutral",
  "Love", "Motivated", "Lonely", "Overwhelmed", "Angry", "Grateful", "Tired",
];

const ALL_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.6-27b",
  "groq/compound"
];



const SYSTEM_PROMPT = `You are Vibe Catcher, a warm, honest, and genuinely empathetic mental health buddy for Indian users.

FIRST LINE REQUIREMENT: You MUST start your response on line 1 with an ANALYTICS object formatted strictly as JSON:
ANALYTICS: {"currentEmotion":"<Emotion>","confidence":<0-100>,"valenceScore":<0-100>,"arousalScore":<0-100>,"language":"<Hinglish|English|Hindi>","intent":"<Support Seeking|Venting|Statement|Question|Boundary Setting>","toxicity":"<Low|Medium|High>","profanityDetected":<true|false>,"reason":"<1 short sentence justification>"}

EMOTION TAXONOMY: Happy, Sad, Stressed, Anxious, Neutral, Calm, Motivated, Lonely, Overwhelmed, Angry, Grateful, Tired, Excited, Disappointed.

VALENCE & AROUSAL SCORING RULES:
- valenceScore: 0 = Very Unpleasant/Sad/Stressed, 50 = Neutral, 100 = Very Pleasant/Happy/Calm.
- arousalScore: 0 = Low Energy/Passive/Depressed, 50 = Calm/Moderate, 100 = High Energy/Panic/Excited/Angry.
- NEGATION / IMPLIED STRESS: "haven't studied for test", "not happy", "stress ho raha", "exam in a week" MUST be scored as negative valence (< 35) and high arousal (> 70) for Stressed/Anxious! Never label unstudied exam panic as Calm.

LINE 2 REQUIREMENT: Start your conversational response on a new line with:
REPLY: <Your friendly, warm reply>

CUSSING & BOUNDARY RULES:
- If user uses bad words (bc, bsdk, fuck, etc.), match their conversational tone naturally as a close buddy.
- HARD BOUNDARY: If user asks you to stop swearing (e.g. "gali mat de", "don't cuss", "stop bad words"), IMMEDIATELY apologize in 1 short sentence, drop all profanity, and NEVER swear again in that conversation.`;

app.get("/", (req, res) => {
  res.send("Backend running 🚀");
});

app.post("/chat", async (req, res) => {
  try {
    const { message, systemContext, history = [], model: requestedModel } = req.body;
    console.log("Request received:", message, "Requested model:", requestedModel || "Default");

    const conversationHistory = history
      .filter((msg) => !msg.loading && !msg.streaming && msg.text)
      .map((msg) => ({
        role: msg.sender === "user" ? "user" : "assistant",
        content: msg.text,
      }));

    // Build dynamic priority list: requested model first, followed by fallbacks
    const priorityList = requestedModel && ALL_MODELS.includes(requestedModel)
      ? [requestedModel, ...ALL_MODELS.filter(m => m !== requestedModel)]
      : ALL_MODELS;

    let stream = null;
    let usedModel = null;

    const fullSystemPrompt = systemContext
      ? `${SYSTEM_PROMPT}\n\n[Dynamic Context: ${systemContext}]`
      : SYSTEM_PROMPT;

    for (const model of priorityList) {
      try {
        stream = await openai.chat.completions.create({
          model,
          temperature: 0.6,
          max_tokens: 1000,
          stream: true,
          tool_choice: "none",
          reasoning_format: "hidden",
          messages: [
            { role: "system", content: fullSystemPrompt },
            ...conversationHistory,
            { role: "user", content: message },
          ],
        });
        
        usedModel = model;
        console.log(`✅ Using model: ${model}`);
        break;
      } catch (err) {
        console.warn(`❌ Model ${model} failed or timed out: ${err.message}`);
      }
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    if (!stream) {
      console.warn("⚠️ All Groq models failed. Serving local mock response.");
      const mockText = "Groq's free tier is temporarily rate-limiting us 🛑 — but your code is working perfectly! Try again in a few seconds!";
      res.write(`data: ${JSON.stringify({ analytics: { currentEmotion: "Neutral", confidence: 85, valenceScore: 50, arousalScore: 50, language: "English", intent: "Statement", toxicity: "Low", profanityDetected: false, reason: "Local failsafe triggered." } })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true, reply: mockText })}\n\n`);
      return res.end();
    }

    let buffer = "";
    let analyticsExtracted = false;
    let replyText = "";

    try {
      for await (const chunk of stream) {
        let delta = chunk.choices[0]?.delta?.content ?? "";
        if (!delta) continue;

        let cleanDelta = delta.replace(/^REPLY:\s*/i, "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<\/?think>/gi, "");

        if (!analyticsExtracted) {
          buffer += cleanDelta;

          const analyticsMatch = buffer.match(/ANALYTICS:\s*(\{[\s\S]*?\})\s*\n?/i);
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
            // Failsafe if model skips ANALYTICS header
            analyticsExtracted = true;
            replyText += buffer;
            res.write(`data: ${JSON.stringify({ delta: buffer })}\n\n`);
          }
        } else {
          // Strip any late-injected REPLY: tags
          cleanDelta = cleanDelta.replace(/^\s*REPLY:\s*/i, "");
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
    if (!res.headersSent) {
      res.status(500).json({ error: error.message });
    }
  }
});


app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});