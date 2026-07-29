export const BACKEND_MOOD_MAP = {
  "Happy": "Happy",
  "Sad": "Sad",
  "Stressed": "Stressed",
  "Anxious": "Anxious",
  "Neutral": "Neutral",
  "Love": "Happy",
  "Motivated": "Motivated",
  "Lonely": "Lonely",
  "Overwhelmed": "Overwhelmed",
  "Angry": "Angry",
  "Grateful": "Grateful",
  "Tired": "Tired",
};

// Rich 24-Emotion Taxonomy
export const MOOD_LIST = [
  "Happy", "Excited", "Calm", "Motivated", "Confident", "Grateful",
  "Neutral", "Curious", "Confused", "Frustrated", "Angry", "Anxious",
  "Fearful", "Stressed", "Overwhelmed", "Lonely", "Sad", "Disappointed",
  "Hopeful", "Embarrassed", "Playful", "Sarcastic", "Tired", "Mixed"
];

// Language Detection: English, Hindi (Devanagari), Hinglish (Romanized Hindi)
export const detectLanguage = (text) => {
  if (!text) return "English";
  const clean = text.toLowerCase();

  // Devanagari script regex
  if (/[\u0900-\u097F]/.test(text)) return "Hindi";

  // Hinglish indicators
  const hinglishWords = [
    "bc", "mc", "bsdk", "gandu", "bhosdike", "chutiya", "yaar", "yaaro", "bhai",
    "dimag", "kharab", "kya", "hai", "ho", "raha", "rahi", "gaya", "gayi", "bhi",
    "karo", "kisi", "mujh", "tujh", "mera", "meri", "tere", "teri", "bahut", "bohot",
    "sala", "saala", "pagal", "kuch", "sab", "ab", "kab", "tab", "nahi", "nhi", "pata",
    "samajh", "batao", "sun", "apna", "apni", "kaun", "kahan", "kaise", "hain", "hoga",
    "gali", "galiyan", "diyo", "diya", "de", "mat", "chhod", "teriko", "bekar", "kisa", "masti", "shamil"
  ];

  const words = clean.split(/\s+/);
  const hinglishCount = words.filter(w => hinglishWords.includes(w.replace(/[^a-z*]/g, ""))).length;
  if (hinglishCount >= 1 || /dimag kharab|tension ho|mood kharab|yaar bc|bc kya|gali mat/.test(clean)) {
    return "Hinglish";
  }

  return "English";
};

// Factual / Technical Query Check
export const isTechnicalOrFactual = (text) => {
  if (!text) return true;
  const clean = text.toLowerCase().trim();
  const techKeywords = [
    "javascript", "python", "html", "css", "code", "function", "api", "database", "sql",
    "git", "npm", "server", "class", "react", "vue", "compile", "bug", "error", "math",
    "equation", "formula", "translate", "translation", "meaning", "define", "what is",
    "how to write", "solve", "factorial", "algorithm", "json", "object", "array",
    "variable", "typescript", "c++", "java", "coding", "programming", "debugging",
    "what time", "how do i", "sort an array", "where is", "who is", "explain", "install"
  ];
  const hasTech = techKeywords.some(kw => clean.includes(kw));
  const personalPronouns = ["i", "me", "my", "myself", "feel", "feeling", "am", "was", "want", "wish", "hate", "love", "sad", "happy", "stress", "anxious", "tired", "excited", "upset"];
  const hasPersonal = personalPronouns.some(p => {
    const regex = new RegExp(`\\b${p}\\b`, "i");
    return regex.test(clean);
  });
  return hasTech && !hasPersonal;
};

