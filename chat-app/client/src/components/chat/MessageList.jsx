import React, { useEffect, useRef } from 'react';
import Message from './Message';
import TypingIndicator from './TypingIndicator';
import { getSocket } from '../../services/socket';

export default function MessageList({
  messages,
  setMessages,
  currentUser,
  chatId,
}) {
  const bottomRef = useRef(null);
  const [typingUser, setTypingUser] = React.useState(null);

  // Auto scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !chatId) return;

    socket.emit('join_chat', chatId);

    const onNewMessage = (payload) => {
      if (String(payload.chatId) !== String(chatId)) return;
      setMessages((prev) => {
        const exists = prev.some(
          (m) => String(m._id) === String(payload.message._id)
        );
        return exists ? prev : [...prev, payload.message];
      });
    };

    const onDeleted = (data) => {
      if (String(data.chatId) !== String(chatId)) return;
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(data.messageId)
            ? { ...m, isDeleted: true }
            : m
        )
      );
    };

    const onTyping = (data) => {
      if (String(data.chatId) !== String(chatId)) return;
      if (String(data.userId) === String(currentUser?._id)) return;
      setTypingUser(data.isTyping ? data.username : null);
    };

    socket.on('new_message', onNewMessage);
    socket.on('message_deleted', onDeleted);
    socket.on('user_typing', onTyping);

    return () => {
      socket.emit('leave_chat', chatId);
      socket.off('new_message', onNewMessage);
      socket.off('message_deleted', onDeleted);
      socket.off('user_typing', onTyping);
    };
  }, [chatId, setMessages, currentUser?._id]);

  const deleteMessage = (messageId) => {
    const socket = getSocket();
    socket?.emit('delete_message', { chatId, messageId });
  };

  return (
    <div className="flex-1 overflow-y-auto p-5">
      {messages.length === 0 ? (
        <div className="h-full flex items-center justify-center">
          <p className="text-gray-500 text-sm">No messages yet. Say hello 👋</p>
        </div>
      ) : (
        messages.map((message) => (
          <Message
            key={message._id}
            message={message}
            currentUserId={currentUser?._id}
            onDelete={deleteMessage}
          />
        ))
      )}

      {typingUser && <TypingIndicator username={typingUser} />}

      <div ref={bottomRef} />
    </div>
  );
}