import React, { useState } from "react";
import { X, Sliders, Shield, Monitor, Sparkles, Trash2, Check, Moon, Sun, Type, Globe, Cpu } from "lucide-react";

export default function SettingsModal({
  settingsOpen,
  setSettingsOpen,
  isDarkMode,
  setIsDarkMode,
  moodDetectionEnabled,
  setMoodDetectionEnabled,
  selectedModel = "openai/gpt-oss-120b",
  setSelectedModel,



  sensitivity,
  setSensitivity,
  aiTone,
  setAiTone,
  fontSize,
  setFontSize,
  language,
  setLanguage,
  clearAllData
}) {

  const [activeTab, setActiveTab] = useState("general");
  const [clearedNotice, setClearedNotice] = useState(false);

  if (!settingsOpen) return null;

  const handleClear = () => {
    if (clearAllData) clearAllData();
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm font-sans animate-fadeIn">
      <div className="w-full max-w-2xl bg-white dark:bg-[#120e24] border border-[#E7E7EF] dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-[#18181B] dark:text-gray-100 transition-all duration-300">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E7E7EF] dark:border-white/5 flex items-center justify-between bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-pink-500/5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-600/10 dark:bg-violet-400/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#18181B] dark:text-white">Settings</h2>
              <p className="text-[11px] text-[#71717A] dark:text-gray-400">Customize your mental health buddy experience</p>
            </div>
          </div>
          <button
            onClick={() => setSettingsOpen(false)}
            className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body Container with Side/Top Tabs */}
        <div className="flex flex-col sm:flex-row flex-1 min-h-0 overflow-y-auto sm:overflow-y-hidden">
          
          {/* Navigation Tabs (Horizontal on mobile, Side panel on sm+) */}
          <div className="w-full sm:w-48 border-b sm:border-b-0 sm:border-r border-[#E7E7EF] dark:border-white/5 p-2.5 sm:p-3 flex sm:flex-col gap-1.5 overflow-x-auto sm:overflow-x-visible bg-[#FCFCFD] dark:bg-black/20 flex-shrink-0 no-scrollbar">
            <button
              onClick={() => setActiveTab("general")}
              className={`flex-shrink-0 sm:w-full flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-semibold text-left transition-all duration-200 ${
                activeTab === "general"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-600/20"
                  : "text-[#52525B] dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#18181B] dark:hover:text-white"
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>General</span>
            </button>

            <button
              onClick={() => setActiveTab("mood")}
              className={`flex-shrink-0 sm:w-full flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-semibold text-left transition-all duration-200 ${
                activeTab === "mood"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-600/20"
                  : "text-[#52525B] dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#18181B] dark:hover:text-white"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Mood & AI</span>
            </button>

            <button
              onClick={() => setActiveTab("privacy")}
              className={`flex-shrink-0 sm:w-full flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-semibold text-left transition-all duration-200 ${
                activeTab === "privacy"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-600/20"
                  : "text-[#52525B] dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#18181B] dark:hover:text-white"
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Privacy & Data</span>
            </button>
          </div>

          {/* Right Tab Content Panels */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10">

            
            {/* GENERAL TAB */}
            {activeTab === "general" && (
              <div className="space-y-6">
                
                {/* Theme Section */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">Appearance & Theme</h3>
                  <div className="p-4 rounded-2xl border border-[#E7E7EF] dark:border-white/5 bg-white dark:bg-white/5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                          {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#18181B] dark:text-white">Visual Mode</p>
                          <p className="text-[11px] text-[#71717A] dark:text-gray-400">Select your preferred application color theme</p>
                        </div>
                      </div>

                      {/* Theme Toggle Pill */}
                      <div className="flex bg-gray-100 dark:bg-black/40 p-1 rounded-xl border border-gray-200 dark:border-white/10">
                        <button
                          onClick={() => setIsDarkMode(false)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                            !isDarkMode
                              ? "bg-white text-purple-700 shadow-xs"
                              : "text-gray-400 hover:text-gray-200"
                          }`}
                        >
                          ☀️ Light
                        </button>
                        <button
                          onClick={() => setIsDarkMode(true)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                            isDarkMode
                              ? "bg-violet-600 text-white shadow-xs"
                              : "text-gray-500 hover:text-gray-300"
                          }`}
                        >
                          🌙 Dark
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interface Customization */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">Interface Options</h3>
                  <div className="p-4 rounded-2xl border border-[#E7E7EF] dark:border-white/5 bg-white dark:bg-white/5 shadow-xs space-y-4">
                    
                    {/* Font Size */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                          <Type className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#18181B] dark:text-white">Font Size</p>
                          <p className="text-[11px] text-[#71717A] dark:text-gray-400">Adjust overall text scaling in messages</p>
                        </div>
                      </div>

                      <select
                        value={fontSize}
                        onChange={(e) => setFontSize(e.target.value)}
                        className="text-xs font-semibold bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-[#18181B] dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium (Default)</option>
                        <option value="large">Large</option>
                      </select>
                    </div>

                    {/* Language */}
                    <div className="flex items-center justify-between border-t border-gray-100 dark:border-white/5 pt-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#18181B] dark:text-white">Language</p>
                          <p className="text-[11px] text-[#71717A] dark:text-gray-400">Interface & bot conversation language</p>
                        </div>
                      </div>

                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="text-xs font-semibold bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-[#18181B] dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        <option value="en">English (US)</option>
                        <option value="es">Spanish (Español)</option>
                        <option value="fr">French (Français)</option>
                        <option value="hi">Hindi (हिंदी)</option>
                      </select>
                    </div>

                  </div>
                </div>

              </div>
            )}

            {/* MOOD & AI TAB */}
            {activeTab === "mood" && (
              <div className="space-y-6">
                
                {/* AI Model Selector */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">AI Language Model</h3>
                  <div className="p-4 rounded-2xl border border-[#E7E7EF] dark:border-white/5 bg-white dark:bg-white/5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                          <Cpu className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#18181B] dark:text-white">Active Intelligence Engine</p>
                          <p className="text-[11px] text-[#71717A] dark:text-gray-400">Select model for chat reasoning and speed</p>
                        </div>
                      </div>

                      {setSelectedModel && (
                        <select
                          value={selectedModel}
                          onChange={(e) => setSelectedModel(e.target.value)}
                          className="text-xs font-semibold bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-[#18181B] dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-500 max-w-[200px] truncate"
                        >
                          <option value="openai/gpt-oss-120b">GPT OSS 120B (Default - High Intelligence)</option>
                          <option value="openai/gpt-oss-20b">GPT OSS 20B (Fast & Lightweight)</option>
                          <option value="qwen/qwen3.6-27b">Qwen 3.6 27B (Balanced Reasoning)</option>
                          <option value="groq/compound">Groq Compound (Compound Engine)</option>
                        </select>




                      )}
                    </div>
                  </div>
                </div>

                {/* Detection Controls */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">Mood Engine Setup</h3>
                  <div className="p-4 rounded-2xl border border-[#E7E7EF] dark:border-white/5 bg-white dark:bg-white/5 shadow-xs space-y-4">

                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#18181B] dark:text-white">Enable Real-Time Detection</p>
                        <p className="text-[11px] text-[#71717A] dark:text-gray-400">Dynamically track mood trends during chats</p>
                      </div>
                      <button
                        onClick={() => setMoodDetectionEnabled(prev => !prev)}
                        className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors ${
                          moodDetectionEnabled ? "bg-violet-600 justify-end" : "bg-gray-300 dark:bg-gray-700 justify-start"
                        }`}
                      >
                        <span className="w-5 h-5 rounded-full bg-white shadow-md transform transition-transform" />
                      </button>
                    </div>

                    <div className="border-t border-gray-100 dark:border-white/5 pt-3 space-y-2">
                      <p className="text-xs font-bold text-[#18181B] dark:text-white">Detection Sensitivity</p>
                      <p className="text-[11px] text-[#71717A] dark:text-gray-400 mb-2">Controls how fast mood confidences shift between user messages</p>
                      <div className="flex gap-2">
                        {[
                          { id: "Low", desc: "High Inertia (Slow)" },
                          { id: "Medium", desc: "Balanced (Recommended)" },
                          { id: "High", desc: "Fast Inertia (Sensitive)" }
                        ].map(item => (
                          <button
                            key={item.id}
                            onClick={() => setSensitivity(item.id)}
                            className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all text-center border ${
                              sensitivity === item.id
                                ? "bg-violet-600 text-white border-violet-500 shadow-sm"
                                : "bg-gray-50 dark:bg-white/5 text-[#52525B] dark:text-gray-400 border-gray-200 dark:border-white/10 hover:bg-gray-100"
                            }`}
                          >
                            <div>{item.id}</div>
                            <div className="text-[9px] font-normal opacity-80 mt-0.5">{item.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>

                {/* AI Persona Selector */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">AI Support Tone</h3>
                  <div className="p-4 rounded-2xl border border-[#E7E7EF] dark:border-white/5 bg-white dark:bg-white/5 shadow-xs space-y-2">
                    {[
                      { title: "Empathetic & Supportive", desc: "Warm, compassionate responses focused on emotional validation" },
                      { title: "Direct & Practical", desc: "Action-oriented advice, clear solutions, and problem-solving focus" },
                      { title: "Gentle & Reflective", desc: "Mindful questions and calm space for self-reflection" }
                    ].map(toneItem => (
                      <button
                        key={toneItem.title}
                        onClick={() => setAiTone(toneItem.title)}
                        className={`w-full flex items-start justify-between p-3 rounded-xl text-left border transition-all ${
                          aiTone === toneItem.title
                            ? "bg-violet-50 dark:bg-violet-900/30 border-violet-300 dark:border-violet-500/40 text-violet-900 dark:text-white"
                            : "bg-transparent border-transparent hover:bg-gray-50 dark:hover:bg-white/5 text-[#52525B] dark:text-gray-400"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold">{toneItem.title}</p>
                          <p className="text-[11px] text-[#71717A] dark:text-gray-400">{toneItem.desc}</p>
                        </div>
                        {aiTone === toneItem.title && (
                          <div className="p-1 rounded-full bg-violet-600 text-white mt-0.5">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* PRIVACY TAB */}
            {activeTab === "privacy" && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#71717A] dark:text-gray-400 uppercase tracking-wider">Data & Storage Controls</h3>
                  <div className="p-4 rounded-2xl border border-[#E7E7EF] dark:border-white/5 bg-white dark:bg-white/5 shadow-xs space-y-4">
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#18181B] dark:text-white">Browser Storage Status</p>
                        <p className="text-[11px] text-[#71717A] dark:text-gray-400">All conversation logs stay encrypted locally on your device</p>
                      </div>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                        ● Local Only
                      </span>
                    </div>

                    <div className="border-t border-gray-100 dark:border-white/5 pt-4 space-y-2">
                      <p className="text-xs font-bold text-[#18181B] dark:text-white">Reset Local History</p>
                      <p className="text-[11px] text-[#71717A] dark:text-gray-400 mb-3">Permanently delete all saved chats and start fresh</p>
                      
                      <button
                        onClick={handleClear}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-bold transition-all active:scale-95"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Clear All Conversations</span>
                      </button>

                      {clearedNotice && (
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-2 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20 animate-fadeIn">
                          <Check className="w-4 h-4" />
                          <span>All chat history and local data reset successfully!</span>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[#E7E7EF] dark:border-white/5 bg-[#FCFCFD] dark:bg-white/5 flex justify-between items-center text-xs text-[#71717A] dark:text-gray-400">
          <span className="font-medium">Vibe Catcher v1.0.0</span>
          <button
            onClick={() => setSettingsOpen(false)}
            className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold shadow-md shadow-violet-600/20 transition-all active:scale-95"
          >
            Save & Done
          </button>
        </div>

      </div>
    </div>
  );
}
