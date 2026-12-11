import User from '../models/User.model.js';
import Chat from '../models/Chat.model.js';

// Get all users (except current user)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id },
      blockedUsers: { $nin: [req.user._id] },
    })
    .select('username email fullName avatar isOnline lastSeen bio')
    .limit(50);

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users',
    });
  }
};

// Get user by ID
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken')
      .populate('friends', 'username email fullName avatar isOnline lastSeen');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if user is blocked
    const isBlocked = user.blockedUsers.includes(req.user._id);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'User not available',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user',
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { fullName, bio, username } = req.body;
    const userId = req.user._id;

    // Check if username is taken
    if (username) {
      const existingUser = await User.findOne({ 
        username, 
        _id: { $ne: userId } 
      });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Username already taken',
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        fullName,
        bio,
        username,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select('-password -refreshToken');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
    });
  }
};

// Upload avatar
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file',
      });
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true }
    ).select('-password -refreshToken');

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: user,
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload avatar',
    });
  }
};

// Send friend request
export const sendFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot send friend request to yourself',
      });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if already friends
    if (req.user.friends.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Already friends',
      });
    }

    // Check if request already sent
    if (req.user.sentFriendRequests.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Friend request already sent',
      });
    }

    // Check if user has blocked us or we blocked them
    if (req.user.blockedUsers.includes(userId) || targetUser.blockedUsers.includes(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Cannot send friend request',
      });
    }

    // Add friend request
    await User.findByIdAndUpdate(req.user._id, {
      $push: { sentFriendRequests: userId },
    });
    
    await User.findByIdAndUpdate(userId, {
      $push: { friendRequests: req.user._id },
    });

    // Get updated user
    const updatedUser = await User.findById(req.user._id)
      .select('-password -refreshToken')
      .populate('friends', 'username email fullName avatar isOnline lastSeen')
      .populate('friendRequests', 'username email fullName avatar')
      .populate('sentFriendRequests', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Friend request sent successfully',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Send friend request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send friend request',
    });
  }
};

// Accept friend request
export const acceptFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.user._id);
    if (!user.friendRequests.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'No friend request from this user',
      });
    }

    // Add to friends lists
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { friendRequests: userId },
      $push: { friends: userId },
    });

    await User.findByIdAndUpdate(userId, {
      $pull: { sentFriendRequests: req.user._id },
      $push: { friends: req.user._id },
    });

    // Create private chat
    const existingChat = await Chat.findOne({
      isGroupChat: false,
      participants: { $all: [req.user._id, userId], $size: 2 },
    });

    if (!existingChat) {
      await Chat.create({
        participants: [req.user._id, userId],
        createdBy: req.user._id,
        isGroupChat: false,
      });
    }

    const updatedUser = await User.findById(req.user._id)
      .select('-password -refreshToken')
      .populate('friends', 'username email fullName avatar isOnline lastSeen')
      .populate('friendRequests', 'username email fullName avatar')
      .populate('sentFriendRequests', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Friend request accepted',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Accept friend request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to accept friend request',
    });
  }
};

// Reject friend request
export const rejectFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { friendRequests: userId },
    });

    await User.findByIdAndUpdate(userId, {
      $pull: { sentFriendRequests: req.user._id },
    });

    const updatedUser = await User.findById(req.user._id)
      .select('-password -refreshToken')
      .populate('friends', 'username email fullName avatar isOnline lastSeen')
      .populate('friendRequests', 'username email fullName avatar')
      .populate('sentFriendRequests', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Friend request rejected',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Reject friend request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject friend request',
    });
  }
};

// Search users
export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters',
      });
    }

    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        { blockedUsers: { $nin: [req.user._id] } },
        {
          $or: [
            { username: { $regex: q, $options: 'i' } },
            { fullName: { $regex: q, $options: 'i' } },
            { email: { $regex: q, $options: 'i' } },
          ],
        },
      ],
    })
    .select('username email fullName avatar isOnline lastSeen bio')
    .limit(20);

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search users',
    });
  }
};