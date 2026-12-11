import React from 'react';
import ChatListItem from './ChatListItem';

export default function ChatList({ chats, selectedChat, onSelect, currentUser }) {
  if (chats.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <p className="text-gray-500 text-sm text-center">
          No conversations yet.<br />Switch to Users tab to start one.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {chats.map((chat) => (
        <ChatListItem
          key={chat._id}
          chat={chat}
          currentUser={currentUser}
          selected={selectedChat?._id === chat._id}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}