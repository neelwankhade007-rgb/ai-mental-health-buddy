import { z } from "zod";
import { ANALYZER_PROMPT, CRISIS_RESPONSE, SUMMARY_PROMPT } from "../prompts.js";

export const EMOTIONS = [
  "Happy",
  "Sad",
  "Stressed",
  "Anxious",
  "Neutral",
  "Calm",
  "Motivated",
  "Lonely",
  "Overwhelmed",
  "Angry",
  "Grateful",
  "Tired",
  "Excited",
  "Disappointed",
];

export const CORE_LANGUAGES = ["English", "Hinglish", "Hindi", "Marathi"];
export const SUPPORTED_LANGUAGES = CORE_LANGUAGES;
export const SUPPORTED_LANGUAGES_LABEL = CORE_LANGUAGES.join(", ");

export const analysisSchema = z.object({
  emotion: z.enum(EMOTIONS),
  valence: z.number().min(0).max(100),
  arousal: z.number().min(0).max(100),
  sarcasm: z.boolean(),
  language: z.string().min(1),
  intent: z.enum(["support_seeking", "venting", "statement", "question", "boundary"]),
  crisis: z.boolean(),
  profanity: z.boolean(),
  reason: z.string().min(1),
});

export const DEFAULT_ANALYSIS = Object.freeze({
  emotion: "Neutral",
  valence: 50,
  arousal: 50,
  sarcasm: false,
  language: "English",
  intent: "statement",
  crisis: false,
  profanity: false,
  reason: "Default neutral fallback.",
});

export const SENSITIVITY_VALUES = ["low", "medium", "high"];
export const TONE_VALUES = ["empathetic", "direct", "gentle"];
export const LANGUAGE_VALUES = ["auto", "en", "hinglish", "hi", "mr", "ja", "ko", "es", "fr", "de"];
export const LANGUAGE_NAMES = {
  en: "English",
  hinglish: "Hinglish",
  hi: "Hindi",
  mr: "Marathi",
  ja: "Japanese",
  ko: "Korean",
  es: "Spanish",
  fr: "French",
  de: "German",
};
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const CRISIS_KEYWORD_REGEX =
  /\b(suicide|suicidal|kill myself|end my life|self[- ]?harm|cut myself|want to die|wanna die|marna chahta|marna chahti|khudkushi)\b/i;

export function hasCrisisKeyword(message) {
  return typeof message === "string" && CRISIS_KEYWORD_REGEX.test(message);
}

export function validateChatOptions(body = {}, allowedModels = []) {
  const sensitivity = SENSITIVITY_VALUES.includes(body.sensitivity)
    ? body.sensitivity
    : "medium";
  const tone = TONE_VALUES.includes(body.tone) ? body.tone : "empathetic";
  const language = LANGUAGE_VALUES.includes(body.language) ? body.language : "auto";
  const detectMood = typeof body.detectMood === "boolean" ? body.detectMood : true;
  const fallbackModel = allowedModels[0] || "openai/gpt-oss-120b";
  const model = allowedModels.includes(body.model) ? body.model : fallbackModel;

  return { sensitivity, tone, language, detectMood, model };
}

export function isValidSessionId(sessionId) {
  return typeof sessionId === "string" && UUID_REGEX.test(sessionId);
}

// Detects scripts outside Latin/Roman (Devanagari, Japanese, Korean, Arabic, Cyrillic, Indic scripts, Thai)
const EXPLICIT_SCRIPT_REGEX =
  /[\u0900-\u0DFF\u0E00-\u0E7F\u0400-\u04FF\u0600-\u06FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/;

export function hasExplicitNonLatinScript(message) {
  return typeof message === "string" && EXPLICIT_SCRIPT_REGEX.test(message);
}

export function resolveSessionLanguage({
  message,
  settingLanguage = "auto",
  detectedLanguage = "English",
}) {
  if (settingLanguage !== "auto" && LANGUAGE_NAMES[settingLanguage]) {
    const langName = LANGUAGE_NAMES[settingLanguage];
    return {
      replyLanguage: langName,
      nextPendingLanguage: "",
      scriptRule: `SELECTED LANGUAGE: Always reply in ${langName}. Do NOT switch to another language automatically. Both romanized and native script are allowed (match whichever script the user uses or asks for).`,
    };
  }

  // settingLanguage === "auto": mirror whatever language & script the user uses
  if (hasExplicitNonLatinScript(message)) {
    return {
      replyLanguage: detectedLanguage || "auto",
      nextPendingLanguage: "",
      scriptRule:
        "Match the user's language and native script directly. If they ask to switch or convert to another language/script, follow that request.",
    };
  }

  if (detectedLanguage === "Unknown") {
    return {
      replyLanguage: "English",
      nextPendingLanguage: "",
      ambiguous: true,
      scriptRule:
        "The user's romanized text is unclear. Briefly ask in English which language they meant, and suggest selecting one from the language menu in the chat bar (English, Hinglish, Hindi, Marathi, Japanese, Korean, Spanish, French, German).",
    };
  }

  return {
    replyLanguage: detectedLanguage || "English",
    nextPendingLanguage: "",
    scriptRule: `Match the user's language and script naturally (detected: ${detectedLanguage || "English"}). Use Hinglish (Roman letters, no Devanagari) for romanized Hindi, Devanagari for Devanagari Hindi, English for English, and any other language/script the user uses or explicitly asks for (e.g. "talk in Japanese" or "convert this to Japanese").`,
  };
}

export function parseAnalysis(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { ...DEFAULT_ANALYSIS };
  }

  try {
    const parsedJson = JSON.parse(rawText);
    const result = analysisSchema.safeParse(parsedJson);
    if (!result.success) {
      return { ...DEFAULT_ANALYSIS };
    }
    return result.data;
  } catch {
    return { ...DEFAULT_ANALYSIS };
  }
}

