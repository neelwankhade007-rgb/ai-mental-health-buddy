import React from "react";
import { Activity, X, Lightbulb, TrendingUp, Compass, Globe, ShieldAlert, AlertTriangle, MessageCircle } from "lucide-react";

const MOOD_EMOJIS = {
  Happy: "😊",
  Excited: "🤩",
  Calm: "😌",
  Motivated: "🚀",
  Confident: "😎",
  Grateful: "🌸",
  Neutral: "😐",
  Curious: "🧐",
  Confused: "🤔",
  Frustrated: "😤",
  Angry: "🔴",
  Anxious: "😟",
  Fearful: "😰",
  Stressed: "😫",
  Overwhelmed: "🤯",
  Lonely: "🌙",
  Sad: "😢",
  Disappointed: "😞",
  Hopeful: "✨",
  Embarrassed: "😳",
  Playful: "😜",
  Sarcastic: "😏",
  Tired: "🥱",
  Mixed: "🎭"
};

const MOOD_DOT_COLORS = {
  Happy: "bg-purple-600",
  Excited: "bg-pink-500",
  Calm: "bg-blue-500",
  Motivated: "bg-emerald-500",
  Confident: "bg-indigo-600",
  Grateful: "bg-teal-400",
  Neutral: "bg-violet-400",
  Curious: "bg-amber-400",
  Confused: "bg-orange-400",
  Frustrated: "bg-rose-500",
  Angry: "bg-red-600",
  Anxious: "bg-amber-500",
  Fearful: "bg-purple-800",
  Stressed: "bg-fuchsia-500",
  Overwhelmed: "bg-purple-900",
  Lonely: "bg-indigo-400",
  Sad: "bg-blue-600",
  Disappointed: "bg-slate-500",
  Hopeful: "bg-emerald-400",
  Embarrassed: "bg-pink-400",
  Playful: "bg-amber-500",
  Sarcastic: "bg-teal-600",
  Tired: "bg-slate-400",
  Mixed: "bg-indigo-500"
};

const MOOD_BAR_COLORS = {
  Happy: "bg-gradient-to-r from-purple-500 to-indigo-500",
  Excited: "bg-gradient-to-r from-pink-400 to-rose-500",
  Calm: "bg-gradient-to-r from-blue-400 to-sky-500",
  Motivated: "bg-gradient-to-r from-emerald-400 to-teal-500",
  Confident: "bg-gradient-to-r from-indigo-500 to-violet-600",
  Grateful: "bg-gradient-to-r from-teal-400 to-emerald-500",
  Neutral: "bg-gradient-to-r from-violet-400 to-purple-500",
  Curious: "bg-gradient-to-r from-amber-400 to-orange-400",
  Confused: "bg-gradient-to-r from-orange-400 to-amber-500",
  Frustrated: "bg-gradient-to-r from-rose-500 to-red-500",
  Angry: "bg-gradient-to-r from-red-600 to-rose-700",
  Anxious: "bg-gradient-to-r from-amber-400 to-orange-500",
  Fearful: "bg-gradient-to-r from-purple-800 to-indigo-900",
  Stressed: "bg-gradient-to-r from-fuchsia-500 to-purple-600",
  Overwhelmed: "bg-gradient-to-r from-purple-900 to-violet-950",
  Lonely: "bg-gradient-to-r from-indigo-400 to-blue-500",
  Sad: "bg-gradient-to-r from-blue-500 to-indigo-600",
  Disappointed: "bg-gradient-to-r from-slate-500 to-gray-600",
  Hopeful: "bg-gradient-to-r from-emerald-400 to-cyan-400",
  Embarrassed: "bg-gradient-to-r from-pink-400 to-rose-400",
  Playful: "bg-gradient-to-r from-amber-400 to-pink-500",
  Sarcastic: "bg-gradient-to-r from-teal-500 to-emerald-600",
  Tired: "bg-gradient-to-r from-slate-400 to-slate-500",
  Mixed: "bg-gradient-to-r from-indigo-500 to-purple-600"
};

