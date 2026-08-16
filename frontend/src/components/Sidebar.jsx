import React from "react";
import { Plus, MessageSquare, Trash2, Sparkles, ChevronsLeft, History, Settings, HelpCircle, ChevronRight } from "lucide-react";

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  conversations,
  activeId,
  setActiveId,
  startNewChat,
  deleteConversation,
  setInput,
  moodDetectionEnabled,
  setMoodDetectionEnabled,
  setSettingsOpen,
  user,
  onOpenProfileModal,
}) {
  const formatDateGroup = (ts) => {
    const d = new Date(ts);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const diffDays = Math.floor((today - d) / (1000 * 60 * 60 * 24));

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    if (diffDays <= 7) return "Previous 7 Days";
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const grouped = conversations.reduce((acc, conv) => {
    const label = formatDateGroup(conv.createdAt);
    (acc[label] ??= []).push(conv);
    return acc;
  }, {});

  return (
    <>
      {/* Mobile / Tablet backdrop overlay (< 1024px) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-md z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar Container ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:relative lg:z-auto w-[260px] flex-shrink-0 flex flex-col
          bg-[#FCFCFD] dark:bg-[#0A0712] border-r border-[#E7E7EF] dark:border-white/5
          text-[#18181B] dark:text-gray-200 font-sans shadow-xl lg:shadow-none transition-all duration-300 ${
            sidebarOpen ? "translate-x-0 lg:w-[260px]" : "-translate-x-full lg:w-0 lg:translate-x-0"
          } overflow-hidden`}
      >

        {/* Brand Header */}
        <div className="p-4 flex items-center justify-between border-b border-[#E7E7EF] dark:border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center shadow-md shadow-violet-500/20">
              <Sparkles className="w-4 h-4 text-white fill-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#18181B] dark:text-white tracking-tight">Vibe Catcher</h1>
              <p className="text-[10px] text-[#71717A] dark:text-gray-400">your mental health buddy 💜</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-3.5">
          <button
            onClick={startNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl
              bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500
              text-white text-sm font-semibold shadow-md shadow-violet-600/20
              transition-all duration-200 group"
          >
            <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
            New Chat
          </button>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {Object.entries(grouped).map(([label, convs]) => (
            <div key={label}>
              <p className="px-2 py-1 text-[11px] font-semibold text-[#71717A] dark:text-gray-400">
                {label}
              </p>
              <div className="space-y-1 mt-1">
                {convs.map((conv) => {
                  const lastMsg = conv.messages?.[conv.messages.length - 1];
                  const timeStr = lastMsg?.time || "1:48 PM";
                  const isDiffDay = label !== "Today";
                  return (
                    <button
                      key={conv.id}
                      onClick={() => {
                        setActiveId(conv.id);
                        setInput("");
                        if (window.innerWidth < 768) {
                          setSidebarOpen(false);
                        }
                      }}
                      className={`w-full group flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-[13px] transition-all duration-150 ${
                        conv.id === activeId
                          ? "bg-[#F0EEFF] dark:bg-violet-900/40 text-violet-900 dark:text-white font-medium border border-violet-200 dark:border-violet-500/30 shadow-xs"
                          : "text-[#52525B] dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#18181B] dark:hover:text-gray-200"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MessageSquare className="w-4 h-4 flex-shrink-0 opacity-60 text-violet-600 dark:text-violet-400" />
                        <span className="truncate">{conv.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-[10px] text-[#71717A] dark:text-gray-500">
                          {isDiffDay ? label.toLowerCase() : timeStr}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => deleteConversation(conv.id, e)}
                          onKeyDown={(e) => e.key === "Enter" && deleteConversation(conv.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/10 text-gray-400 hover:text-rose-500 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Footer Controls & Links */}
        <div className="p-3 border-t border-[#E7E7EF] dark:border-white/5 space-y-2.5 bg-[#FCFCFD] dark:bg-[#0A0712]">
          {/* Mood Detection Toggle */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-[#E7E7EF] dark:border-white/5 text-xs font-medium text-[#18181B] dark:text-gray-300 shadow-2xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span>Mood Detection</span>
            </div>
            <button
              onClick={() => setMoodDetectionEnabled(prev => !prev)}
              className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                moodDetectionEnabled ? "bg-violet-600 justify-end" : "bg-gray-300 dark:bg-gray-700 justify-start"
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-md transform transition-transform" />
            </button>
          </div>

          {/* Links */}
          <div className="space-y-0.5">
            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#52525B] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
              <History className="w-4 h-4 text-[#71717A] dark:text-gray-400" />
              <span>History</span>
            </button>
            <button
              onClick={() => setSettingsOpen && setSettingsOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#52525B] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <Settings className="w-4 h-4 text-[#71717A] dark:text-gray-400" />
              <span>Settings</span>
            </button>
            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#52525B] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
              <HelpCircle className="w-4 h-4 text-[#71717A] dark:text-gray-400" />
              <span>Help & Support</span>
            </button>
          </div>

          {/* User Profile Card */}
          {(() => {
            const userName = user?.name || "Vibe Seeker";
            const parts = userName.trim().split(/\s+/);
            const initials = parts.length >= 2
              ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
              : userName.slice(0, 2).toUpperCase();

            return (
              <div
                onClick={() => onOpenProfileModal && onOpenProfileModal()}
                className="pt-2 border-t border-[#E7E7EF] dark:border-white/5 flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white text-xs shadow-sm flex-shrink-0">
                    {initials}
                  </div>
                  <div className="leading-tight min-w-0">
                    <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">{userName}</p>
                    <p className="text-[10px] text-[#71717A] dark:text-gray-400 group-hover:text-violet-600 dark:group-hover:text-pink-400 transition-colors">View Profile</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="p-1 text-[#71717A] dark:text-gray-400 group-hover:text-[#18181B] dark:group-hover:text-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            );
          })()}
        </div>
      </aside>
    </>
  );
}
