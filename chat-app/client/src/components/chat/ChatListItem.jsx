import React from 'react';
import Avatar from '../common/Avatar';
import { getChatName, getChatAvatar } from '../../utils/getChatInfo';
import { formatChatTime } from '../../utils/formatTime';

export default function ChatListItem({ chat, currentUser, selected, onSelect }) {
  const name = getChatName(chat, currentUser?._id);
  const avatar = getChatAvatar(chat, currentUser?._id);

  return (
    <button
      onClick={() => onSelect(chat)}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition border-b border-white/5 ${
        selected ? 'bg-cyan-400/10' : 'hover:bg-white/5'
      }`}
    >
      <Avatar src={avatar} name={name} />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2">
          <h3 className="text-white font-semibold truncate">{name}</h3>
          {chat.lastMessage?.createdAt && (
            <span className="text-[10px] text-gray-500 shrink-0">
              {formatChatTime(chat.lastMessage.createdAt)}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500 truncate mt-0.5">
          {chat.lastMessage?.content || 'Start a conversation'}
        </p>
      </div>
      {chat.unreadCount > 0 && (
        <span className="min-w-5 h-5 px-1 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold flex items-center justify-center">
          {chat.unreadCount}
        </span>
      )}
    </button>
  );
}