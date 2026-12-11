import Message from '../models/Message.model.js';
import Chat from '../models/Chat.model.js';
import User from '../models/User.model.js';
// import { io } from '../server.js';

// Get messages for a chat
export const getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Check if user is in chat
    const chat = await Chat.findOne({
      _id: chatId,
      participants: req.user._id,
      isDeleted: false,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found',
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({
      chat: chatId,
      isDeleted: false,
    })
    .populate('sender', 'username email fullName avatar')
    .populate('replyTo')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Message.countDocuments({
      chat: chatId,
      isDeleted: false,
    });

    // Mark messages as read
    await Message.updateMany(
      {
        chat: chatId,
        'readBy.user': { $ne: req.user._id },
        sender: { $ne: req.user._id },
      },
      {
        $push: {
          readBy: {
            user: req.user._id,
            readAt: new Date(),
          },
        },
      }
    );

    // Update last message read status in chat
    await Chat.findByIdAndUpdate(chatId, {
      lastMessage: messages[0]?._id,
    });

    res.status(200).json({
      success: true,
      count: messages.length,
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      data: messages.reverse(), // Reverse to get chronological order
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get messages',
    });
  }
};

// Send message
export const sendMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { content, replyTo, messageType, fileUrl, fileName, fileSize } = req.body;

    // Check if user is in chat
    const chat = await Chat.findOne({
      _id: chatId,
      participants: req.user._id,
      isDeleted: false,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found',
      });
    }

    const messageData = {
      chat: chatId,
      sender: req.user._id,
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

    // Emit message via socket
    const io = req.app.get('io');
    chat.participants.forEach(participantId => {
      io.to(`user:${participantId.toString()}`).emit('new_message', {
        chatId,
        message: populatedMessage,
      });
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: populatedMessage,
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
    });
  }
};

// Delete message
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findOne({
      _id: messageId,
      sender: req.user._id,
      isDeleted: false,
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or you are not the sender',
      });
    }

    message.isDeleted = true;
    await message.save();

    // Emit delete event
    const io = req.app.get('io');
    const chat = await Chat.findById(message.chat);
    chat.participants.forEach(participantId => {
      io.to(`user:${participantId.toString()}`).emit('message_deleted', {
        chatId: message.chat.toString(),
        messageId: message._id.toString(),
      });
    });

    res.status(200).json({
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
    });
  }
};

// React to message
export const reactToMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    if (!emoji) {
      return res.status(400).json({
        success: false,
        message: 'Emoji is required',
      });
    }

    const message = await Message.findOne({
      _id: messageId,
      isDeleted: false,
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    // Remove existing reaction from user if any
    message.reactions = message.reactions.filter(
      reaction => reaction.user.toString() !== req.user._id.toString()
    );

    // Add new reaction
    message.reactions.push({
      user: req.user._id,
      emoji,
    });

    await message.save();

    const updatedMessage = await Message.findById(messageId)
      .populate('sender', 'username email fullName avatar')
      .populate('replyTo')
      .populate('reactions.user', 'username email fullName avatar');

    // Emit reaction event
    const io = req.app.get('io');
    const chat = await Chat.findById(message.chat);
    chat.participants.forEach(participantId => {
      io.to(`user:${participantId.toString()}`).emit('message_reacted', {
        chatId: message.chat.toString(),
        message: updatedMessage,
      });
    });

    res.status(200).json({
      success: true,
      message: 'Reaction added successfully',
      data: updatedMessage,
    });
  } catch (error) {
    console.error('React to message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add reaction',
    });
  }
};

// Remove reaction
export const removeReaction = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findOne({
      _id: messageId,
      isDeleted: false,
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    message.reactions = message.reactions.filter(
      reaction => reaction.user.toString() !== req.user._id.toString()
    );

    await message.save();

    const updatedMessage = await Message.findById(messageId)
      .populate('sender', 'username email fullName avatar')
      .populate('replyTo')
      .populate('reactions.user', 'username email fullName avatar');

    // Emit reaction removal event
    const io = req.app.get('io');
    const chat = await Chat.findById(message.chat);
    chat.participants.forEach(participantId => {
      io.to(`user:${participantId.toString()}`).emit('message_reacted', {
        chatId: message.chat.toString(),
        message: updatedMessage,
      });
    });

    res.status(200).json({
      success: true,
      message: 'Reaction removed successfully',
      data: updatedMessage,
    });
  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove reaction',
    });
  }
};