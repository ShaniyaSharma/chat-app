import React from 'react';
import ChatHeader from '../chat/ChatHeader';
import MessageList from '../chat/MessageList';
import MessageInput from '../chat/MessageInput';
import EmptyState from '../chat/EmptyState';

export default function ChatWindow({
  chat,
  currentUser,
  messages,
  setMessages,
}) {
  if (!chat) return <EmptyState />;

  return (
    <main className="flex-1 flex flex-col bg-[#080d17] min-w-0">
      <ChatHeader chat={chat} currentUser={currentUser} />
      <MessageList
        messages={messages}
        setMessages={setMessages}
        currentUser={currentUser}
        chatId={chat._id}
      />
      <MessageInput chatId={chat._id} />
    </main>
  );
}