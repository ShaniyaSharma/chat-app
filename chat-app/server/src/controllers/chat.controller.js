import Chat from '../models/Chat.model.js';
import Message from '../models/Message.model.js';
import User from '../models/User.model.js';

// Get all chats for user
export const getChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.user._id,
      isDeleted: false,
    })
    .populate('participants', 'username email fullName avatar isOnline lastSeen')
    .populate('lastMessage')
    .populate('admin', 'username email fullName avatar')
    .populate('createdBy', 'username email fullName avatar')
    .sort({ updatedAt: -1 });

    // Transform chats to include unread count
    const chatsWithUnread = await Promise.all(chats.map(async (chat) => {
      const unreadCount = await Message.countDocuments({
        chat: chat._id,
        'readBy.user': { $ne: req.user._id },
        sender: { $ne: req.user._id },
      });
      
      return {
        ...chat.toObject(),
        unreadCount,
      };
    }));

    res.status(200).json({
      success: true,
      count: chatsWithUnread.length,
      data: chatsWithUnread,
    });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get chats',
    });
  }
};

// Create new chat (private or group)
export const createChat = async (req, res) => {
  try {
    const { participants, isGroupChat, name, admin } = req.body;

    if (!participants || !Array.isArray(participants) || participants.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'At least 2 participants required',
      });
    }

    // Check if private chat exists
    if (!isGroupChat) {
      if (participants.length !== 2) {
        return res.status(400).json({
          success: false,
          message: 'Private chat must have exactly 2 participants',
        });
      }

      // Check if chat already exists
      const existingChat = await Chat.findOne({
        isGroupChat: false,
        participants: { $all: participants, $size: 2 },
        isDeleted: false,
      });

      if (existingChat) {
        return res.status(200).json({
          success: true,
          message: 'Chat already exists',
          data: existingChat,
        });
      }
    }

    // Create chat
    const chatData = {
      participants,
      isGroupChat: isGroupChat || false,
      createdBy: req.user._id,
    };

    if (isGroupChat) {
      if (!name) {
        return res.status(400).json({
          success: false,
          message: 'Group name is required',
        });
      }
      chatData.name = name;
      chatData.admin = admin || req.user._id;
    }

    const chat = await Chat.create(chatData);

    const populatedChat = await Chat.findById(chat._id)
      .populate('participants', 'username email fullName avatar isOnline lastSeen')
      .populate('admin', 'username email fullName avatar')
      .populate('createdBy', 'username email fullName avatar');

    res.status(201).json({
      success: true,
      message: isGroupChat ? 'Group created successfully' : 'Chat created successfully',
      data: populatedChat,
    });
  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create chat',
    });
  }
};

// Get chat by ID
export const getChatById = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      participants: req.user._id,
      isDeleted: false,
    })
    .populate('participants', 'username email fullName avatar isOnline lastSeen')
    .populate('admin', 'username email fullName avatar')
    .populate('createdBy', 'username email fullName avatar')
    .populate('lastMessage');

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found',
      });
    }

    res.status(200).json({
      success: true,
      data: chat,
    });
  } catch (error) {
    console.error('Get chat by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get chat',
    });
  }
};

// Update group chat
export const updateGroupChat = async (req, res) => {
  try {
    const { name, groupAvatar, admin } = req.body;
    const chatId = req.params.id;

    const chat = await Chat.findOne({
      _id: chatId,
      isGroupChat: true,
      isDeleted: false,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group chat not found',
      });
    }

    // Check if user is admin
    if (chat.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only admin can update group settings',
      });
    }

    const updatedChat = await Chat.findByIdAndUpdate(
      chatId,
      { name, groupAvatar, admin },
      { new: true, runValidators: true }
    )
    .populate('participants', 'username email fullName avatar isOnline lastSeen')
    .populate('admin', 'username email fullName avatar')
    .populate('createdBy', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Group updated successfully',
      data: updatedChat,
    });
  } catch (error) {
    console.error('Update group chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update group',
    });
  }
};

// Add participants to group
export const addParticipants = async (req, res) => {
  try {
    const { participants } = req.body;
    const chatId = req.params.id;

    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Participants required',
      });
    }

    const chat = await Chat.findOne({
      _id: chatId,
      isGroupChat: true,
      isDeleted: false,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group chat not found',
      });
    }

    // Check if user is admin
    if (chat.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only admin can add participants',
      });
    }

    // Add participants
    const updatedChat = await Chat.findByIdAndUpdate(
      chatId,
      { $addToSet: { participants: { $each: participants } } },
      { new: true }
    )
    .populate('participants', 'username email fullName avatar isOnline lastSeen')
    .populate('admin', 'username email fullName avatar')
    .populate('createdBy', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Participants added successfully',
      data: updatedChat,
    });
  } catch (error) {
    console.error('Add participants error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add participants',
    });
  }
};

// Remove participant from group
export const removeParticipant = async (req, res) => {
  try {
    const { userId } = req.params;
    const chatId = req.params.id;

    const chat = await Chat.findOne({
      _id: chatId,
      isGroupChat: true,
      isDeleted: false,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Group chat not found',
      });
    }

    // Check if user is admin
    if (chat.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only admin can remove participants',
      });
    }

    // Cannot remove admin
    if (chat.admin.toString() === userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove group admin',
      });
    }

    const updatedChat = await Chat.findByIdAndUpdate(
      chatId,
      { $pull: { participants: userId } },
      { new: true }
    )
    .populate('participants', 'username email fullName avatar isOnline lastSeen')
    .populate('admin', 'username email fullName avatar')
    .populate('createdBy', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Participant removed successfully',
      data: updatedChat,
    });
  } catch (error) {
    console.error('Remove participant error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove participant',
    });
  }
};