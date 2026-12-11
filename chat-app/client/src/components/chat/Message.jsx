import React from 'react';
import { formatTime } from '../../utils/formatTime';

export default function Message({ message, currentUserId, onDelete }) {
  const senderId = message.sender?._id || message.sender;
  const isMine = String(senderId) === String(currentUserId);
  const isDeleted = message.isDeleted;

  return (
    <div className={`flex mb-4 ${isMine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[75%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>

        {!isMine && (
          <span className="text-xs text-cyan-400 mb-1 ml-2">
            {message.sender?.username || message.sender?.fullName || 'User'}
          </span>
        )}

        <div
          className={`px-4 py-3 rounded-2xl text-sm ${
            isMine
              ? 'bg-gradient-to-r from-cyan-500 to-violet-500 text-white rounded-br-md'
              : 'bg-[#172033] text-gray-200 rounded-bl-md border border-white/5'
          }`}
        >
          {isDeleted ? (
            <span className="italic opacity-60">Message deleted</span>
          ) : (
            <>
              {message.content && (
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              )}

              {message.fileUrl && (
                <a
                  href={`http://localhost:8050${message.fileUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block mt-2 text-cyan-200 underline"
                >
                  {message.fileName || 'Attachment'}
                </a>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-2 mt-1 px-2">
          <span className="text-[10px] text-gray-500">
            {formatTime(message.createdAt)}
          </span>

          {isMine && !isDeleted && (
            <button
              onClick={() => onDelete?.(message._id)}
              className="text-[10px] text-gray-500 hover:text-red-400 transition"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}