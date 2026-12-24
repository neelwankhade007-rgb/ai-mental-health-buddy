export const DEFAULT_SETTINGS = {
  isDarkMode: false,
  fontSize: "medium",
  language: "auto",
  selectedModel: "openai/gpt-oss-120b",
  moodDetectionEnabled: true,
  sensitivity: "medium",
  aiTone: "empathetic",
};

export const MODEL_OPTIONS = [
  { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Flagship)" },
  { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B (Fast & Instant)" },
  { id: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B (Balanced)" },
];

export const SENSITIVITY_OPTIONS = [
  { value: "low", label: "Low", desc: "High Inertia (Slow)" },
  { value: "medium", label: "Medium", desc: "Balanced (Recommended)" },
  { value: "high", label: "High", desc: "Fast Inertia (Sensitive)" },
];

export const TONE_OPTIONS = [
  {
    value: "empathetic",
    label: "Empathetic & Supportive",
    desc: "Warm, compassionate responses focused on emotional validation",
  },
  {
    value: "direct",
    label: "Direct & Practical",
    desc: "Action-oriented advice, clear solutions, and problem-solving focus",
  },
  {
    value: "gentle",
    label: "Gentle & Reflective",
    desc: "Mindful questions and calm space for self-reflection",
  },
];

export const LANGUAGE_OPTIONS = [
  { value: "auto", label: "Auto (match my language)" },
  { value: "en", label: "English" },
  { value: "hinglish", label: "Hinglish" },
  { value: "hi", label: "Hindi (हिंदी)" },
  { value: "mr", label: "Marathi (मराठी)" },
  { value: "ja", label: "Japanese (日本語 / Romaji)" },
  { value: "ko", label: "Korean (한국어 / Romanized)" },
  { value: "es", label: "Spanish (Español)" },
  { value: "fr", label: "French (Français)" },
  { value: "de", label: "German (Deutsch)" },
];

export const FONT_SIZE_OPTIONS = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium (Default)" },
  { value: "large", label: "Large" },
];
