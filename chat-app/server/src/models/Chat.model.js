import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
    required: function() {
      return this.isGroupChat;
    },
    maxlength: [50, 'Chat name cannot exceed 50 characters'],
  },
  isGroupChat: {
    type: Boolean,
    default: false,
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  groupAvatar: {
    type: String,
    default: '',
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Index for faster queries
chatSchema.index({ participants: 1 });
chatSchema.index({ updatedAt: -1 });

// Virtual for getting chat type
chatSchema.virtual('type').get(function() {
  return this.isGroupChat ? 'group' : 'private';
});

// Ensure private chats have only 2 participants
// chatSchema.pre('save', function(next) {
//   if (!this.isGroupChat && this.participants.length !== 2) {
//     return next(new Error('Private chat must have exactly 2 participants'));
  // }
  // next();
// });

const Chat = mongoose.model('Chat', chatSchema);
export default Chat;