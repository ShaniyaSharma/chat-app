import React from 'react';

export default function Avatar({ src, name, size = 'md', online = false }) {
  const sizes = {
    sm: 'w-9 h-9 text-sm',
    md: 'w-12 h-12 text-base',
    lg: 'w-14 h-14 text-lg',
  };

  return (
    <div className="relative shrink-0">
      <div
        className={`${sizes[size]} rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center overflow-hidden`}
      >
        {src ? (
          <img
            src={src.startsWith('http') ? src : `http://localhost:8050${src}`}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="font-bold text-white">
            {name?.charAt(0)?.toUpperCase() || '?'}
          </span>
        )}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#0d1421] rounded-full" />
      )}
    </div>
  );
}