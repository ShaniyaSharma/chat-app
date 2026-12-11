import React, { useRef, useState } from "react";
import { getSocket } from "../../services/socket";

export default function MessageInput({ chatId }) {
  const [text, setText] = useState("");
  const typingTimeout = useRef(null);

  const sendMessage = () => {
    const content = text.trim();
    if (!content || !chatId) return;

    const socket = getSocket();
    socket?.emit("send_message", {
      chatId,
      content,
      messageType: "text",
    });

    setText("");

    socket?.emit("typing", { chatId, isTyping: false });
    clearTimeout(typingTimeout.current);
  };

  const handleChange = (e) => {
    setText(e.target.value);

    const socket = getSocket();
    if (!socket || !chatId) return;

    socket.emit("typing", { chatId, isTyping: true });

    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("typing", { chatId, isTyping: false });
    }, 1500);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="p-4 border-t border-white/10 bg-(--bg-panel)">
      <div
        className="flex items-end gap-2 bg-(--bg-input) border border-white/10
                  rounded-2xl p-2 pl-4 focus-within:border-cyan-400/60 focus-within:ring-4
                  focus-within:ring-cyan-400/10 transition"
      >
        <textarea
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Write a message..."
          className="flex-1 resize-none bg-transparent text-(--text-primary)
                 placeholder:text-(--text-dim) outline-none px-1 py-2
                 max-h-28 min-h-9.5 scrollbar-thin"
        />

        <button
          onClick={sendMessage}
          disabled={!text.trim()}
          className="w-11 h-11 rounded-xl bg-linear-to-br from-cyan-400 to-violet-500
                 text-white flex items-center justify-center
                 disabled:opacity-30 disabled:cursor-not-allowed
                 hover:shadow-lg hover:shadow-cyan-500/30 transition shrink-0"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>

      <p className="text-[10px] text-(--text-dim) mt-2 ml-3">
        Enter to send • Shift + Enter for new line
      </p>
    </div>
  );
}
