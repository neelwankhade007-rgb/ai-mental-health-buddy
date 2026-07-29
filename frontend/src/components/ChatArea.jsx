import React from "react";
import ReactMarkdown from "react-markdown";
import { User, Sparkles, HeartPulse, CheckCheck } from "lucide-react";

export default function ChatArea({
  messages,
  loading,
  affirmation,
  quickPrompts,
  sendQuickPrompt,
  chatEndRef,
  fontSize = "medium"
}) {
  const fontSizeClass = fontSize === "small" ? "text-xs" : fontSize === "large" ? "text-base" : "text-sm";

  return (
    <main className="relative z-10 flex-1 min-w-0 overflow-y-auto py-6 px-3 sm:px-8 space-y-6 max-w-3xl w-full mx-auto scroll-smooth font-sans transition-all duration-300">

      {/* Quick Prompts / Welcome on fresh chat */}
      {messages.length <= 1 && (
        <div className="space-y-4 py-4">
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full
              bg-white dark:bg-white/5 border border-purple-200 dark:border-pink-500/20
              text-purple-700 dark:text-pink-300 text-xs font-medium shadow-2xs">
              <HeartPulse className="w-4 h-4 text-pink-500 animate-pulse" />
              <span>{affirmation}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendQuickPrompt(prompt)}
                disabled={loading}
                className="px-4 py-2 rounded-full text-xs font-medium
                  bg-white dark:bg-white/5 hover:bg-purple-50 dark:hover:bg-white/10
                  border border-purple-100 dark:border-white/10
                  text-purple-700 dark:text-violet-300 transition-all hover:scale-105 active:scale-95 shadow-2xs disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      {messages.map((msg, index) => (
        <div
          key={msg.id ?? index}
          className={`flex flex-col gap-1.5 ${msg.sender === "user" ? "items-end" : "items-start"}`}
        >
          <div className={`flex items-start gap-3 max-w-[85%] ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}>
            {/* Avatar */}
            <div
              className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border ${
                msg.sender === "user"
                  ? "bg-purple-100 dark:bg-violet-950/80 border-purple-200 dark:border-white/10 text-purple-700 dark:text-violet-300"
                  : "bg-purple-600 dark:bg-pink-500/20 border-purple-500 dark:border-white/10 text-white dark:text-pink-400"
              }`}
            >
              {msg.sender === "user" ? (
                <User className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4 fill-white dark:fill-pink-400/40" />
              )}
            </div>

            {/* Bubble */}
            <div
              className={`px-5 py-3.5 ${fontSizeClass} leading-relaxed break-words rounded-2xl min-w-[100px] sm:min-w-[120px] max-w-[88%] sm:max-w-[80%] ${
                msg.sender === "user"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-violet-600 dark:to-indigo-600 text-white rounded-tr-xs shadow-sm font-medium ml-auto"
                  : "bg-white dark:bg-[#181528] text-[#18181B] dark:text-gray-100 border border-[#E7E7EF] dark:border-white/5 rounded-tl-xs shadow-xs"
              }`}
            >

              {msg.sender === "bot" && (msg.streaming || msg.loading) && !msg.text ? (
                <div className="flex gap-1.5 items-center py-1">
                  <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: "140ms" }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "280ms" }} />
                </div>
              ) : (
                <>
                  <ReactMarkdown
                    components={{
                      code({ inline, className, children, ...props }) {
                        return inline ? (
                          <code className="bg-black/10 dark:bg-black/30 px-1.5 py-0.5 rounded text-xs font-mono text-purple-700 dark:text-pink-300" {...props}>
                            {children}
                          </code>
                        ) : (
                          <pre className="bg-gray-900 dark:bg-black/50 text-gray-200 rounded-xl p-3.5 overflow-x-auto my-2 text-xs font-mono border border-white/5">
                            <code {...props}>{children}</code>
                          </pre>
                        );
                      },
                      p({ children }) {
                        return <p className="mb-1.5 last:mb-0 leading-relaxed">{children}</p>;
                      },

                      ul({ children }) {
                        return <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>;
                      },
                      ol({ children }) {
                        return <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>;
                      },
                      strong({ children }) {
                        return <strong className="font-semibold">{children}</strong>;
                      },
                    }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                  {msg.streaming && msg.text && (
                    <span className="inline-block w-0.5 h-4 bg-purple-400 ml-0.5 animate-pulse align-middle" />
                  )}
                </>
              )}
            </div>
          </div>

          {/* Timestamp with checkmarks */}
          {!msg.loading && !msg.streaming && (
            <div className={`flex items-center gap-1 text-[10px] text-[#71717A] dark:text-gray-500 font-medium ${msg.sender === "user" ? "mr-11" : "ml-11"}`}>
              <span>{msg.time}</span>
              {msg.sender === "user" && <CheckCheck className="w-3 h-3 text-purple-600 dark:text-violet-400 inline" />}
            </div>
          )}
        </div>
      ))}

      <div ref={chatEndRef} className="h-2" />
    </main>
  );
}
