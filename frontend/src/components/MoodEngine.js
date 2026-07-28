export const BACKEND_MOOD_MAP = {
  "Happy": "Happy",
  "Sad": "Sad",
  "Stressed": "Stressed",
  "Anxious": "Anxious",
  "Neutral": "Neutral",
  "Love": "Happy",
  "Motivated": "Motivated",
  "Lonely": "Sad",
  "Overwhelmed": "Stressed",
  "Angry": "Angry",
  "Grateful": "Calm",
  "Tired": "Tired",
};

export const MOOD_LIST = [
  "Happy", "Neutral", "Sad", "Angry", "Anxious",
  "Stressed", "Excited", "Motivated", "Tired", "Calm"
];

export const isTechnicalOrFactual = (text) => {
  if (!text) return true;
  const clean = text.toLowerCase().trim();
  const techKeywords = [
    "javascript", "python", "html", "css", "code", "function", "api", "database", "sql",
    "git", "npm", "server", "class", "react", "vue", "compile", "bug", "error", "math",
    "equation", "formula", "translate", "translation", "meaning", "define", "what is",
    "how to write", "solve", "factorial", "algorithm", "json", "object", "array",
    "variable", "typescript", "c++", "java", "coding", "programming", "debugging",
    "what time", "how do i", "sort an array", "where is", "who is", "explain"
  ];
  const hasTech = techKeywords.some(kw => clean.includes(kw));
  const personalPronouns = ["i", "me", "my", "myself", "feel", "feeling", "am", "was", "want", "wish", "hate", "love", "sad", "happy", "stress", "anxious", "tired", "excited", "upset"];
  const hasPersonal = personalPronouns.some(p => {
    const regex = new RegExp(`\\b${p}\\b`, "i");
    return regex.test(clean);
  });
  return hasTech && !hasPersonal;
};

// Contextual Emotion Keywords with High Primary Confidence (75-88%)
const EMOTION_DICTIONARY = {
  Anxious: {
    phrases: ["anxious", "kinda anxious", "kind of anxious", "nervous", "scared", "fear", "afraid", "panic", "panicking", "worried", "worry", "unsettled", "freaking out", "terrified"],
    score: 82,
    secondary: { Stressed: 45, Neutral: 15, Sad: 10 }
  },
  Angry: {
    phrases: ["angry", "furious", "mad", "pissed", "pissed off", "fuck off", "shut it down", "hate you", "irritated", "annoyed", "frustrated", "dammit"],
    score: 88,
    secondary: { Stressed: 50, Neutral: 10, Sad: 15 }
  },
  Sad: {
    phrases: ["sad", "unhappy", "cry", "crying", "tears", "lonely", "alone", "heartbroken", "grief", "hopeless", "depressed", "depression", "worthless"],
    score: 85,
    secondary: { Tired: 40, Neutral: 15, Anxious: 20 }
  },
  Stressed: {
    phrases: ["stressed", "stress", "overwhelmed", "pressure", "deadlines", "exam", "exams", "burnout", "burnt out", "too much"],
    score: 82,
    secondary: { Anxious: 48, Tired: 35, Neutral: 15 }
  },
  Happy: {
    phrases: ["happy", "glad", "joy", "cheerful", "good", "great", "wonderful", "awesome", "amazing", "love this", "so happy", "smiling"],
    score: 84,
    secondary: { Calm: 45, Excited: 35, Neutral: 10 }
  },
  Excited: {
    phrases: ["excited", "thrilled", "hype", "super excited", "eager"],
    score: 85,
    secondary: { Happy: 50, Motivated: 40, Neutral: 10 }
  },
  Motivated: {
    phrases: ["motivated", "determined", "focus", "focused", "build", "create", "achieve", "success"],
    score: 80,
    secondary: { Excited: 40, Happy: 35, Neutral: 15 }
  },
  Tired: {
    phrases: ["tired", "exhausted", "sleepy", "drained", "fatigue", "burnt out", "can't sleep", "so tired"],
    score: 80,
    secondary: { Sad: 35, Neutral: 20 }
  },
  Calm: {
    phrases: ["calm", "peaceful", "relaxed", "gratitude", "thankful", "blessed", "steady", "chill"],
    score: 80,
    secondary: { Neutral: 30, Happy: 25 }
  }
};