// Contextual Profanity & Slang Parser
const parseProfanityContext = (text) => {
  if (!text) return { hasProfanity: false, intent: "Normal", profanityType: "None", profanityCount: 0 };
  const clean = text.toLowerCase();
  
  // Boundary setting check (e.g., "gali mat de", "tu gali kyu diya", "don't cuss", "stop swearing")
  const boundaryRegex = /\b(gali mat|gali kyu|mat de|don't cuss|dont cuss|stop cussing|stop swearing|no bad words|stop using bad words|gali mat do)\b/i;
  if (boundaryRegex.test(clean)) {
    return { hasProfanity: false, intent: "Boundary Setting", profanityType: "None", profanityCount: 0 };
  }

  // Masked or explicit profanity regex matcher
  const profanityMatches = clean.match(/\b(bc|b\*c|mc|m\*c|bsdk|bhosdike|chutiya|ch\*tiya|fuck|fck|fucck|gandu|g@ndu|saala|sala|pissed|shit)\b/gi) || [];
  const hasProfanity = profanityMatches.length > 0;
  const profanityCount = profanityMatches.length;

  if (!hasProfanity) {
    return { hasProfanity: false, intent: "Normal", profanityType: "None", profanityCount: 0 };
  }


  // Explicit Hostile Anger check
  const hostileRegex = /\b(fuck off|shut it down|shut up|get lost|hate you|kill you|destroy|shut the fuck up)\b/i;
  if (hostileRegex.test(clean)) {
    return { hasProfanity: true, intent: "Direct Insult", profanityType: "Aggression", profanityCount };
  }

  // Reported speech (e.g. "usne mujhe bc bola")
  if (/\b(said|called|bola|kaha|bol rha|bol rhi)\b/.test(clean)) {
    return { hasProfanity: true, intent: "Reported Speech", profanityType: "Quoted", profanityCount };
  }

  // Frustration vs Venting
  if (clean.includes("dimag kharab") || clean.includes("kya bakwas") || clean.includes("mood kharab")) {
    return { hasProfanity: true, intent: "Venting", profanityType: "Frustration", profanityCount };
  }

  // Casual cussing defaults to Playful / Conversational Banter!
  return { hasProfanity: true, intent: "Joking", profanityType: "Playful Banter", profanityCount };
};

// Advanced Contextual Multilingual Emotion Dictionary
const MULTILINGUAL_EMOTION_DICT = {
  Anxious: {
    phrases: ["anxious", "kinda anxious", "kind of anxious", "nervous", "scared", "fear", "afraid", "panic", "panicking", "worried", "worry", "unsettled", "freaking out", "terrified", "tension ho rahi", "tension", "darr lag raha", "havent studied", "haven't studied", "test in a week", "exam in", "test tomorrow", "exams coming", "zero preparation", "padhai nahi hui", "kuch nahi padha", "syllabus remaining", "backlog"],
    score: 84
  },
  Frustrated: {
    phrases: ["dimag kharab", "kya bakwas", "frustrated", "annoyed", "irritated", "mkc ye", "done with everything", "mood kharab", "fed up"],
    score: 86
  },
  Angry: {
    phrases: ["fuck off", "shut it down", "shut up", "get lost", "hate you", "shut the fuck up", "furious", "raging"],
    score: 90
  },
  Playful: {
    phrases: ["bc", "bsdk", "gandu", "chutiya", "yaar bc", "bsdk 😂", "gandu 😂", "tu pagal hai", "abe gandu", "lol", "lmao", "just kidding", "joke tha", "mzak", "fuck yeah", "fck"],
    score: 85
  },
  Sad: {
    phrases: ["sad", "unhappy", "cry", "crying", "tears", "lonely", "alone", "heartbroken", "grief", "hopeless", "depressed", "depression", "worthless", "dukhi", "dukh"],
    score: 86
  },
  Stressed: {
    phrases: ["stressed", "stress", "overwhelmed", "pressure", "deadlines", "exam", "exams", "burnout", "burnt out", "too much work", "bohot kaam", "havent studied", "haven't studied", "test in a week", "exam in", "test tomorrow", "exams coming", "zero preparation", "padhai nahi hui", "kuch nahi padha", "syllabus remaining", "backlog"],
    score: 84
  },

  Overwhelmed: {
    phrases: ["overwhelmed", "can't handle", "too much", "bohot jyada"],
    score: 85
  },
  Happy: {
    phrases: ["happy", "glad", "joy", "cheerful", "good", "great", "wonderful", "awesome", "amazing", "love this", "so happy", "smiling", "bohot khush", "khush"],
    score: 85
  },
  Excited: {
    phrases: ["excited", "thrilled", "hype", "super excited", "eager", "maza aa gaya"],
    score: 88
  },
  Motivated: {
    phrases: ["motivated", "determined", "focus", "focused", "build", "create", "achieve", "success", "karna hai"],
    score: 82
  },
  Calm: {
    phrases: ["calm", "peaceful", "relaxed", "gratitude", "thankful", "blessed", "steady", "chill", "sukoon"],
    score: 80
  },
  Lonely: {
    phrases: ["lonely", "alone", "akela", "akeli", "no one"],
    score: 85
  },
  Confused: {
    phrases: ["confused", "samajh nahi aa raha", "kya karu", "not sure", "pata nahi"],
    score: 80
  },
  Hopeful: {
    phrases: ["hopeful", "hoping", "sab thik hoga", "optimistic", "looking forward"],
    score: 82
  },
  Disappointed: {
    phrases: ["disappointed", "let down", "expectation", "umeed nahi thi"],
    score: 84
  },
  Tired: {
    phrases: ["tired", "exhausted", "sleepy", "drained", "fatigue", "burnt out", "can't sleep", "so tired", "thak gaya", "thak gayi"],
    score: 82
  }
};

/**
 * Calculates Current Emotion purely from the LATEST user message.
 */
export const calculateCurrentMessageEmotion = (text, backendMoodHint) => {
  const confidences = {};
  MOOD_LIST.forEach(m => confidences[m] = 0);

  const lang = detectLanguage(text);
  const profanityData = parseProfanityContext(text);

  if (!text || isTechnicalOrFactual(text)) {
    confidences.Neutral = 88;
    confidences.Calm = 12;
    return {
      emotion: "Neutral",
      confidence: 88,
      confidences,
      language: lang,
      intent: "Question",
      toxicity: "Low",
      profanityDetected: false,
      reason: "Factual or informational inquiry detected."
    };
  }

  const cleanText = text.toLowerCase().trim();
  const negationRegex = /\b(not|never|nhi|nahi|no|don't|dont|isnt|isn't|aint|hardly)\b/i;
  const hasNegation = negationRegex.test(cleanText);

  // Explicit Playful Context Overrides (e.g. profanity with laughter)
  if (profanityData.profanityType === "Playful Banter") {
    confidences.Playful = 86;
    confidences.Happy = 40;
    confidences.Neutral = 10;
    return {
      emotion: "Playful",
      confidence: 86,
      confidences: normalizeConfidences(confidences),
      language: lang,
      intent: "Joking",
      toxicity: "Low",
      profanityDetected: true,
      reason: "Playful banter detected with light profanity and laughter."
    };
  }

  let matchedEmotion = null;
  let highestScore = 0;
  let matchedPhrase = "";

  Object.entries(MULTILINGUAL_EMOTION_DICT).forEach(([emotion, data]) => {
    for (const phrase of data.phrases) {
      if (cleanText.includes(phrase)) {
        if (data.score > highestScore) {
          highestScore = data.score;
          matchedEmotion = emotion;
          matchedPhrase = phrase;
        }
      }
    }
  });

  // Negation Signal Inversion Override (e.g. "not happy", "nhi khush", "not stressed")
  if (matchedEmotion && hasNegation) {
    const POSITIVE_EMOTIONS = ["Happy", "Excited", "Motivated", "Calm", "Grateful", "Playful", "Hopeful"];
    const NEGATIVE_EMOTIONS = ["Stressed", "Anxious", "Angry", "Sad", "Frustrated", "Overwhelmed", "Lonely", "Disappointed"];

    if (POSITIVE_EMOTIONS.includes(matchedEmotion)) {
      matchedEmotion = "Sad";
      highestScore = 85;
      matchedPhrase = `not ${matchedPhrase}`;
    } else if (NEGATIVE_EMOTIONS.includes(matchedEmotion)) {
      matchedEmotion = "Calm";
      highestScore = 80;
      matchedPhrase = `not ${matchedPhrase}`;
    }
  }

  if (!matchedEmotion && backendMoodHint && BACKEND_MOOD_MAP[backendMoodHint] && BACKEND_MOOD_MAP[backendMoodHint] !== "Neutral") {

    matchedEmotion = BACKEND_MOOD_MAP[backendMoodHint];
    highestScore = 78;
    matchedPhrase = backendMoodHint.toLowerCase();
  }

  if (matchedEmotion) {
    confidences[matchedEmotion] = highestScore;

    // Toxicity determination
    let toxicity = "Low";
    if (profanityData.intent === "Direct Insult") toxicity = "High";
    else if (profanityData.intent === "Venting") toxicity = "Medium";

    let calculatedIntent = profanityData.intent !== "Normal" ? profanityData.intent : "Statement";
    if (cleanText.endsWith("?") || cleanText.includes("kya") || cleanText.includes("how") || cleanText.includes("what")) {
      if (calculatedIntent === "Statement") calculatedIntent = "Support Seeking";
    }

    // Assign realistic secondary values
    if (matchedEmotion === "Anxious") confidences.Stressed = 48;
    if (matchedEmotion === "Frustrated") confidences.Angry = 45;
    if (matchedEmotion === "Happy") confidences.Excited = 42;
    if (matchedEmotion === "Sad") confidences.Lonely = 40;

    const normalized = normalizeConfidences(confidences);

    return {
      emotion: matchedEmotion,
      confidence: normalized[matchedEmotion],
      confidences: normalized,
      language: lang,
      intent: calculatedIntent,
      toxicity,
      profanityDetected: profanityData.hasProfanity,
      reason: `Detected ${matchedEmotion} (${lang}) because user expressed "${matchedPhrase}".`
    };
  }

  // Fallback for conversational text without explicit match
  confidences.Neutral = 65;
  confidences.Calm = 25;
  confidences.Happy = 10;
  return {
    emotion: "Neutral",
    confidence: 65,
    confidences: normalizeConfidences(confidences),
    language: lang,
    intent: "Statement",
    toxicity: "Low",
    profanityDetected: profanityData.hasProfanity,
    reason: "Balanced conversational statement."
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
 * Main Analyzer analyzing entire chat history for 3 layers + rich meta analytics.
 */
export const analyzeMoodAndIntensity = (text, backendMoodHint, previousMoodState, messageHistory = []) => {
  let userMessages = (messageHistory || [])
    .filter(m => m.sender === "user" && m.text && typeof m.text === "string")
    .map(m => m.text);

  if (text && (userMessages.length === 0 || userMessages[userMessages.length - 1] !== text)) {
    userMessages.push(text);
  }

  const latestText = userMessages.length > 0 ? userMessages[userMessages.length - 1] : text;

  // 1. Current Emotion (Latest Message Driven)
  const currentLayer = calculateCurrentMessageEmotion(latestText, backendMoodHint);

  const allLayerScores = userMessages.map(msg => calculateCurrentMessageEmotion(msg, backendMoodHint));

  // Cumulative Profanity Density & Toxicity Escalation
  const recentProfanityCounts = userMessages.slice(-5).reduce((acc, msg) => {
    return acc + parseProfanityContext(msg).profanityCount;
  }, 0);

  let cumulativeToxicity = "Low";
  if (currentLayer.intent === "Direct Insult" || recentProfanityCounts >= 5) {
    cumulativeToxicity = "High";
  } else if (recentProfanityCounts >= 2 || currentLayer.intent === "Venting") {
    cumulativeToxicity = "Medium";
  }

  if (userMessages.length === 0) {
    return {
      currentEmotion: currentLayer.emotion,
      currentEmotionConfidence: currentLayer.confidence,
      reason: currentLayer.reason,
      language: currentLayer.language,
      intent: currentLayer.intent,
      toxicity: cumulativeToxicity,
      profanityDetected: currentLayer.profanityDetected,
      conversationTrend: "Steady Baseline",
      baselineMood: "Neutral",
      currentMood: currentLayer.emotion,
      confidences: currentLayer.confidences,
      trajectory: [50, 50, 50, 50, 50, 50, 50],
      explanation: currentLayer.reason
    };
  }

  // 2. Conversation Trend (Recent 10 turns)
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

  // 3. Baseline Mood (Long term)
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

  // 4. Valence & Arousal 2D Coordinate Calculation
  const conf = currentLayer.confidences;
  const positiveConf = (conf.Happy || 0) + (conf.Excited || 0) + (conf.Motivated || 0) + (conf.Calm || 0) + (conf.Grateful || 0) + (conf.Playful || 0) + (conf.Hopeful || 0);
  const negativeConf = (conf.Sad || 0) + (conf.Angry || 0) + (conf.Anxious || 0) + (conf.Stressed || 0) + (conf.Frustrated || 0) + (conf.Overwhelmed || 0) + (conf.Disappointed || 0);
  const valenceScore = Math.max(5, Math.min(95, Math.round(50 + (positiveConf - negativeConf) / 2)));

  const highArousalConf = (conf.Excited || 0) + (conf.Angry || 0) + (conf.Anxious || 0) + (conf.Stressed || 0) + (conf.Frustrated || 0) + (conf.Overwhelmed || 0) + (conf.Motivated || 0);
  const lowArousalConf = (conf.Calm || 0) + (conf.Tired || 0) + (conf.Sad || 0) + (conf.Lonely || 0) + (conf.Neutral || 0);
  const arousalScore = Math.max(5, Math.min(95, Math.round(50 + (highArousalConf - lowArousalConf) / 2)));

  // Trajectory array for backwards compatibility
  const rawPositivityArray = allLayerScores.map(res => {
    const c = res.confidences;
    const pos = (c.Happy || 0) + (c.Excited || 0) + (c.Motivated || 0) + (c.Calm || 0) + (c.Playful || 0);
    const neg = (c.Sad || 0) + (c.Angry || 0) + (c.Anxious || 0) + (c.Stressed || 0) + (c.Frustrated || 0);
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
    language: currentLayer.language,
    intent: currentLayer.intent,
    toxicity: cumulativeToxicity,
    profanityDetected: currentLayer.profanityDetected,
    conversationTrend,
    baselineMood,
    currentMood: currentLayer.emotion,
    confidences: currentLayer.confidences,
    valenceScore,
    arousalScore,
    trajectory,
    explanation: `${currentLayer.reason} Language detected: ${currentLayer.language}. Intent: ${currentLayer.intent}.`
  };
};