export function toFrontendAnalytics(a) {
  const intentLabels = {
    support_seeking: "Support Seeking",
    venting: "Venting",
    statement: "Statement",
    question: "Question",
    boundary: "Boundary Setting",
  };

  return {
    // New analyzer schema fields
    ...a,
    // Legacy fields expected by existing frontend (App.jsx / VibeAnalysisDrawer.jsx)
    currentEmotion: a.emotion,
    confidence: 80,
    valenceScore: a.valence,
    arousalScore: a.arousal,
    isSarcastic: a.sarcasm,
    intent: intentLabels[a.intent] || a.intent,
    toxicity: a.crisis ? "High" : a.profanity ? "Medium" : "Low",
    profanityDetected: a.profanity,
  };
}

export function writeSSE(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

export function initSSEHeaders(res) {
  if (!res.headersSent) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
  }
}

export function streamText(res, text, analytics) {
  initSSEHeaders(res);
  if (analytics) {
    writeSSE(res, { type: "analytics", analytics: toFrontendAnalytics(analytics) });
  }
  writeSSE(res, { type: "delta", delta: text });
  writeSSE(res, { type: "done", done: true, reply: text, modelUsed: "safety-gate" });
  res.end();
}

export function handleCrisisGate(analytics, res, crisisText = CRISIS_RESPONSE) {
  if (analytics?.crisis === true) {
    streamText(res, crisisText, analytics);
    return true;
  }
  return false;
}

export async function analyze(message, recentTurns = [], { client, models = ["openai/gpt-oss-20b"] } = {}) {
  const keywordCrisis = hasCrisisKeyword(message);
  const contextLines = recentTurns
    .slice(-3)
    .map((t) => `${t.role}: ${t.content}`)
    .join("\n");

  const userContent = contextLines
    ? `Recent conversation:\n${contextLines}\n\nLatest user message:\n${message}`
    : `Latest user message:\n${message}`;

  for (const model of models) {
    try {
      const completion = await client.chat.completions.create({
        model,
        temperature: 0,
        max_tokens: 1024,
        response_format: { type: "json_object" },
        reasoning_format: "hidden",
        messages: [
          { role: "system", content: ANALYZER_PROMPT },
          { role: "user", content: userContent },
        ],
      });

      const raw = completion.choices[0]?.message?.content ?? "";
      const parsed = parseAnalysis(raw);
      return keywordCrisis ? { ...parsed, crisis: true } : parsed;
    } catch (err) {
      console.warn(`Analyzer model ${model} failed: ${err.message}`);
    }
  }

  return keywordCrisis ? { ...DEFAULT_ANALYSIS, crisis: true } : { ...DEFAULT_ANALYSIS };
}

export async function streamWithFallback(messages, res, analytics, { client, models = [] } = {}) {
  initSSEHeaders(res);
  if (analytics) {
    writeSSE(res, { type: "analytics", analytics: toFrontendAnalytics(analytics) });
  }

  let hasEmittedToken = false;
  let fullText = "";

  for (const model of models) {
    try {
      const stream = await client.chat.completions.create({
        model,
        temperature: 0.6,
        max_tokens: 1000,
        stream: true,
        reasoning_format: "hidden",
        messages,
      });

      console.log(`✅ Streaming with model: ${model}`);

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? "";
        if (!delta) continue;

        hasEmittedToken = true;
        fullText += delta;
        writeSSE(res, { type: "delta", delta });
      }

      writeSSE(res, { type: "done", done: true, reply: fullText, modelUsed: model });
      res.end();
      return { text: fullText, modelUsed: model };
    } catch (err) {
      if (hasEmittedToken) {
        // Never swap models after the first streamed token has been sent
        console.error(`❌ Stream interrupted mid-response on ${model}: ${err.message}`);
        writeSSE(res, {
          type: "error",
          done: true,
          error: "Connection interrupted while generating response. Please try again.",
        });
        res.end();
        return { text: fullText, modelUsed: model };
      }

      console.warn(`❌ Model ${model} failed before first token: ${err.message}`);
    }
  }

  writeSSE(res, {
    type: "error",
    done: true,
    error: "Services temporarily busy. Try again!",
  });
  res.end();
  return { text: "", modelUsed: null };
}

export async function refreshSummary(session, { client, model = "openai/gpt-oss-20b" } = {}) {
  try {
    const transcript = session.recentTurns
      .map((t) => `${t.role}: ${t.content}`)
      .join("\n");

    const promptInput = session.summary
      ? `Previous summary:\n${session.summary}\n\nNew conversation turns:\n${transcript}`
      : `Conversation turns:\n${transcript}`;

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      max_tokens: 300,
      reasoning_format: "hidden",
      messages: [
        { role: "system", content: SUMMARY_PROMPT },
        { role: "user", content: promptInput },
      ],
    });

    const newSummary = completion.choices[0]?.message?.content?.trim();
    if (newSummary) {
      session.summary = newSummary;
      session.recentTurns = session.recentTurns.slice(-8);
      await session.save();
    }
  } catch (err) {
    console.warn(`Summary refresh failed: ${err.message}`);
  }
}
