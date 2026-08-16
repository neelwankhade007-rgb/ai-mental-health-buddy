import React from "react";
import { Menu, Sparkles, Activity, Sun, Moon, LogIn, LogOut, User as UserIcon } from "lucide-react";

export default function Header({
  sidebarOpen,
  setSidebarOpen,
  moodDetectionEnabled,
  setMoodDetectionEnabled,
  setVibeAnalysisOpen,
  isDarkMode,
  setIsDarkMode,
  user,
  onOpenAuthModal,
  onOpenProfileModal,
  onLogout,
}) {
  return (
    <header className="relative z-10 flex-shrink-0 flex justify-between items-center px-4 sm:px-6 py-3.5
      bg-white/80 backdrop-blur-md dark:bg-[#0D0A1A] border-b border-[#E3E1EC] dark:border-white/5">

      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          className="lg:hidden p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-[#52525B] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand Header: Hidden on desktop if Sidebar is expanded to eliminate redundancy */}
        <div className={sidebarOpen ? "lg:hidden" : "block"}>
          <h1 className="text-base sm:text-lg font-bold text-[#18181B] dark:text-white tracking-tight font-sans">
            Vibe Catcher
          </h1>
          <p className="text-[11px] text-[#71717A] dark:text-gray-400 flex items-center gap-1">
            your mental health buddy <span className="text-pink-500">💜</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mood Mode Toggle Pill */}
        <button
          onClick={() => setMoodDetectionEnabled((prev) => !prev)}
          className={`p-2 sm:px-3.5 sm:py-1.5 rounded-full transition-all duration-200 flex items-center gap-2 text-xs font-semibold ${
            moodDetectionEnabled
              ? "bg-violet-50 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-500/40 shadow-2xs"
              : "bg-gray-100 dark:bg-white/5 text-[#52525B] dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/5"
          }`}
          title="Toggle Mood Detection Mode"
        >
          <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
          <span className="hidden sm:inline">Mood Mode</span>
        </button>

        {/* Vibe Analysis Button Pill */}
        <button
          onClick={() => setVibeAnalysisOpen((prev) => !prev)}
          className="p-2 sm:px-4 sm:py-1.5 rounded-full bg-violet-100 dark:bg-gradient-to-r dark:from-pink-500 dark:to-rose-500 text-violet-700 dark:text-white hover:bg-violet-200 dark:hover:from-pink-600 dark:hover:to-rose-600 shadow-2xs transition-all duration-200 flex items-center gap-2 text-xs font-bold border border-violet-200 dark:border-pink-400/20"
          title="Toggle Vibe Analysis Panel"
        >
          <Activity className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Vibe Analysis</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={() => setIsDarkMode((d) => !d)}
          className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-[#52525B] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white transition-colors"
          aria-label="Toggle dark mode"
          title="Toggle Theme"
        >
          {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
        </button>

        {/* User Auth Control */}
        {user ? (
          <div className="flex items-center gap-1.5 pl-1.5 border-l border-gray-200 dark:border-white/10">
            <button
              onClick={() => onOpenProfileModal && onOpenProfileModal()}
              className="flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100/70 hover:bg-violet-200/80 dark:bg-violet-950/60 dark:hover:bg-violet-900/80 border border-violet-200 dark:border-violet-500/30 text-xs font-semibold text-violet-800 dark:text-violet-200 transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-2xs"
              title="View & Edit Profile"
            >
              <UserIcon className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              <span className="max-w-[100px] truncate">{user.name || user.email}</span>
            </button>
            <button
              onClick={onLogout}
              className="p-1.5 rounded-full hover:bg-red-50 dark:hover:bg-red-950/50 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenAuthModal}
            className="px-3.5 py-1.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}

