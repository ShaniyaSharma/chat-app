import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import Message from '../models/Message.model.js';
import Chat from '../models/Chat.model.js';

// Store online users
const onlineUsers = new Map();

export const setupSocketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password -refreshToken');
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      socket.userId = user._id.toString();
      next();
    } catch (error) {
      console.error('Socket auth error:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    console.log(`User ${socket.user.username} connected`);

    // Join user room
    socket.join(`user:${userId}`);
    
    // Update online status
    onlineUsers.set(userId, {
      socketId: socket.id,
      user: socket.user,
    });
    
    // Update user online status in database
    User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() }).catch(console.error);

    // Broadcast online status to friends
    io.emit('user_online', {
      userId,
      username: socket.user.username,
      fullName: socket.user.fullName,
      avatar: socket.user.avatar,
    });

    // Join chat rooms
    socket.on('join_chat', async (chatId) => {
      try {
        const chat = await Chat.findOne({
          _id: chatId,
          participants: userId,
          isDeleted: false,
        });

        if (chat) {
          socket.join(`chat:${chatId}`);
          console.log(`User ${userId} joined chat ${chatId}`);
        }
      } catch (error) {
        console.error('Join chat error:', error);
      }
    });

    // Leave chat room
    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat:${chatId}`);
      console.log(`User ${userId} left chat ${chatId}`);
    });

    // Typing indicator
    socket.on('typing', ({ chatId, isTyping }) => {
      socket.to(`chat:${chatId}`).emit('user_typing', {
        userId,
        username: socket.user.username,
        chatId,
        isTyping,
      });
    });

    // Message sent
    socket.on('send_message', async ({ chatId, content, replyTo, messageType, fileUrl, fileName, fileSize }) => {
      try {
        const chat = await Chat.findOne({
          _id: chatId,
          participants: userId,
          isDeleted: false,
        });

        if (!chat) {
          socket.emit('error', { message: 'Chat not found' });
          return;
        }

        const messageData = {
          chat: chatId,
          sender: userId,
          content,
          messageType: messageType || 'text',
          replyTo: replyTo || null,
        };

        if (fileUrl) {
          messageData.fileUrl = fileUrl;
          messageData.fileName = fileName || '';
          messageData.fileSize = fileSize || 0;
        }

        const message = await Message.create(messageData);
        
        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'username email fullName avatar')
          .populate('replyTo');

        // Update chat last message
        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
          updatedAt: new Date(),
        });

        // Emit to all participants in the chat room
        io.to(`chat:${chatId}`).emit('new_message', {
          chatId,
          message: populatedMessage,
        });

        // Send notification to offline users
        chat.participants.forEach(async (participantId) => {
          const participantIdStr = participantId.toString();
          if (participantIdStr !== userId) {
            // If user is online, emit notification
            const isOnline = onlineUsers.has(participantIdStr);
            if (isOnline) {
              io.to(`user:${participantIdStr}`).emit('new_message_notification', {
                chatId,
                message: populatedMessage,
                from: socket.user,
              });
            }
            // TODO: Save for push notifications
          }
        });

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Mark messages as read
    socket.on('mark_read', async ({ chatId, messageIds }) => {
      try {
        await Message.updateMany(
          {
            _id: { $in: messageIds },
            chat: chatId,
            'readBy.user': { $ne: userId },
            sender: { $ne: userId },
          },
          {
            $push: {
              readBy: {
                user: userId,
                readAt: new Date(),
              },
            },
          }
        );

        // Notify chat participants
        io.to(`chat:${chatId}`).emit('messages_read', {
          chatId,
          userId,
          messageIds,
        });
      } catch (error) {
        console.error('Mark read error:', error);
      }
    });

    // Delete message
    socket.on('delete_message', async ({ chatId, messageId }) => {
      try {
        const message = await Message.findOne({
          _id: messageId,
          sender: userId,
          isDeleted: false,
        });

        if (message) {
          message.isDeleted = true;
          await message.save();

          io.to(`chat:${chatId}`).emit('message_deleted', {
            chatId,
            messageId,
          });
        }
      } catch (error) {
        console.error('Delete message error:', error);
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`User ${socket.user.username} disconnected`);
      
      onlineUsers.delete(userId);
      
      // Update user offline status
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen: new Date(),
      });

      io.emit('user_offline', {
        userId,
        username: socket.user.username,
        fullName: socket.user.fullName,
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  // Return online users list
  io.getOnlineUsers = () => {
    return Array.from(onlineUsers.values()).map(item => ({
      userId: item.user._id,
      username: item.user.username,
      fullName: item.user.fullName,
      avatar: item.user.avatar,
    }));
  };
};