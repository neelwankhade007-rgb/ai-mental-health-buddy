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
  if (!text) return false;
  const clean = text.toLowerCase();
  const techKeywords = [
    "javascript", "python", "html", "css", "code", "function", "api", "database", "sql",
    "git", "npm", "server", "class", "react", "vue", "compile", "bug", "error", "math",
    "equation", "formula", "translate", "translation", "meaning", "define", "what is",
    "how to write", "solve", "factorial", "algorithm", "json", "object", "array",
    "variable", "typescript", "c++", "java", "coding", "programming", "debugging"
  ];
  const hasTech = techKeywords.some(kw => clean.includes(kw));
  const personalPronouns = ["i", "me", "my", "myself", "feel", "feeling", "am", "was", "want", "wish", "hate", "love", "sad", "happy", "stress", "anxious", "tired", "excited", "upset"];
  const hasPersonal = personalPronouns.some(p => {
    const regex = new RegExp(`\\b${p}\\b`, "i");
    return regex.test(clean);
  });
  return hasTech && !hasPersonal;
};

// Key phrases that immediately boost specific emotions strongly
const KEYWORD_BOOSTS = [
  // Angry
  { phrases: ["fuck off", "shut it down", "leave me alone", "furious", "pissed off", "hate you", "so angry", "dammit", "bullshit"], mood: "Angry", score: 95 },
  { phrases: ["angry", "mad", "annoyed", "irritated", "frustrated", "shut up", "pissed"], mood: "Angry", score: 80 },

  // Sad
  { phrases: ["hopeless", "passed away", "died", "suicide", "end it", "kill myself", "worthless", "depression", "depressed"], mood: "Sad", score: 95 },
  { phrases: ["sad", "crying", "tears", "lonely", "alone", "heartbroken", "grief", "unhappy"], mood: "Sad", score: 80 },

  // Anxious
  { phrases: ["panic attack", "panicking", "terrified", "scared to death", "freaking out"], mood: "Anxious", score: 95 },
  { phrases: ["anxious", "nervous", "scared", "fear", "afraid", "panic", "worried", "worry", "unsettled"], mood: "Anxious", score: 80 },

  // Stressed
  { phrases: ["overwhelmed", "can't handle", "too much pressure", "burnout", "burnt out"], mood: "Stressed", score: 90 },
  { phrases: ["stressed", "stress", "exams", "deadlines", "exam", "workload"], mood: "Stressed", score: 78 },

  // Happy / Excited
  { phrases: ["happiest", "dream interview", "perfect day", "love this", "amazing", "so happy"], mood: "Happy", score: 90 },
  { phrases: ["happy", "glad", "joy", "cheerful", "great", "wonderful", "awesome", "excited", "thrilled"], mood: "Happy", score: 80 },
  { phrases: ["excited", "thrilled", "hype", "super excited", "eager"], mood: "Excited", score: 85 },

  // Motivated
  { phrases: ["determined", "focus", "focused", "build", "create", "achieve", "success", "motivated"], mood: "Motivated", score: 80 },

  // Tired
  { phrases: ["exhausted", "sleepy", "drained", "can't sleep", "fatigue", "tired", "so tired"], mood: "Tired", score: 85 },

  // Calm
  { phrases: ["peaceful", "relaxed", "gratitude", "thankful", "blessed", "steady", "chill", "calm"], mood: "Calm", score: 80 }
];

// Detect contextual negations or past tense context
const checkContextualModifiers = (cleanText, targetMood) => {
  const negations = ["not ", "n't ", "no longer ", "never ", "dont ", "don't "];
  const pastTense = ["was ", "used to be ", "yesterday", "earlier", "last week"];

  const moodWordMap = {
    Angry: ["angry", "mad", "frustrated", "pissed", "furious"],
    Sad: ["sad", "unhappy", "depressed", "lonely"],
    Anxious: ["anxious", "nervous", "scared", "worried"],
    Stressed: ["stressed", "overwhelmed"],
    Happy: ["happy", "glad", "excited"],
  };

  const targetWords = moodWordMap[targetMood] || [targetMood.toLowerCase()];
  
  for (const word of targetWords) {
    const wordIdx = cleanText.indexOf(word);
    if (wordIdx !== -1) {
      const preceding = cleanText.substring(Math.max(0, wordIdx - 25), wordIdx);
      if (negations.some(neg => preceding.includes(neg))) {
        return { isNegated: true, isPast: false };
      }
      if (pastTense.some(past => preceding.includes(past))) {
        return { isNegated: false, isPast: true };
      }
    }
  }
  return { isNegated: false, isPast: false };
};

