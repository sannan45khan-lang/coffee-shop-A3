"use client";

// Client Component: the floating "Barista Bot" chat (bonus AI feature).
// useChat (Vercel AI SDK) sends the conversation to POST /api/chat and
// streams the answer back word by word.

import { useState } from "react";
import { useChat } from "@ai-sdk/react";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat();
  const busy = status === "submitted" || status === "streaming";

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text });
    setInput("");
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-20 rounded-full bg-amber-800 px-5 py-3 font-semibold text-white shadow-lg hover:bg-amber-900"
      >
        🤖 Ask the Barista Bot
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-20 flex h-[28rem] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-amber-200">
      <div className="flex items-center justify-between bg-amber-900 px-4 py-3 text-white">
        <span className="font-semibold">🤖 Barista Bot</span>
        <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-xl leading-none hover:text-amber-300">
          ×
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm">
        {messages.length === 0 && (
          <p className="text-stone-500">
            Hi! Ask me anything about our menu, e.g. &quot;What&apos;s a strong iced coffee?&quot; or &quot;Something with no caffeine?&quot;
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 ${
              message.role === "user" ? "self-end bg-amber-800 text-white" : "self-start bg-amber-50 text-stone-800"
            }`}
          >
            {message.parts.map((part, i) => (part.type === "text" ? <span key={i}>{part.text}</span> : null))}
          </div>
        ))}
        {status === "submitted" && <p className="self-start text-stone-400">Brewing an answer...</p>}
        {error && <p className="text-red-600">Sorry, the assistant is not available right now.</p>}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-amber-100 p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a drink..."
          maxLength={500}
          className="flex-1 rounded-lg border border-amber-200 px-3 py-2 outline-none focus:border-amber-600"
        />
        <button type="submit" disabled={busy} className="rounded-lg bg-amber-800 px-4 py-2 font-semibold text-white disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}