export default function VibeAnalysisDrawer({
  vibeAnalysisOpen,
  setVibeAnalysisOpen,
  currentMoodState
}) {
  const currentEmotion = currentMoodState.currentEmotion || currentMoodState.currentMood || "Anxious";
  const currentEmotionConfidence = currentMoodState.currentEmotionConfidence || currentMoodState.confidences?.[currentEmotion] || 82;
  const conversationTrend = currentMoodState.conversationTrend || "Mostly Calm (↑ Anxiety increasing)";
  const baselineMood = currentMoodState.baselineMood || "Calm";
  const reason = currentMoodState.reason || "Detected from your latest message.";
  
  const language = currentMoodState.language || "English";
  const intent = currentMoodState.intent || "Statement";
  const toxicity = currentMoodState.toxicity || "Low";
  const profanityDetected = currentMoodState.profanityDetected || false;

  const confidences = currentMoodState.confidences || {
    Anxious: 82, Stressed: 48, Neutral: 15, Sad: 8, Happy: 2, Angry: 0
  };

  const trajectory = currentMoodState.trajectory || [50, 45, 60, 55, 70, 65, 80];

  // SVG Gauge calculation
  const size = 110;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (currentEmotionConfidence / 100) * circumference;

  // SVG Spline calculations
  const points = trajectory.map((val, idx) => ({
    x: 10 + (idx / 6) * 240,
    y: 80 - (val / 100) * 65,
    val
  }));

  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const cx = (p1.x + p2.x) / 2;
    pathD += ` Q ${p1.x} ${p1.y}, ${cx} ${(p1.y + p2.y) / 2} T ${p2.x} ${p2.y}`;
  }
  const areaD = `${pathD} L 250 85 L 10 85 Z`;
  const lastPointVal = trajectory[trajectory.length - 1] || 50;
  const strokeColor = lastPointVal >= 60 ? "#10B981" : (lastPointVal <= 40 ? "#EF4444" : "#8B5CF6");

  const getLangFlag = (lang) => {
    if (lang === "Hinglish") return "🇮🇳 Hinglish";
    if (lang === "Hindi") return "🇮🇳 Hindi";
    return "🌐 English";
  };

  return (
    <>
      {/* ── Persistent Right Panel / Drawer ── */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 lg:relative lg:z-auto w-[330px] flex-shrink-0 flex flex-col
          bg-[#F7F8FC] dark:bg-[#0e0a1b] border-l border-[#E7E7EF] dark:border-white/5
          text-[#18181B] dark:text-gray-200 ${
            vibeAnalysisOpen ? "translate-x-0 lg:w-[330px]" : "translate-x-full lg:w-0 lg:translate-x-0"
          } overflow-hidden font-sans shadow-sm`}
      >
        {/* Header */}
        <div className="p-4 flex items-center justify-between bg-white dark:bg-transparent border-b border-[#E7E7EF] dark:border-white/5">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-purple-600 dark:text-pink-500" />
            <h2 className="text-sm font-bold text-[#18181B] dark:text-white tracking-wide">Vibe Analytics</h2>
          </div>
          <button
            onClick={() => setVibeAnalysisOpen(false)}
            className="p-1 text-[#71717A] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
          
          {/* CARD 1: Current Emotion (100% Latest Message Driven) */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs flex flex-col items-center text-center relative space-y-2">
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">Current Emotion</span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20">
                Latest Message
              </span>
            </div>

            <div className="relative flex items-center justify-center my-1">
              <svg width={size} height={size} className="transform -rotate-90">
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  className="text-purple-100 dark:text-white/10 fill-none"
                />
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="url(#purpleGradient)"
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="fill-none transition-all duration-700 ease-out"
                />
                <defs>
                  <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#7C3AED" />
                    <stop offset="100%" stopColor="#EC4899" />
                  </linearGradient>
                </defs>
              </svg>

              <div className="absolute inset-0 flex items-center justify-center text-3xl">
                {MOOD_EMOJIS[currentEmotion] || "😟"}
              </div>
            </div>

            <h3 className="text-xl font-bold text-[#18181B] dark:text-white mt-1">{currentEmotion}</h3>
            <p className="text-2xl font-black text-purple-700 dark:text-purple-400">{currentEmotionConfidence}%</p>
            
            <p className="text-[11px] text-[#71717A] dark:text-gray-400 leading-relaxed italic bg-purple-50 dark:bg-white/5 p-2.5 rounded-xl border border-purple-100 dark:border-white/5 w-full mt-1">
              "{reason}"
            </p>
          </div>

          {/* CARD 2: Meta Analytics Badges (Language, Intent, Toxicity, Profanity) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-2.5">
            <p className="text-[11px] font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">Semantic Insights</p>
            
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              {/* Language */}
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-[#18181B] dark:text-gray-200">{getLangFlag(language)}</span>
              </div>

              {/* Intent */}
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-purple-500" />
                <span className="text-[#18181B] dark:text-gray-200 truncate">{intent}</span>
              </div>

              {/* Toxicity */}
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-gray-500">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-[10px] font-semibold text-gray-400">Toxicity</span>
                </div>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                  toxicity === "High" ? "bg-rose-500/10 text-rose-500" : (toxicity === "Medium" ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500")
                }`}>
                  {toxicity}
                </span>
              </div>

              {/* Profanity */}
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-gray-500">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-[10px] font-semibold text-gray-400">Profanity</span>
                </div>
                <span className={`text-[10px] font-black ${profanityDetected ? "text-rose-500" : "text-gray-400"}`}>
                  {profanityDetected ? "Detected" : "None"}
                </span>
              </div>
            </div>
          </div>

          {/* CARD 3 & 4: Conversation Trend & Baseline Mood */}
          <div className="grid grid-cols-2 gap-3">
            {/* Conversation Trend */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-1">
              <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400">
                <TrendingUp className="w-3.5 h-3.5" />
                <p className="text-[10px] font-bold uppercase tracking-wider">Trend</p>
              </div>
              <p className="text-xs font-bold text-[#18181B] dark:text-white truncate">{conversationTrend}</p>
              <p className="text-[10px] text-[#71717A] dark:text-gray-400">Recent messages</p>
            </div>

            {/* Baseline Mood */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-1">
              <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                <Compass className="w-3.5 h-3.5" />
                <p className="text-[10px] font-bold uppercase tracking-wider">Baseline</p>
              </div>
              <p className="text-xs font-bold text-[#18181B] dark:text-white flex items-center gap-1">
                <span>{MOOD_EMOJIS[baselineMood] || "😌"}</span>
                <span>{baselineMood}</span>
              </p>
              <p className="text-[10px] text-[#71717A] dark:text-gray-400">Overall history</p>
            </div>
          </div>

          {/* CARD 5: Emotion Breakdown (24-Emotion Taxonomy) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-3">
            <p className="text-[11px] font-semibold text-[#71717A] dark:text-gray-400">Emotion Breakdown</p>

            <div className="space-y-3">
              {Object.entries(confidences)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([mood, val]) => (
                  <div key={mood} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-[85px]">
                      <span className={`w-2 h-2 rounded-full ${MOOD_DOT_COLORS[mood] || "bg-purple-600"}`} />
                      <span className="text-[#52525B] dark:text-gray-300 font-medium">{mood}</span>
                    </div>

                    <div className="flex-1 mx-3 h-2 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${MOOD_BAR_COLORS[mood] || "bg-purple-600"} rounded-full transition-all duration-500`}
                        style={{ width: `${val}%` }}
                      />
                    </div>

                    <span className="text-[#71717A] dark:text-gray-400 font-semibold w-7 text-right">{val}%</span>
                  </div>
                ))}
            </div>
          </div>

          {/* CARD 6: Valence Curve Graph */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <p className="text-[11px] font-semibold text-[#71717A] dark:text-gray-400">Valence Curve</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20">
                {currentEmotion}
              </span>
            </div>

            <div className="relative pt-1">
              <svg viewBox="0 0 260 90" className="w-full h-24 overflow-visible">
                <defs>
                  <linearGradient id="valenceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity="0.30" />
                    <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                <line x1="10" y1="20" x2="250" y2="20" stroke="currentColor" strokeDasharray="3 3" className="text-gray-200 dark:text-white/10" />
                <line x1="10" y1="48" x2="250" y2="48" stroke="currentColor" strokeDasharray="3 3" className="text-gray-200 dark:text-white/10" />
                <line x1="10" y1="75" x2="250" y2="75" stroke="currentColor" strokeDasharray="3 3" className="text-gray-200 dark:text-white/10" />

                <path d={areaD} fill="url(#valenceGradient)" className="transition-all duration-500" />
                <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" className="transition-all duration-500" />

                {points.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={i === points.length - 1 ? "4.5" : "2.5"}
                    fill={strokeColor}
                    stroke="#FFFFFF"
                    strokeWidth={i === points.length - 1 ? "2" : "1"}
                    className="transition-all duration-500"
                  />
                ))}
              </svg>

              <div className="flex justify-between text-[9px] text-[#71717A] dark:text-gray-500 font-medium px-1 mt-1">
                <span>Msg 1</span>
                <span>Msg 2</span>
                <span>Msg 3</span>
                <span>Msg 4</span>
                <span>Msg 5</span>
                <span>Msg 6</span>
                <span className="font-bold text-purple-600 dark:text-purple-400">Latest</span>
              </div>
            </div>
          </div>

          {/* CARD 7: AI Insight */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs flex gap-3 items-start">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 flex-shrink-0">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-[#18181B] dark:text-white mb-0.5">AI Insight</h5>
              <p className="text-xs text-[#52525B] dark:text-gray-400 leading-relaxed">
                {currentMoodState.explanation || "Multilingual semantic analysis detects emotion context and user intent."}
              </p>
            </div>
          </div>

        </div>
      </aside>

      {/* Mobile Backdrop */}
      {vibeAnalysisOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setVibeAnalysisOpen(false)}
        />
      )}
    </>
  );
}