export const calculateSingleMessageScores = (text, backendMoodHint) => {
  const scores = {};
  MOOD_LIST.forEach(m => scores[m] = 0);

  if (!text || isTechnicalOrFactual(text)) {
    scores.Neutral = 100;
    return scores;
  }

  const cleanText = text.toLowerCase().trim();

  let highestBoost = null;
  for (const item of KEYWORD_BOOSTS) {
    for (const phrase of item.phrases) {
      if (cleanText.includes(phrase)) {
        const { isNegated, isPast } = checkContextualModifiers(cleanText, item.mood);
        if (!isNegated && !isPast) {
          if (!highestBoost || item.score > highestBoost.score) {
            highestBoost = { mood: item.mood, score: item.score };
          }
        }
      }
    }
  }

  if (highestBoost) {
    // Cap raw boost score to max 70% so previous history is not erased in 1 turn
    const cappedBoostScore = Math.min(70, highestBoost.score);
    scores[highestBoost.mood] = cappedBoostScore;
    const remaining = 100 - cappedBoostScore;
    scores.Neutral = remaining;
    return scores;
  }

  let matchedMoods = [];
  const standardKeywords = {
    Happy: ["happy", "glad", "joy", "good", "great", "wonderful", "smile", "smiling"],
    Sad: ["sad", "unhappy", "cry", "crying", "tears", "upset"],
    Angry: ["angry", "mad", "annoyed", "irritated"],
    Anxious: ["anxious", "nervous", "scared", "fear", "worry", "worried"],
    Stressed: ["stressed", "stress", "pressure", "deadlines"],
    Excited: ["excited", "thrilled", "eager"],
    Motivated: ["motivated", "focus", "focused", "build"],
    Tired: ["tired", "exhausted", "sleepy", "drained"],
    Calm: ["calm", "peaceful", "relaxed", "chill", "steady"]
  };

  Object.entries(standardKeywords).forEach(([mood, kws]) => {
    if (kws.some(kw => cleanText.includes(kw))) {
      const { isNegated, isPast } = checkContextualModifiers(cleanText, mood);
      if (!isNegated && !isPast) {
        matchedMoods.push(mood);
      }
    }
  });

  if (backendMoodHint && BACKEND_MOOD_MAP[backendMoodHint] && BACKEND_MOOD_MAP[backendMoodHint] !== "Neutral") {
    const mapped = BACKEND_MOOD_MAP[backendMoodHint];
    if (!matchedMoods.includes(mapped)) matchedMoods.push(mapped);
  }

  if (matchedMoods.length > 0) {
    // Cap standard statement raw contribution to 45-50%
    const eachScore = Math.min(48, Math.round(55 / matchedMoods.length));
    matchedMoods.forEach(m => scores[m] = eachScore);
    const sum = Object.values(scores).reduce((a, b) => a + b, 0);
    scores.Neutral = Math.max(0, 100 - sum);
  } else {
    scores.Neutral = 100;
  }

  return scores;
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

export const generateMoodExplanation = (currentEmotion, baselineMood, confidences) => {
  const currentConfidence = confidences[currentEmotion] || 0;
  
  if (currentEmotion === "Mixed / Neutral" || currentEmotion === "Neutral") {
    if (baselineMood !== "Neutral") {
      return `Your latest message feels neutral or balanced, while your overall baseline stays primarily ${baselineMood.toLowerCase()}.`;
    }
    return `Your conversation history and recent messages indicate a calm, steady baseline.`;
  }

  if (currentEmotion === baselineMood) {
    return `Your latest message reflects strong ${currentEmotion.toLowerCase()} feelings (${currentConfidence}%), aligning with your current overall baseline.`;
  }

  return `Your latest message expresses elevated ${currentEmotion.toLowerCase()} signals (${currentConfidence}%), while your overall conversation baseline trends towards ${baselineMood.toLowerCase()}.`;
};

export const analyzeMoodAndIntensity = (text, backendMoodHint, previousMoodState, messageHistory = []) => {
  let userMessages = (messageHistory || [])
    .filter(m => m.sender === "user" && m.text && typeof m.text === "string")
    .map(m => m.text);

  if (text && (userMessages.length === 0 || userMessages[userMessages.length - 1] !== text)) {
    userMessages.push(text);
  }

  if (userMessages.length === 0) {
    const defaultConfidences = {};
    MOOD_LIST.forEach(m => defaultConfidences[m] = m === "Neutral" ? 100 : 0);
    return {
      currentEmotion: "Neutral",
      baselineMood: "Neutral",
      currentMood: "Neutral",
      confidences: defaultConfidences,
      trajectory: [50, 50, 50, 50, 50, 50, 50],
      explanation: "No user messages available yet for vibe analysis."
    };
  }

  const userScores = userMessages.map(msg => calculateSingleMessageScores(msg, backendMoodHint));

  // Compute real trajectory array (positivity / intensity score 0-100 per step)
  const rawPositivityArray = userScores.map(scoreMap => {
    const pos = (scoreMap.Happy || 0) + (scoreMap.Excited || 0) + (scoreMap.Motivated || 0) + (scoreMap.Calm || 0);
    const neg = (scoreMap.Sad || 0) + (scoreMap.Angry || 0) + (scoreMap.Anxious || 0) + (scoreMap.Stressed || 0);
    return Math.max(10, Math.min(95, 50 + pos - neg));
  });

  // Scale or pad array to exactly 7 points for Mon-Sun graph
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

  const currentConfidences = {};
  MOOD_LIST.forEach(m => currentConfidences[m] = 0);

  const totalMsgs = userScores.length;
  let weightSum = 0;

  userScores.forEach((scoreMap, idx) => {
    let weight = 0.15;
    const reverseIdx = totalMsgs - 1 - idx;

    if (reverseIdx === 0) {
      weight = 0.38; // Latest message weight 38%
    } else if (reverseIdx >= 1 && reverseIdx <= 4) {
      weight = 0.42 / Math.min(4, totalMsgs - 1); // Recent history weight 42%
    } else {
      weight = 0.20 / Math.max(1, totalMsgs - 5); // Older history weight 20%
    }

    weightSum += weight;
    MOOD_LIST.forEach(m => {
      currentConfidences[m] += (scoreMap[m] || 0) * weight;
    });
  });

  if (weightSum > 0) {
    MOOD_LIST.forEach(m => {
      currentConfidences[m] = currentConfidences[m] / weightSum;
    });
  }

  // Multi-turn Inertia: blend 35% new calculation with 65% accumulated history state
  if (previousMoodState && previousMoodState.confidences) {
    const alpha = 0.35; // 35% new, 65% retained inertia
    MOOD_LIST.forEach(m => {
      const prevVal = previousMoodState.confidences[m] || 0;
      currentConfidences[m] = Math.round(alpha * currentConfidences[m] + (1 - alpha) * prevVal);
    });
  }

  const finalConfidences = normalizeConfidences(currentConfidences);

  const baselineScores = {};
  MOOD_LIST.forEach(m => baselineScores[m] = 0);
  userScores.forEach(scoreMap => {
    MOOD_LIST.forEach(m => {
      baselineScores[m] += scoreMap[m] || 0;
    });
  });
  const normalizedBaseline = normalizeConfidences(baselineScores);

  let baselineMood = "Neutral";
  let maxBaselineVal = 0;
  Object.entries(normalizedBaseline).forEach(([m, val]) => {
    if (val > maxBaselineVal) {
      maxBaselineVal = val;
      baselineMood = m;
    }
  });

  let currentEmotion = "Neutral";
  const sortedEmotions = Object.entries(finalConfidences).sort((a, b) => b[1] - a[1]);
  const [topMood, topVal] = sortedEmotions[0];
  const [, secondVal] = sortedEmotions[1] || ["", 0];

  if (topVal >= 50 || (topVal >= 35 && topVal - secondVal >= 15)) {
    currentEmotion = topMood;
  } else if (topVal >= 30 && topVal - secondVal < 10 && topMood !== "Neutral") {
    currentEmotion = "Mixed / Neutral";
  } else {
    currentEmotion = topMood;
  }

  const explanation = generateMoodExplanation(currentEmotion, baselineMood, finalConfidences);

  return {
    currentEmotion,
    baselineMood,
    currentMood: currentEmotion,
    confidences: finalConfidences,
    trajectory,
    explanation
  };
};
