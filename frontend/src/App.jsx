import { useState, useRef, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import ChatArea from "./components/ChatArea";
import InputBar from "./components/InputBar";
import VibeAnalysisDrawer from "./components/VibeAnalysisDrawer";
import SettingsModal from "./components/SettingsModal";
import { analyzeMoodAndIntensity } from "./components/MoodEngine";

const generateId = () =>
  Math.random().toString(36).substring(2) + Date.now().toString(36);

const WELCOME_MSG = () => ({
  text: "Hey! 👋 I'm Vibe Catcher, your little mental health buddy. How's your heart doing today?",
  sender: "bot",
  time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
});

const freshConversation = () => ({
  id: generateId(),
  title: "New Chat",
  messages: [WELCOME_MSG()],
  createdAt: Date.now(),
  moodState: {
    currentEmotion: "Neutral",
    baselineMood: "Neutral",
    currentMood: "Neutral",
    confidences: {
      Happy: 0, Neutral: 100, Sad: 0, Angry: 0, Anxious: 0,
      Stressed: 0, Excited: 0, Motivated: 0, Tired: 0, Calm: 0
    },
    explanation: "Your conversation baseline is steady and neutral."
  }
});

// Determine backend API URL: always use localhost in development mode
const API_BASE_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : (import.meta.env.VITE_API_URL || "http://localhost:5000");

function App() {
  // ── Dark mode ──────────────────────────────────────────────────────────────
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const s = localStorage.getItem("darkMode");
      return s !== null ? JSON.parse(s) : false;
    } catch { return false; }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    localStorage.setItem("darkMode", JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // ── Warmup Ping on Load ────────────────────────────────────────────────────
  useEffect(() => {
    const warmupBackend = async () => {
      try {
        await fetch(API_BASE_URL);
      } catch (error) {
        console.warn("Silent warmup ping failed:", error);
      }
    };
    warmupBackend();
  }, []);

  // ── Sidebar & Drawer State (Breakpoint 1024px) ─────────────────────────────
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  const [vibeAnalysisOpen, setVibeAnalysisOpen] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 1024;
    }
    return false;
  });

  const lastWidth = useRef(typeof window !== "undefined" ? window.innerWidth : 1024);

  // Mobile Drawer Mutual Exclusion handlers (< 1024px)
  const handleSetSidebarOpen = (valOrFn) => {
    setSidebarOpen((prev) => {
      const next = typeof valOrFn === "function" ? valOrFn(prev) : valOrFn;
      if (next && window.innerWidth < 1024) {
        setVibeAnalysisOpen(false);
      }
      return next;
    });
  };

  const handleSetVibeAnalysisOpen = (valOrFn) => {
    setVibeAnalysisOpen((prev) => {
      const next = typeof valOrFn === "function" ? valOrFn(prev) : valOrFn;
      if (next && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
      return next;
    });
  };

  const [moodDetectionEnabled, setMoodDetectionEnabled] = useState(() => {
    try {
      const s = localStorage.getItem("moodDetectionEnabled");
      return s !== null ? JSON.parse(s) : true;
    } catch { return true; }
  });

  useEffect(() => {
    localStorage.setItem("moodDetectionEnabled", JSON.stringify(moodDetectionEnabled));
  }, [moodDetectionEnabled]);

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings State & Persistence
  const [selectedModel, setSelectedModel] = useState(() => {
    try { return localStorage.getItem("setting_selectedModel") || "openai/gpt-oss-120b"; } catch { return "openai/gpt-oss-120b"; }
  });



  const [sensitivity, setSensitivity] = useState(() => {
    try { return localStorage.getItem("setting_sensitivity") || "Medium"; } catch { return "Medium"; }
  });
  const [aiTone, setAiTone] = useState(() => {
    try { return localStorage.getItem("setting_aiTone") || "Empathetic & Supportive"; } catch { return "Empathetic & Supportive"; }
  });
  const [fontSize, setFontSize] = useState(() => {
    try { return localStorage.getItem("setting_fontSize") || "medium"; } catch { return "medium"; }
  });
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem("setting_language") || "en"; } catch { return "en"; }
  });

  useEffect(() => { localStorage.setItem("setting_selectedModel", selectedModel); }, [selectedModel]);
  useEffect(() => { localStorage.setItem("setting_sensitivity", sensitivity); }, [sensitivity]);
  useEffect(() => { localStorage.setItem("setting_aiTone", aiTone); }, [aiTone]);
  useEffect(() => { localStorage.setItem("setting_fontSize", fontSize); }, [fontSize]);
  useEffect(() => { localStorage.setItem("setting_language", language); }, [language]);


  const clearAllData = () => {
    const conv = freshConversation();
    setConversations([conv]);
    setActiveId(conv.id);
    localStorage.removeItem("conversations");
  };

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 1024 && lastWidth.current >= 1024) {
        setSidebarOpen(false);
        setVibeAnalysisOpen(false);
      } else if (width >= 1024 && lastWidth.current < 1024) {
        setSidebarOpen(true);
        setVibeAnalysisOpen(true);
      }
      lastWidth.current = width;
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ── Conversations ──────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState(() => {
    try {
      const saved = localStorage.getItem("conversations");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [freshConversation()];
  });

  const [activeId, setActiveId] = useState(() => {
    try { return localStorage.getItem("activeConversationId") || null; }
    catch { return null; }
  });

  useEffect(() => {
    const valid = conversations.find((c) => c.id === activeId);
    if (!valid) setActiveId(conversations[0]?.id ?? null);
  }, [conversations, activeId]);

  useEffect(() => {
    localStorage.setItem("conversations", JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    if (activeId) localStorage.setItem("activeConversationId", activeId);
  }, [activeId]);

  const activeConversation = conversations.find((c) => c.id === activeId);
  const messages = activeConversation?.messages ?? [];
  const currentMoodState = activeConversation?.moodState ?? {
    currentMood: "Neutral",
    confidences: {
      Happy: 0, Neutral: 100, Sad: 0, Angry: 0, Anxious: 0,
      Stressed: 0, Excited: 0, Motivated: 0, Tired: 0, Calm: 0
    }
  };

  // ── Input / loading ────────────────────────────────────────────────────────
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const updateConversation = (id, updater) =>
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updater(c) } : c))
    );

  const startNewChat = () => {
    const conv = freshConversation();
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    setInput("");
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const deleteConversation = (id, e) => {
    e.stopPropagation();
    setConversations((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      if (updated.length === 0) {
        const conv = freshConversation();
        setActiveId(conv.id);
        return [conv];
      }
      if (id === activeId) setActiveId(updated[0].id);
      return updated;
    });
  };

  const abortControllerRef = useRef(null);

  // ── Send Message ───────────────────────────────────────────────────────────
  const sendMessage = async (overrideInput) => {
    const userInput = (typeof overrideInput === 'string' ? overrideInput : input).trim();
    if (!userInput || loading || !activeId) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setInput("");
    setLoading(true);

    const userMsg = { text: userInput, sender: "user", time };
    const streamingMsgId = generateId();
    const streamingMsg = { id: streamingMsgId, text: "", sender: "bot", time, streaming: true };

    // Real-Time Sync: Instantly calculate emotion gauge state from user input
    const instantMoodState = moodDetectionEnabled
      ? analyzeMoodAndIntensity(userInput, "Neutral", currentMoodState, [...messages, userMsg])
      : currentMoodState;

    updateConversation(activeId, (c) => {
      const isFirst = !c.messages.some((m) => m.sender === "user");
      return {
        messages: [...c.messages, userMsg, streamingMsg],
        moodState: instantMoodState,
        ...(isFirst ? { title: userInput.slice(0, 42) } : {}),
      };
    });

    try {
      const history = messages.filter((m) => !m.loading && !m.streaming);
      
      let systemContext = "";
      if (moodDetectionEnabled) {
        const detectedCurr = instantMoodState.currentEmotion || instantMoodState.currentMood || "Neutral";
        const detectedBase = instantMoodState.baselineMood || "Neutral";
        const currConf = instantMoodState.confidences?.[detectedCurr] || 0;
        systemContext = `Mood Detection Active: Current Emotion="${detectedCurr}" (${currConf}%), Baseline="${detectedBase}". AI Persona Style="${aiTone}". Note: If user uses bad words or cuss words, mirror their tone naturally with friendly slang, BUT if the user sets a boundary about cussing/gali (e.g., "gali mat de", "don't cuss", "itna gali kyu diya"), strictly do not use any bad words and apologize warmly.`;
      } else {
        systemContext = `AI Persona Style="${aiTone}". Note: If the user sets a boundary about cussing/gali (e.g., "gali mat de", "don't cuss"), strictly do not use any bad words.`;
      }

      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userInput, systemContext, history, model: selectedModel }),
        signal: abortControllerRef.current.signal
      });



      if (!res.ok) throw new Error("API error");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalReply = "";
      let currentMood = "Neutral";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (!raw) continue;

          try {
            const event = JSON.parse(raw);
            if (event.error) {
              finalReply += event.delta || "";
            } else if (event.done) {
              if (event.reply) finalReply = event.reply;
              if (event.mood) currentMood = event.mood;
            } else {
              if (event.mood) currentMood = event.mood;
              if (event.delta) finalReply += event.delta;
              updateConversation(activeId, (c) => ({
                messages: c.messages.map((m) =>
                  m.id === streamingMsgId
                    ? { ...m, text: finalReply, mood: currentMood, streaming: true }
                    : m
                ),
              }));
            }
          } catch {}
        }
      }

      const botMsg = {
        text: finalReply || "Oops! Something went wrong on my end. Please try again 🥺",
        sender: "bot",
        time,
        mood: currentMood,
        streaming: false,
      };

      updateConversation(activeId, (c) => {
        const nextMoodState = moodDetectionEnabled
          ? analyzeMoodAndIntensity(userInput, currentMood, c.moodState, c.messages)
          : c.moodState;

        return {
          messages: c.messages.map((m) => (m.id === streamingMsgId ? botMsg : m)),
          moodState: nextMoodState
        };
      });
    } catch (error) {
      if (error.name === "AbortError") return;
      updateConversation(activeId, (c) => ({
        messages: c.messages.map((m) =>
          m.id === streamingMsgId
            ? { text: "Oops! Couldn't reach the server. Try again 🥺", sender: "bot", time, streaming: false }
            : m
        ),
      }));
    } finally {
      setLoading(false);
    }
  };

  const sendQuickPrompt = (prompt) => {
    if (loading) return;
    setInput(prompt);
    setTimeout(() => {
      sendMessage(prompt);
    }, 0);
  };

  // ── Affirmations ───────────────────────────────────────────────────────────
  const quickPrompts = [
    "I'm feeling anxious today 😟",
    "I just need to vent 💬",
    "I can't sleep at all 😴",
    "I'm feeling really lonely 🌙",
    "I'm so stressed with studies 📚",
    "I'm actually feeling great today! ✨",
  ];

  const affirmations = [
    "Take a deep breath. You are doing your best. 🌸",
    "It's okay to feel whatever you're feeling. 💛",
    "You are worthy of care & kindness. ✨",
    "One step at a time. Be gentle with yourself. 🍃",
    "Your feelings are valid. You are not alone. 💜",
  ];
  const [affirmation] = useState(
    () => affirmations[Math.floor(Math.random() * affirmations.length)]
  );

  return (
    <div className="h-dvh min-h-dvh flex font-sans overflow-hidden bg-[#F7F8FC] dark:bg-[#0c0914] text-[#18181B] dark:text-gray-100 transition-colors duration-300">
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={handleSetSidebarOpen}
        conversations={conversations}
        activeId={activeId}
        setActiveId={setActiveId}
        startNewChat={startNewChat}
        deleteConversation={deleteConversation}
        setInput={setInput}
        moodDetectionEnabled={moodDetectionEnabled}
        setMoodDetectionEnabled={setMoodDetectionEnabled}
        setSettingsOpen={setSettingsOpen}
      />

      <div className="flex-1 flex flex-col min-w-0 relative bg-[#F7F8FC] dark:bg-[#0c0914] transition-colors duration-300 overflow-hidden">
        {/* Decorative background blobs */}
        <div className="pointer-events-none absolute top-0 left-0 w-full h-full overflow-hidden z-0">
          <div className="absolute top-[-5%] right-[10%] w-80 h-80 bg-purple-200/20 dark:bg-pink-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-[10%] left-[5%] w-64 h-64 bg-violet-200/20 dark:bg-violet-500/10 rounded-full blur-3xl" />
          <div className="absolute top-[40%] right-[5%] w-48 h-48 bg-sky-200/20 dark:bg-sky-500/10 rounded-full blur-3xl" />
        </div>

        <Header
          sidebarOpen={sidebarOpen}
          setSidebarOpen={handleSetSidebarOpen}
          moodDetectionEnabled={moodDetectionEnabled}
          setMoodDetectionEnabled={setMoodDetectionEnabled}
          setVibeAnalysisOpen={handleSetVibeAnalysisOpen}
          isDarkMode={isDarkMode}
          setIsDarkMode={setIsDarkMode}
        />

        <ChatArea
          messages={messages}
          loading={loading}
          affirmation={affirmation}
          quickPrompts={quickPrompts}
          sendQuickPrompt={sendQuickPrompt}
          chatEndRef={chatEndRef}
          fontSize={fontSize}
        />

        <InputBar
          input={input}
          setInput={setInput}
          loading={loading}
          sendMessage={sendMessage}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
        />

      </div>

      <VibeAnalysisDrawer
        vibeAnalysisOpen={vibeAnalysisOpen}
        setVibeAnalysisOpen={handleSetVibeAnalysisOpen}
        currentMoodState={currentMoodState}
      />

      <SettingsModal
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        moodDetectionEnabled={moodDetectionEnabled}
        setMoodDetectionEnabled={setMoodDetectionEnabled}
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
        sensitivity={sensitivity}
        setSensitivity={setSensitivity}
        aiTone={aiTone}
        setAiTone={setAiTone}
        fontSize={fontSize}
        setFontSize={setFontSize}
        language={language}
        setLanguage={setLanguage}
        clearAllData={clearAllData}
      />

    </div>
  );
}

export default App;