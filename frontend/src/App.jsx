import { useState, useRef, useEffect, useMemo } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import ChatArea from "./components/ChatArea";
import InputBar from "./components/InputBar";
import VibeAnalysisDrawer from "./components/VibeAnalysisDrawer";
import SettingsModal from "./components/SettingsModal";
import AuthModal from "./components/AuthModal";
import UserProfileModal from "./components/UserProfileModal";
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
    valenceScore: 50,
    arousalScore: 50,
    confidences: {
      Happy: 0, Neutral: 100, Sad: 0, Angry: 0, Anxious: 0,
      Stressed: 0, Excited: 0, Motivated: 0, Tired: 0, Calm: 0
    },
    explanation: "Your conversation baseline is steady and neutral."
  }
});


// Determine backend API URL: supports VITE_API_URL, VITE_BACKEND_URL, localhost in dev, or relative path in production
const API_BASE_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");

function App() {
  // ── Auth & Profile State ───────────────────────────────────────────────────
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [isLimitReached, setIsLimitReached] = useState(false);
  const [guestSentCount, setGuestSentCount] = useState(() => {
    try {
      const saved = localStorage.getItem("guestSentCount");
      return saved ? parseInt(saved, 10) : 0;
    } catch { return 0; }
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      const loginTime = localStorage.getItem("authLoginTime");
      if (saved && loginTime) {
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - parseInt(loginTime, 10) > sevenDaysMs) {
          return null;
        }
      }
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [authToken, setAuthToken] = useState(() => {
    try {
      const token = localStorage.getItem("authToken");
      const loginTime = localStorage.getItem("authLoginTime");
      if (token && loginTime) {
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - parseInt(loginTime, 10) > sevenDaysMs) {
          localStorage.removeItem("user");
          localStorage.removeItem("authToken");
          localStorage.removeItem("authLoginTime");
          return null;
        }
      }
      return token || null;
    } catch { return null; }
  });

  useEffect(() => {
    localStorage.setItem("guestSentCount", guestSentCount.toString());
  }, [guestSentCount]);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!authToken) return;
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            setUser(data.user);
            localStorage.setItem("user", JSON.stringify(data.user));
          }
        } else if (res.status === 401 || res.status === 403) {
          handleLogout();
        }
      } catch (err) {
        console.warn("Server connection offline; preserving signed-in state locally:", err);
      }
    };
    fetchUserProfile();
  }, [authToken]);

  const handleAuthSuccess = (userData, token) => {
    setUser(userData);
    setAuthToken(token);
    setIsLimitReached(false);
    const now = Date.now().toString();
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("authToken", token);
    localStorage.setItem("authLoginTime", now);
  };

  const handleUpdateUser = (updatedUserData) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedUserData };
      localStorage.setItem("user", JSON.stringify(merged));
      return merged;
    });
  };

  const handleLogout = () => {
    setUser(null);
    setAuthToken(null);
    setIsLimitReached(false);
    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    localStorage.removeItem("authLoginTime");
    localStorage.removeItem("conversations");
    localStorage.removeItem("activeConversationId");
    const fresh = freshConversation();
    setConversations([fresh]);
    setActiveId(fresh.id);
  };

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
      const savedUser = localStorage.getItem("user");
      // Only restore saved conversations if a registered user session exists
      if (savedUser) {
        const saved = localStorage.getItem("conversations");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch { /* ignore invalid saved state */ }
    return [freshConversation()];
  });

  const [activeId, setActiveId] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? localStorage.getItem("activeConversationId") || null : null;
    }
    catch { return null; }
  });

  useEffect(() => {
    const valid = conversations.find((c) => c.id === activeId);
    if (!valid) setActiveId(conversations[0]?.id ?? null);
  }, [conversations, activeId]);

  // Persist conversations to localStorage ONLY when user is signed in
  useEffect(() => {
    if (user) {
      localStorage.setItem("conversations", JSON.stringify(conversations));
    } else {
      localStorage.removeItem("conversations");
    }
  }, [conversations, user]);

  useEffect(() => {
    if (user && activeId) {
      localStorage.setItem("activeConversationId", activeId);
    } else {
      localStorage.removeItem("activeConversationId");
    }
  }, [activeId, user]);

  const activeConversation = conversations.find((c) => c.id === activeId);
  const messages = useMemo(() => activeConversation?.messages ?? [], [activeConversation?.messages]);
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

    // Guest Preview Limit Check: Max 2 messages for unauthenticated users
    if (!user && guestSentCount >= 2) {
      setIsLimitReached(true);
      setAuthModalOpen(true);
      return;
    }

    if (!user) {
      setGuestSentCount((c) => c + 1);
    }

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

      const headers = { "Content-Type": "application/json" };
      if (authToken) {
        headers["Authorization"] = `Bearer ${authToken}`;
      }

      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers,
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

            // 1. LLM-Driven Analytics Event Handler with EMA Smoothing
            if (event.analytics) {
              const a = event.analytics;

              // EMA Momentum Smoothing (prevents instant snapping)
              const alpha = sensitivity === "Low" ? 0.35 : (sensitivity === "High" ? 0.85 : 0.55);
              const prevV = currentMoodState?.valenceScore ?? 50;
              const prevA = currentMoodState?.arousalScore ?? 50;

              const targetV = a.valenceScore ?? 50;
              const targetA = a.arousalScore ?? 50;

              const smoothedV = Math.round((1 - alpha) * prevV + alpha * targetV);
              const smoothedA = Math.round((1 - alpha) * prevA + alpha * targetA);

              const updatedMoodState = {
                currentEmotion: a.currentEmotion || "Neutral",
                currentEmotionConfidence: a.confidence || 80,
                valenceScore: smoothedV,
                arousalScore: smoothedA,
                language: a.language || "English",
                intent: a.intent || "Statement",
                toxicity: a.toxicity || "Low",
                profanityDetected: !!a.profanityDetected,
                explanation: a.reason || "Context parsed directly by LLM engine.",
                confidences: {
                  [a.currentEmotion || "Neutral"]: a.confidence || 80,
                  Neutral: a.currentEmotion === "Neutral" ? 80 : 20
                }
              };

              updateConversation(activeId, (c) => ({
                ...c,
                moodState: updatedMoodState
              }));
              currentMood = a.currentEmotion || "Neutral";
            }

            // 2. Stream Response Text Event Handler
            if (event.delta) {
              let textChunk = event.delta;
              if (!finalReply) {
                textChunk = textChunk.replace(/^\s*REPLY:\s*/i, "");
              }
              finalReply += textChunk;
              
              updateConversation(activeId, (c) => ({
                messages: c.messages.map((m) =>
                  m.id === streamingMsgId
                    ? { ...m, text: finalReply.replace(/^\s*REPLY:\s*/i, ""), mood: currentMood, streaming: true }
                    : m
                ),
              }));
            } else if (event.done) {
              if (event.reply) finalReply = event.reply.replace(/^\s*REPLY:\s*/i, "");
            }

          } catch {
            // JSON fragment parse catch
          }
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
        // Calculate dynamic baseline & trend from message history
        const recentEmotions = (c.messages || [])
          .filter((m) => m.sender === "user" && m.mood)
          .slice(-5)
          .map((m) => m.mood);

        const latestEmotion = c.moodState?.currentEmotion || "Neutral";
        const trendText = recentEmotions.length > 1
          ? `${latestEmotion} (${recentEmotions[recentEmotions.length - 2]} → ${latestEmotion})`
          : `Mostly ${latestEmotion}`;

        return {
          messages: c.messages.map((m) => (m.id === streamingMsgId ? botMsg : m)),
          moodState: {
            ...c.moodState,
            conversationTrend: trendText,
            baselineMood: recentEmotions[0] || latestEmotion
          }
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
      // Auto-popup AuthModal when guest completes 2 messages
      if (!user && guestSentCount >= 2) {
        setTimeout(() => {
          setIsLimitReached(true);
          setAuthModalOpen(true);
        }, 800);
      }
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
    <div className="h-[100dvh] flex font-sans overflow-hidden bg-[#F3F2F8] dark:bg-[#0c0914] text-[#1F1D2B] dark:text-gray-100 transition-colors duration-300">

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
        user={user}
        onOpenProfileModal={() => setProfileModalOpen(true)}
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
          user={user}
          onOpenAuthModal={() => setAuthModalOpen(true)}
          onOpenProfileModal={() => setProfileModalOpen(true)}
          onLogout={handleLogout}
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

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        isLimitReached={isLimitReached}
      />

      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        authToken={authToken}
        onUpdateUser={handleUpdateUser}
      />

    </div>
  );
}

export default App;