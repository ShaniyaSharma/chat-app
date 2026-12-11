import React from 'react';

export default function Loader() {
  return (
    <div className="h-screen flex items-center justify-center bg-[#080d17]">
      <div className="w-12 h-12 rounded-full border-2 border-white/10 border-t-cyan-400 animate-spin" />
    </div>
  );
}