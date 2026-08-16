import React, { useState, useEffect, useRef } from "react";
import { Smile, Mic, MicOff, Send, X, Cpu, ChevronUp, Check } from "lucide-react";

const EMOJI_LIST = [
  "😊", "😄", "✨", "🌸", "💜", "💛", "🥺", "😌",
  "😴", "😭", "😡", "😰", "😤", "🤩", "🚀", "🍃",
  "💬", "📚", "🌙", "🌻", "⭐", "💪", "🙌", "❤️"
];

const MODEL_OPTIONS = [
  { id: "openai/gpt-oss-120b", name: "GPT OSS 120B", desc: "Deep & High Intelligence", icon: "✨" },
  { id: "openai/gpt-oss-20b", name: "GPT OSS 20B", desc: "Fast & Lightweight", icon: "⚡" },
  { id: "qwen/qwen3.6-27b", name: "Qwen 3.6 27B", desc: "Balanced Reasoning", icon: "🧠" },
  { id: "groq/compound", name: "Groq Compound", desc: "Compound Engine", icon: "🚀" },
];

const formatSpeechQuestion = (text) => {
  if (!text) return text;
  const clean = text.trim();
  if (/[?.!]$/.test(clean)) return clean; // Already has punctuation

  const questionStarters = [
    "what", "why", "how", "when", "where", "who", "which", "whose", "whom",
    "is", "are", "am", "can", "could", "should", "would", "will", "do", "does", "did",
    "have", "has", "had", "may", "might", "shall", "so what", "tell me", "am i"
  ];

  const lower = clean.toLowerCase();
  const isQuestion = questionStarters.some(starter => 
    lower.startsWith(starter + " ") || lower.includes(" " + starter + " ") || lower === starter
  );

  return isQuestion ? `${clean}?` : clean;
};

