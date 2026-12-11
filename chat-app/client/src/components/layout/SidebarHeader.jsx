import React from 'react';
import Avatar from '../common/Avatar';

export default function SidebarHeader({ user, onLogout }) {
  return(
    <div className="p-5 border-b border-white/10">
  <div className="flex items-center justify-between">
    <div>
      <h1 className="text-xl font-bold text-gradient">Brotherhood</h1>
      <p className="text-xs text-(--text-dim) mt-1">Messages</p>
    </div>
    <button
      onClick={onLogout}
      className="text-xs text-(--text-muted) hover:text-red-400 transition"
    >
      Logout
    </button>
  </div>
  

  <div className="flex items-center gap-3 mt-5 p-3 rounded-xl bg-white/3 border border-white/5">
    <Avatar src={user?.avatar} name={user?.fullName || user?.username} online />
    <div className="min-w-0">
      <p className="text-white font-semibold truncate text-sm">
        {user?.fullName || user?.username}
      </p>
      <p className="text-xs text-emerald-400 flex items-center gap-1">
        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
        Online
      </p>
    </div>
  </div>
</div>
)}
