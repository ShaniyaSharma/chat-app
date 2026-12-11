import React from 'react';

export default function TypingIndicator({ username }) {
  return (
    <div className="flex items-center gap-2 mb-3 ml-2">
      <div className="flex gap-1">
        <span
          className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
          style={{ animationDelay: '0ms' }}
        />
        <span
          className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
          style={{ animationDelay: '150ms' }}
        />
        <span
          className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
          style={{ animationDelay: '300ms' }}
        />
      </div>
      <span className="text-xs text-gray-500">{username} is typing...</span>
    </div>
  );
}