// Check for negation (e.g. "not anxious")
const isNegated = (cleanText, phrase) => {
  const negations = ["not ", "n't ", "no longer ", "never ", "dont ", "don't "];
  const idx = cleanText.indexOf(phrase);
  if (idx !== -1) {
    const preceding = cleanText.substring(Math.max(0, idx - 20), idx);
    return negations.some(neg => preceding.includes(neg));
  }
  return false;
};

/**
 * LAYER 1: Current Emotion (100% driven by the LATEST user message)
 * Does NOT average history and does NOT default to Neutral if emotions are stated.
 */
export const calculateCurrentMessageEmotion = (text, backendMoodHint) => {
  const confidences = {};
  MOOD_LIST.forEach(m => confidences[m] = 0);

  if (!text || isTechnicalOrFactual(text)) {
    confidences.Neutral = 85;
    confidences.Calm = 15;
    return {
      emotion: "Neutral",
      confidence: 85,
      confidences,
      reason: "Detected factual or neutral inquiry from your latest message."
    };
  }

  const cleanText = text.toLowerCase().trim();

  // Check explicit emotion match
  let matchedEmotion = null;
  let highestScore = 0;
  let matchedPhrase = "";

  Object.entries(EMOTION_DICTIONARY).forEach(([emotion, data]) => {
    for (const phrase of data.phrases) {
      if (cleanText.includes(phrase) && !isNegated(cleanText, phrase)) {
        if (data.score > highestScore) {
          highestScore = data.score;
          matchedEmotion = emotion;
          matchedPhrase = phrase;
        }
      }
    }
  });

  // Handle Backend Hint if no local phrase hit
  if (!matchedEmotion && backendMoodHint && BACKEND_MOOD_MAP[backendMoodHint] && BACKEND_MOOD_MAP[backendMoodHint] !== "Neutral") {
    matchedEmotion = BACKEND_MOOD_MAP[backendMoodHint];
    highestScore = 75;
    matchedPhrase = backendMoodHint.toLowerCase();
  }

  if (matchedEmotion) {
    confidences[matchedEmotion] = highestScore;
    const secondaryData = EMOTION_DICTIONARY[matchedEmotion]?.secondary || {};

    let assignedSum = highestScore;
    Object.entries(secondaryData).forEach(([secMood, secScore]) => {
      confidences[secMood] = secScore;
      assignedSum += secScore;
    });

    // Fill remaining small percentages across other moods
    const remainingPool = Math.max(0, 100 - (highestScore / 1.5));
    MOOD_LIST.forEach(m => {
      if (m !== matchedEmotion && !secondaryData[m]) {
        confidences[m] = Math.round(Math.random() * 5);
      }
    });

    // Normalize so all add up to 100% cleanly
    const finalNormalized = normalizeConfidences(confidences);

    return {
      emotion: matchedEmotion,
      confidence: finalNormalized[matchedEmotion],
      confidences: finalNormalized,
      reason: `User directly expressed feeling ${matchedEmotion.toLowerCase()} ("${matchedPhrase}").`
    };
  }

  // Fallback for conversational text without explicit keywords
  confidences.Neutral = 60;
  confidences.Calm = 25;
  confidences.Happy = 15;
  return {
    emotion: "Neutral",
    confidence: 60,
    confidences: normalizeConfidences(confidences),
    reason: "Your latest message contains a balanced conversational tone."
  };
};

export const normalizeConfidences = (rawMap) => {
  const result = { ...rawMap };
  const sum = Object.values(result).reduce((a, b) => a + Math.max(0, b), 0);

  if (sum <= 0) {
    MOOD_LIST.forEach(m => result[m] = m === "Neutral" ? 100 : 0);
    return result;
  }

  let runningSum = 0;
  const entries = Object.entries(result);
  entries.forEach(([m, val], idx) => {
    if (idx === entries.length - 1) {
      result[m] = Math.max(0, 100 - runningSum);
    } else {
      const normalized = Math.round((Math.max(0, val) / sum) * 100);
      result[m] = normalized;
      runningSum += normalized;
    }
  });

  return result;
};

/**
 * Analyzes entire chat message history to produce:
 * 1. Current Emotion (Latest message 100%)
 * 2. Conversation Trend (Recent 5-10 user turns)
 * 3. Baseline Mood (Long-term baseline)
 */