export default function InputBar({
  input,
  setInput,
  loading,
  sendMessage,
  selectedModel = "openai/gpt-oss-120b",
  setSelectedModel
}) {



  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const voiceBaseTextRef = useRef("");
  const textareaRef = useRef(null);

  const currentModelObj = MODEL_OPTIONS.find(m => m.id === selectedModel) || MODEL_OPTIONS[0];

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  // Initialize Web Speech API SpeechRecognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = 0; i < event.results.length; i++) {
          const transcriptChunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcriptChunk + " ";
          } else {
            interimTranscript += transcriptChunk;
          }
        }

        const rawVoiceText = (finalTranscript + interimTranscript).trim();
        if (rawVoiceText) {
          const formattedVoiceText = formatSpeechQuestion(rawVoiceText);
          const prefix = voiceBaseTextRef.current ? `${voiceBaseTextRef.current.trim()} ` : "";
          const fullTextToSend = prefix + formattedVoiceText;
          setInput(fullTextToSend);

          // Reset 5-second silence auto-send timer
          clearSilenceTimer();
          silenceTimerRef.current = setTimeout(() => {
            if (recognitionRef.current) {
              try { recognitionRef.current.stop(); } catch { /* ignore stop error */ }
            }
            setIsListening(false);
            sendMessage(fullTextToSend);
          }, 5000);
        }

      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        clearSilenceTimer();
        setIsListening(false);
      };

      recognition.onend = () => {
        clearSilenceTimer();
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
    return () => clearSilenceTimer();
  }, [setInput, sendMessage]);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert("Voice input is not supported in this browser. Please try Chrome, Edge, or Safari.");
      return;
    }

    if (isListening) {
      clearSilenceTimer();
      try { recognitionRef.current.stop(); } catch { /* ignore stop error */ }
      setIsListening(false);
    } else {
      try {
        voiceBaseTextRef.current = input; // preserve existing text
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn("Speech start failed:", err);
      }
    }
  };

  const handleEmojiClick = (emoji) => {
    setInput((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  return (
    <div className="relative z-10 flex-shrink-0 px-4 sm:px-8 py-4 bg-[#F7F8FC] dark:bg-[#0d0a1a] border-t border-[#E7E7EF] dark:border-white/5">
      <div className="max-w-3xl mx-auto relative">
        
        {/* Interactive Emoji Picker Popover */}
        {showEmojiPicker && (
          <div className="absolute bottom-full mb-3 right-12 z-50 w-64 p-3 bg-white dark:bg-[#18142a] border border-[#E7E7EF] dark:border-white/10 rounded-2xl shadow-xl animate-fadeIn">
            <div className="flex justify-between items-center pb-2 mb-2 border-b border-gray-100 dark:border-white/5">
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Pick an Emoji</span>
              <button
                onClick={() => setShowEmojiPicker(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1.5 text-xl max-h-40 overflow-y-auto p-1">
              {EMOJI_LIST.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => handleEmojiClick(emoji)}
                  className="p-1.5 rounded-xl hover:bg-violet-50 dark:hover:bg-white/10 transition-transform active:scale-125"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar Container */}
        <div className="flex items-center gap-2.5 bg-white dark:bg-[#130f24] border border-[#E7E7EF] dark:border-white/10 rounded-[20px] px-4 py-2.5 shadow-md shadow-black/5 dark:shadow-black/30">
          <textarea
            ref={textareaRef}
            className="flex-1 bg-transparent text-[#18181B] dark:text-white placeholder-[#71717A] dark:placeholder-gray-500 text-sm focus:outline-none resize-none max-h-32 font-sans"
            rows={1}
            value={input}
            disabled={loading}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={isListening ? "Listening to your voice..." : "Tell me what's on your mind..."}
          />

          {/* Action icons & Model Pill Selector */}
          <div className="flex items-center gap-1.5 text-[#71717A] dark:text-gray-400">
            {/* Model Selector Pill inside InputBar */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowModelPicker((prev) => !prev);
                  setShowEmojiPicker(false);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-white/5 dark:hover:bg-white/10 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-white/10 text-xs font-semibold transition-all shadow-2xs"
                title="Switch AI Model"
              >
                <Cpu className="w-3.5 h-3.5 text-violet-600 dark:text-pink-400" />
                <span className="hidden sm:inline font-medium text-[11px]">{currentModelObj.name}</span>
                <ChevronUp className={`w-3 h-3 text-violet-400 transition-transform ${showModelPicker ? "rotate-180" : ""}`} />
              </button>

              {/* Model Picker Popover */}
              {showModelPicker && (
                <div className="absolute bottom-full mb-3 right-0 z-50 w-64 p-2 bg-white dark:bg-[#18142a] border border-[#E7E7EF] dark:border-white/10 rounded-2xl shadow-xl space-y-1 animate-fadeIn">
                  <div className="px-2.5 py-1.5 border-b border-gray-100 dark:border-white/5 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">AI Model</span>
                    <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">Groq Powered</span>
                  </div>
                  {MODEL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        if (setSelectedModel) setSelectedModel(opt.id);
                        setShowModelPicker(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition-all ${
                        selectedModel === opt.id
                          ? "bg-violet-50 dark:bg-violet-900/40 text-violet-900 dark:text-white font-semibold border border-violet-200 dark:border-violet-500/30"
                          : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{opt.icon}</span>
                        <div>
                          <p className="text-xs leading-tight">{opt.name}</p>
                          <p className="text-[10px] text-gray-400">{opt.desc}</p>
                        </div>
                      </div>
                      {selectedModel === opt.id && (
                        <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Emoji Toggle Button */}
            <button
              onClick={() => {
                setShowEmojiPicker((prev) => !prev);
                setShowModelPicker(false);
              }}
              className={`p-1.5 rounded-xl transition-all ${
                showEmojiPicker
                  ? "bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300"
                  : "hover:text-[#18181B] dark:hover:text-gray-200"
              }`}
              title="Emoji"
            >
              <Smile className="w-4 h-4" />
            </button>

            {/* Voice Dictation Button */}
            <button
              onClick={toggleVoiceInput}
              className={`p-1.5 rounded-xl transition-all ${
                isListening
                  ? "bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30"
                  : "hover:text-[#18181B] dark:hover:text-gray-200"
              }`}
              title={isListening ? "Stop listening" : "Voice dictation"}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          {/* Send Button */}
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className={`flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0 transition-all duration-200 ${
              loading || !input.trim()
                ? "bg-gray-200 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                : "bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-violet-600 dark:to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-600/30 active:scale-95"
            }`}
          >
            <Send className="w-4 h-4 -translate-x-px translate-y-px" />
          </button>
        </div>

      </div>
    </div>
  );
}

