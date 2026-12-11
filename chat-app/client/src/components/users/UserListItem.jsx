import React from 'react';
import Avatar from '../common/Avatar';

export default function UserListItem({ user, onSelect }) {
  return (
   <button
  onClick={() => onSelect(user)}
  className="w-full flex items-center gap-3 px-4 py-3 text-left
             hover:bg-white/[0.04] active:bg-white/[0.06]
             transition border-b border-white/[0.04]"
>
  <Avatar src={user.avatar} name={user.fullName || user.username} online={user.isOnline} />

  <div className="min-w-0 flex-1">
    <p className="text-[color:var(--text-primary)] font-medium truncate">
      {user.fullName || user.username}
    </p>
    <p className="text-xs text-[color:var(--text-muted)] truncate">
      @{user.username}
    </p>
  </div>

  {user.isOnline && (
    <span className="text-[10px] text-emerald-400 flex items-center gap-1">
      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
      online
    </span>
  )}
</button>
  );
}