export const analyzeMoodAndIntensity = (text, backendMoodHint, previousMoodState, messageHistory = []) => {
  let userMessages = (messageHistory || [])
    .filter(m => m.sender === "user" && m.text && typeof m.text === "string")
    .map(m => m.text);

  if (text && (userMessages.length === 0 || userMessages[userMessages.length - 1] !== text)) {
    userMessages.push(text);
  }

  const latestText = userMessages.length > 0 ? userMessages[userMessages.length - 1] : text;

  // 1. LAYER 1: CURRENT EMOTION (Purely latest message)
  const currentLayer = calculateCurrentMessageEmotion(latestText, backendMoodHint);

  if (userMessages.length === 0) {
    return {
      currentEmotion: currentLayer.emotion,
      currentEmotionConfidence: currentLayer.confidence,
      reason: currentLayer.reason,
      conversationTrend: "Balanced Baseline",
      baselineMood: "Neutral",
      currentMood: currentLayer.emotion,
      confidences: currentLayer.confidences,
      trajectory: [50, 50, 50, 50, 50, 50, 50],
      explanation: currentLayer.reason
    };
  }

  // Score all user messages
  const allLayerScores = userMessages.map(msg => calculateCurrentMessageEmotion(msg, backendMoodHint));

  // 2. LAYER 2: CONVERSATION TREND (Last 5-10 turns)
  const recentScores = allLayerScores.slice(-10);
  const emotionCounts = {};
  MOOD_LIST.forEach(m => emotionCounts[m] = 0);
  recentScores.forEach(res => emotionCounts[res.emotion] = (emotionCounts[res.emotion] || 0) + 1);

  let dominantTrendEmotion = "Neutral";
  let maxCount = 0;
  Object.entries(emotionCounts).forEach(([em, count]) => {
    if (count > maxCount) {
      maxCount = count;
      dominantTrendEmotion = em;
    }
  });

  let conversationTrend = `Mostly ${dominantTrendEmotion}`;
  if (currentLayer.emotion !== dominantTrendEmotion && currentLayer.emotion !== "Neutral") {
    conversationTrend += ` (↑ ${currentLayer.emotion} increasing)`;
  }

  // 3. LAYER 3: BASELINE MOOD (Long term rolling baseline across full chat)
  const baselineScores = {};
  MOOD_LIST.forEach(m => baselineScores[m] = 0);
  allLayerScores.forEach(res => {
    Object.entries(res.confidences).forEach(([m, val]) => {
      baselineScores[m] += val;
    });
  });
  const normalizedBaseline = normalizeConfidences(baselineScores);

  let baselineMood = "Neutral";
  let maxBaseVal = 0;
  Object.entries(normalizedBaseline).forEach(([m, val]) => {
    if (val > maxBaseVal) {
      maxBaseVal = val;
      baselineMood = m;
    }
  });

  // 4. Trajectory array for graph
  const rawPositivityArray = allLayerScores.map(res => {
    const conf = res.confidences;
    const pos = (conf.Happy || 0) + (conf.Excited || 0) + (conf.Motivated || 0) + (conf.Calm || 0);
    const neg = (conf.Sad || 0) + (conf.Angry || 0) + (conf.Anxious || 0) + (conf.Stressed || 0);
    return Math.max(10, Math.min(95, 50 + (pos - neg) / 2));
  });

  let trajectory = [];
  if (rawPositivityArray.length >= 7) {
    trajectory = rawPositivityArray.slice(-7);
  } else {
    const padCount = 7 - rawPositivityArray.length;
    const initialPad = rawPositivityArray[0] || 50;
    for (let i = 0; i < padCount; i++) {
      trajectory.push(initialPad);
    }
    trajectory.push(...rawPositivityArray);
  }

  return {
    currentEmotion: currentLayer.emotion,
    currentEmotionConfidence: currentLayer.confidence,
    reason: currentLayer.reason,
    conversationTrend,
    baselineMood,
    currentMood: currentLayer.emotion,
    confidences: currentLayer.confidences,
    trajectory,
    explanation: `${currentLayer.reason} Your conversation trend is ${conversationTrend.toLowerCase()}.`
  };
};
