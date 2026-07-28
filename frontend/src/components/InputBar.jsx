import React from "react";
import { Paperclip, Smile, Mic, Send } from "lucide-react";

export default function InputBar({
  input,
  setInput,
  loading,
  sendMessage
}) {
  return (
    <div className="relative z-10 flex-shrink-0 px-4 sm:px-8 py-4 bg-[#F7F8FC] dark:bg-[#0d0a1a] border-t border-[#E7E7EF] dark:border-white/5">
      <div className="max-w-3xl mx-auto flex items-center gap-3 bg-white dark:bg-[#130f24] border border-[#E7E7EF] dark:border-white/10 rounded-[20px] px-5 py-3 shadow-md shadow-black/5 dark:shadow-black/30">
        <textarea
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
          placeholder="Tell me what's on your mind..."
        />

        {/* Action icons */}
        <div className="flex items-center gap-2.5 text-[#71717A] dark:text-gray-400">
          <button className="hover:text-[#18181B] dark:hover:text-gray-200 transition-colors p-1" title="Attach file">
            <Paperclip className="w-4 h-4" />
          </button>
          <button className="hover:text-[#18181B] dark:hover:text-gray-200 transition-colors p-1" title="Emoji">
            <Smile className="w-4 h-4" />
          </button>
          <button className="hover:text-[#18181B] dark:hover:text-gray-200 transition-colors p-1" title="Voice input">
            <Mic className="w-4 h-4" />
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
  );
}
