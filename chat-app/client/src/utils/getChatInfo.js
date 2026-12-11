export const getOtherUser = (chat, currentUserId) => {
  if (!chat?.participants) return null;
  return chat.participants.find(
    (u) => String(u._id) !== String(currentUserId)
  );
};

export const getChatName = (chat, currentUserId) => {
  if (!chat) return 'Chat';
  if (chat.isGroupChat) return chat.name || 'Group Chat';
  const other = getOtherUser(chat, currentUserId);
  return other?.fullName || other?.username || 'Unknown User';
};

export const getChatAvatar = (chat, currentUserId) => {
  if (!chat || chat.isGroupChat) return null;
  return getOtherUser(chat, currentUserId)?.avatar;
};

export const getInitials = (name) => {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
};