import React from "react";
import { Activity, X, Lightbulb, TrendingUp } from "lucide-react";

const MOOD_EMOJIS = {
  Happy: "😊",
  Calm: "😌",
  Anxious: "😰",
  Sad: "😢",
  Angry: "🔴",
  Stressed: "😤",
  Excited: "🤩",
  Motivated: "🚀",
  Tired: "🥱",
  Neutral: "😐",
};

const MOOD_DOT_COLORS = {
  Happy: "bg-purple-600",
  Calm: "bg-blue-500",
  Anxious: "bg-amber-500",
  Sad: "bg-indigo-400",
  Angry: "bg-rose-500",
  Stressed: "bg-fuchsia-500",
  Excited: "bg-pink-500",
  Motivated: "bg-emerald-500",
  Tired: "bg-slate-400",
  Neutral: "bg-violet-400",
};

const MOOD_BAR_COLORS = {
  Happy: "bg-gradient-to-r from-purple-500 to-indigo-500",
  Calm: "bg-gradient-to-r from-blue-400 to-sky-500",
  Anxious: "bg-gradient-to-r from-amber-400 to-orange-500",
  Sad: "bg-gradient-to-r from-indigo-400 to-blue-500",
  Angry: "bg-gradient-to-r from-rose-500 to-red-600",
  Stressed: "bg-gradient-to-r from-fuchsia-500 to-purple-600",
  Excited: "bg-gradient-to-r from-pink-400 to-rose-500",
  Motivated: "bg-gradient-to-r from-emerald-400 to-teal-500",
  Tired: "bg-gradient-to-r from-slate-400 to-slate-500",
  Neutral: "bg-gradient-to-r from-violet-400 to-purple-500",
};

export default function VibeAnalysisDrawer({
  vibeAnalysisOpen,
  setVibeAnalysisOpen,
  currentMoodState
}) {
  const currentEmotion = currentMoodState.currentEmotion || currentMoodState.currentMood || "Happy";
  const confidences = currentMoodState.confidences || {
    Happy: 72, Calm: 48, Anxious: 26, Sad: 18, Angry: 12, Stressed: 9
  };
  const currentVal = confidences[currentEmotion] || 72;

  // Real trajectory array (7 values 0-100 representing emotional positivity/valence)
  const trajectory = currentMoodState.trajectory || [50, 45, 60, 55, 70, 65, 80];

  // Map trajectory to SVG coordinates (width 260, height 90)
  const points = trajectory.map((val, idx) => {
    const x = 10 + (idx / 6) * 240;
    // Map 0..100 to y 80..15
    const y = 80 - (val / 100) * 65;
    return { x, y, val };
  });

  // Construct SVG spline path definition
  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const cx = (p1.x + p2.x) / 2;
    pathD += ` Q ${p1.x} ${p1.y}, ${cx} ${(p1.y + p2.y) / 2} T ${p2.x} ${p2.y}`;
  }
  const areaD = `${pathD} L 250 85 L 10 85 Z`;

  // Dynamic trend stroke color
  const lastPointVal = trajectory[trajectory.length - 1] || 50;
  const strokeColor = lastPointVal >= 60 ? "#10B981" : (lastPointVal <= 40 ? "#EF4444" : "#8B5CF6");

  // SVG Circular Gauge parameters
  const size = 110;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (currentVal / 100) * circumference;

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
            <h2 className="text-sm font-bold text-[#18181B] dark:text-white tracking-wide">Vibe Analysis</h2>
          </div>
          <button
            onClick={() => setVibeAnalysisOpen(false)}
            className="p-1 text-[#71717A] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
          
          {/* Card 1: Circular Gauge Current Emotion */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs flex flex-col items-center text-center relative">
            <p className="text-[11px] font-semibold text-[#71717A] dark:text-gray-400 mb-3 self-start">Current Emotion</p>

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
                {MOOD_EMOJIS[currentEmotion] || "😊"}
              </div>
            </div>

            <h3 className="text-xl font-bold text-[#18181B] dark:text-white mt-2">{currentEmotion}</h3>
            <p className="text-2xl font-black text-purple-700 dark:text-purple-400">{currentVal}%</p>
            <p className="text-[11px] text-[#71717A] dark:text-gray-400 mt-1">Based on your latest conversations</p>
          </div>

          {/* Card 2: Emotion Breakdown */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-3">
            <p className="text-[11px] font-semibold text-[#71717A] dark:text-gray-400">Emotion Breakdown</p>

            <div className="space-y-3">
              {Object.entries(confidences)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([mood, val]) => (
                  <div key={mood} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-[75px]">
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

          {/* Card 3: Clear Emotional Valence Trend Chart */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <p className="text-[11px] font-semibold text-[#71717A] dark:text-gray-400">Emotional Valence Trend</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20">
                {currentEmotion}
              </span>
            </div>

            {/* Clear Y-Axis Labels */}
            <div className="flex justify-between text-[9px] font-semibold text-[#71717A] dark:text-gray-400 pt-1">
              <span>Positive ✨</span>
              <span>Neutral 😐</span>
              <span>Stressed 🌧️</span>
            </div>

            {/* SVG Chart Canvas */}
            <div className="relative pt-1">
              <svg viewBox="0 0 260 90" className="w-full h-24 overflow-visible">
                <defs>
                  <linearGradient id="valenceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity="0.30" />
                    <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Grid reference lines */}
                <line x1="10" y1="20" x2="250" y2="20" stroke="currentColor" strokeDasharray="3 3" className="text-gray-200 dark:text-white/10" />
                <line x1="10" y1="48" x2="250" y2="48" stroke="currentColor" strokeDasharray="3 3" className="text-gray-200 dark:text-white/10" />
                <line x1="10" y1="75" x2="250" y2="75" stroke="currentColor" strokeDasharray="3 3" className="text-gray-200 dark:text-white/10" />

                {/* Gradient area */}
                <path d={areaD} fill="url(#valenceGradient)" className="transition-all duration-500" />
                
                {/* Spline curve line */}
                <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" className="transition-all duration-500" />

                {/* Individual message data nodes */}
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

              {/* Message Sequence X-Axis Labels */}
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

          {/* Card 4: AI Insight */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#140e26] border border-[#E7E7EF] dark:border-white/5 shadow-xs flex gap-3 items-start">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 flex-shrink-0">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-[#18181B] dark:text-white mb-0.5">AI Insight</h5>
              <p className="text-xs text-[#52525B] dark:text-gray-400 leading-relaxed">
                {currentMoodState.explanation || "Your rolling mood history reflects your real-time conversation journey."}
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
