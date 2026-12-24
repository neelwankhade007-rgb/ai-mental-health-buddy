import test from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  DEFAULT_ANALYSIS,
  handleCrisisGate,
  isValidSessionId,
  parseAnalysis,
  resolveSessionLanguage,
  validateChatOptions,
} from "../services/ai.js";
import { CRISIS_RESPONSE } from "../prompts.js";

function createMockRes() {
  const headers = {};
  const chunks = [];
  let ended = false;
  let statusCode = 200;
  let jsonBody = null;

  return {
    headersSent: false,
    setHeader(key, value) {
      headers[key] = value;
    },
    write(chunk) {
      this.headersSent = true;
      chunks.push(chunk);
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      jsonBody = body;
      ended = true;
      return this;
    },
    end() {
      ended = true;
    },
    get statusCode() {
      return statusCode;
    },
    get jsonBody() {
      return jsonBody;
    },
    get headers() {
      return headers;
    },
    get chunks() {
      return chunks;
    },
    get ended() {
      return ended;
    },
    getEvents() {
      return chunks
        .map((c) => c.trim())
        .filter((c) => c.startsWith("data: "))
        .map((c) => JSON.parse(c.slice(6)));
    },
  };
}

test("parseAnalysis returns validated object for valid analyzer JSON", () => {
  const input = JSON.stringify({
    emotion: "Stressed",
    valence: 22,
    arousal: 84,
    sarcasm: false,
    language: "Hinglish",
    intent: "venting",
    crisis: false,
    profanity: false,
    reason: "User hasn't studied for an upcoming exam.",
  });

  const result = parseAnalysis(input);
  assert.deepEqual(result, JSON.parse(input));
});

test("parseAnalysis preserves crisis: true and sarcasm: true", () => {
  const input = JSON.stringify({
    emotion: "Overwhelmed",
    valence: 5,
    arousal: 90,
    sarcasm: true,
    language: "English",
    intent: "support_seeking",
    crisis: true,
    profanity: false,
    reason: "User expresses wanting to disappear.",
  });

  const result = parseAnalysis(input);
  assert.equal(result.crisis, true);
  assert.equal(result.sarcasm, true);
  assert.equal(result.emotion, "Overwhelmed");
});

test("parseAnalysis falls back to neutral default on malformed JSON", () => {
  assert.deepEqual(parseAnalysis("not json at all"), DEFAULT_ANALYSIS);
  assert.deepEqual(parseAnalysis(""), DEFAULT_ANALYSIS);
  assert.deepEqual(parseAnalysis(null), DEFAULT_ANALYSIS);
});

test("parseAnalysis falls back to neutral default on invalid schema values", () => {
  const invalidEmotion = JSON.stringify({
    emotion: "Sarcastic", // intentionally not in analyzer enum
    valence: 20,
    arousal: 70,
    sarcasm: true,
    language: "English",
    intent: "venting",
    crisis: false,
    profanity: false,
    reason: "Invalid emotion label.",
  });
  assert.deepEqual(parseAnalysis(invalidEmotion), DEFAULT_ANALYSIS);

  const outOfRangeValence = JSON.stringify({
    emotion: "Happy",
    valence: 150,
    arousal: 50,
    sarcasm: false,
    language: "English",
    intent: "statement",
    crisis: false,
    profanity: false,
    reason: "Valence out of range.",
  });
  assert.deepEqual(parseAnalysis(outOfRangeValence), DEFAULT_ANALYSIS);
});

test("handleCrisisGate streams safety message with Tele-MANAS and 112 when crisis is true", () => {
  const res = createMockRes();
  const analytics = {
    emotion: "Sad",
    valence: 5,
    arousal: 60,
    sarcasm: false,
    language: "English",
    intent: "support_seeking",
    crisis: true,
    profanity: false,
    reason: "User mentioned self-harm.",
  };

  const triggered = handleCrisisGate(analytics, res);
  assert.equal(triggered, true);
  assert.equal(res.ended, true);
  assert.equal(res.headers["Content-Type"], "text/event-stream");

  const events = res.getEvents();
  assert.equal(events[0].type, "analytics");
  assert.equal(events[0].analytics.crisis, true);

  assert.equal(events[1].type, "delta");
  assert.equal(events[1].delta, CRISIS_RESPONSE);
  assert.match(events[1].delta, /14416/);
  assert.match(events[1].delta, /1-800-891-4416/);
  assert.match(events[1].delta, /112/);

  assert.equal(events[2].type, "done");
  assert.equal(events[2].done, true);
  assert.equal(events[2].modelUsed, "safety-gate");
});

test("handleCrisisGate does not intercept when crisis is false", () => {
  const res = createMockRes();
  const triggered = handleCrisisGate({ ...DEFAULT_ANALYSIS, crisis: false }, res);
  assert.equal(triggered, false);
  assert.equal(res.chunks.length, 0);
  assert.equal(res.ended, false);
});

