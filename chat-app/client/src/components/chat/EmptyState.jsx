import React from 'react';

export default function EmptyState() {
  return (
    <main className="hidden md:flex flex-1 items-center justify-center bg-[#080d17]">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 flex items-center justify-center border border-white/10">
          <span className="text-3xl">💬</span>
        </div>
        <h2 className="text-white text-xl font-bold mt-5">
          Welcome to Brotherhood
        </h2>
        <p className="text-gray-500 mt-2">
          Select a chat to start messaging
        </p>
      </div>
    </main>
  );
}