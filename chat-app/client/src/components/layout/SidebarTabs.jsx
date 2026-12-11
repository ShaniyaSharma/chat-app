import React from 'react';

export default function SidebarTabs({ tab, onChange }) {
  const tabs = [
    { id: 'chats', label: 'Chats' },
    { id: 'users', label: 'Users' },
  ];

  return (
    <div className="flex border-b border-white/10">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 py-3 text-sm font-medium transition ${
            tab === t.id
              ? 'text-cyan-400 border-b-2 border-cyan-400'
              : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}