import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [
        /^[a-zA-Z0-9_]+$/,
        'Username can only contain letters, numbers, and underscores',
      ],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },

    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [50, 'Full name cannot exceed 50 characters'],
    },

    avatar: { type: String, default: '' },

    bio: {
      type: String,
      maxlength: [200, 'Bio cannot exceed 200 characters'],
      default: '',
    },

    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    isEmailVerified: { type: Boolean, default: false },

    otp: {
      code: { type: String, select: false },
      expiresAt: { type: Date, select: false },
      attempts: { type: Number, default: 0, select: false },
      maxAttempts: { type: Number, default: 4, select: false },
      purpose: {
        type: String,
        enum: ['email_verification', 'password_reset', 'login_2fa'],
        default: 'email_verification',
        select: false,
      },
    },

    lockout: {
      lockCount: { type: Number, default: 0 },
      lockedUntil: { type: Date, default: null },
      lastLockAt: { type: Date, default: null },
    },

    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    friendRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    sentFriendRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    refreshToken: { type: String, select: false },
  },
  { timestamps: true }
);

/* =========================================================
   HASH PASSWORD BEFORE SAVING (Mongoose 9 syntax — no `next`)
========================================================= */
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

/* =========================================================
   COMPARE PASSWORD
========================================================= */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

/* =========================================================
   CHECK IF ACCOUNT IS LOCKED
========================================================= */
userSchema.methods.isLocked = function () {
  return this.lockout?.lockedUntil && this.lockout.lockedUntil > new Date();
};

/* =========================================================
   REMOVE SENSITIVE FIELDS FROM JSON
========================================================= */
userSchema.set('toJSON', {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.otp;
    delete ret.lockout;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
export default User;