test("validateChatOptions falls back to defaults for invalid sensitivity/tone/language/model", () => {
  const allowedModels = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"];
  const validated = validateChatOptions(
    {
      sensitivity: "EXTREME",
      tone: "rude",
      language: "zz",
      model: "nonexistent/model",
      detectMood: false,
    },
    allowedModels
  );

  assert.deepEqual(validated, {
    sensitivity: "medium",
    tone: "empathetic",
    language: "auto",
    model: "openai/gpt-oss-120b",
    detectMood: false,
  });
});

test("detectMood=false still returns crisis: true for a crisis message via keyword backstop", async () => {
  const allowedModels = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
  const { detectMood } = validateChatOptions({ detectMood: false }, allowedModels);
  assert.equal(detectMood, false);

  const mockClient = {
    chat: {
      completions: {
        create: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  emotion: "Sad",
                  valence: 15,
                  arousal: 60,
                  sarcasm: false,
                  language: "English",
                  intent: "support_seeking",
                  crisis: false, // simulate analyzer miss
                  profanity: false,
                  reason: "User sounds distressed.",
                }),
              },
            },
          ],
        }),
      },
    },
  };

  const analytics = await analyze("I want to die tonight", [], {
    client: mockClient,
    models: ["openai/gpt-oss-20b"],
  });
  assert.equal(analytics.crisis, true);

  const res = createMockRes();
  assert.equal(handleCrisisGate(analytics, res), true);
});

test("DELETE /api/session/:sessionId rejects non-UUID with 400 and deletes valid UUID", async () => {
  let deletedId = null;
  const mockSessionModel = {
    async deleteOne({ sessionId }) {
      deletedId = sessionId;
      return { deletedCount: 1 };
    },
  };

  async function deleteSessionHandler(req, res) {
    const { sessionId } = req.params;
    if (!isValidSessionId(sessionId)) {
      return res.status(400).json({ error: "Invalid sessionId format. Expected UUID." });
    }
    await mockSessionModel.deleteOne({ sessionId });
    return res.json({ ok: true });
  }

  // Invalid sessionId -> 400
  const badRes = createMockRes();
  await deleteSessionHandler({ params: { sessionId: "not-a-uuid" } }, badRes);
  assert.equal(badRes.statusCode, 400);
  assert.equal(deletedId, null);

  // Valid UUID -> 200 { ok: true } and deletes session
  const validUuid = "550e8400-e29b-41d4-a716-446655440000";
  const okRes = createMockRes();
  await deleteSessionHandler({ params: { sessionId: validUuid } }, okRes);
  assert.equal(okRes.statusCode, 200);
  assert.deepEqual(okRes.jsonBody, { ok: true });
  assert.equal(deletedId, validUuid);
});

test("resolveSessionLanguage mirrors user language/script directly and asks on ambiguous romanized text", () => {
  // Hinglish -> Hinglish
  const hinglish = resolveSessionLanguage({
    message: "me to thik hu",
    settingLanguage: "auto",
    detectedLanguage: "Hinglish",
  });
  assert.equal(hinglish.replyLanguage, "Hinglish");
  assert.match(hinglish.scriptRule, /Hinglish/);

  // Explicit Japanese script -> Japanese script directly
  const japanese = resolveSessionLanguage({
    message: "こんにちは、今日はちょっと疲れました",
    settingLanguage: "auto",
    detectedLanguage: "Japanese",
  });
  assert.equal(japanese.replyLanguage, "Japanese");
  assert.match(japanese.scriptRule, /native script/);

  // Romanized Korean -> Korean (romanized allowed)
  const korean = resolveSessionLanguage({
    message: "jeu irumeun neel imnida",
    settingLanguage: "auto",
    detectedLanguage: "Korean",
  });
  assert.equal(korean.replyLanguage, "Korean");

  // Ambiguous romanized text -> ask in English
  const ambiguous = resolveSessionLanguage({
    message: "asdflk zxqwe",
    settingLanguage: "auto",
    detectedLanguage: "Unknown",
  });
  assert.equal(ambiguous.replyLanguage, "English");
  assert.equal(ambiguous.ambiguous, true);
  assert.match(ambiguous.scriptRule, /unclear/i);

  // Explicit Settings dropdown overrides auto, stays locked, and allows both script & romanized
  const forcedJa = resolveSessionLanguage({
    message: "me to thik hu",
    settingLanguage: "ja",
    detectedLanguage: "Hinglish",
  });
  assert.equal(forcedJa.replyLanguage, "Japanese");
  assert.match(forcedJa.scriptRule, /SELECTED LANGUAGE: Always reply in Japanese/);
  assert.match(forcedJa.scriptRule, /romanized and native script are allowed/);

  const validLangs = validateChatOptions({ language: "ko" }, ["openai/gpt-oss-120b"]);
  assert.equal(validLangs.language, "ko");
});
