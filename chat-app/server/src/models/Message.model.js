import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({

  chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },

  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  content: { type: String, required: [true, 'Message content is required'], maxlength: [5000, 'Message cannot exceed 5000 characters'] },

  messageType: { type: String, enum: ['text', 'image', 'file', 'audio', 'video'], default: 'text' },

  fileUrl: { type: String, default: '' },

  fileName: { type: String, default: '' },

  fileSize: { type: Number, default: 0 },

  isRead: { type: Boolean, default: false },

  readBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, readAt: { type: Date, default: Date.now } }],

  isDelivered: { type: Boolean, default: false },

  deliveredAt: { type: Date },

  isDeleted: { type: Boolean, default: false },

  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },

  reactions: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, emoji: { type: String, required: true }, createdAt: { type: Date, default: Date.now } }]

}, { timestamps: true });
// Indexes for better performance
messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ createdAt: -1 });

// Virtual for formatted createdAt
messageSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
});

const Message = mongoose.model('Message', messageSchema);
export default Message;