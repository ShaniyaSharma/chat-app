import React from 'react';
import Avatar from '../common/Avatar';
import { getChatName, getChatAvatar } from '../../utils/getChatInfo';

export default function ChatHeader({ chat, currentUser }) {
  const name = getChatName(chat, currentUser?._id);
  const avatar = getChatAvatar(chat, currentUser?._id);

  return (
    <header className="h-19 px-5 border-b border-white/10 flex items-center gap-3
                   bg-[color:var(--bg-panel)]/80 backdrop-blur-sm">
  <Avatar src={avatar} name={name} />

  <div className="min-w-0 flex-1">
    <h2 className="text-white font-semibold truncate">{name}</h2>
    <p className="text-xs text-emerald-400 flex items-center gap-1.5">
      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
      {chat.isGroupChat ? `${chat.participants?.length || 0} members` : 'Online'}
    </p>
  </div>
</header>
  );
}