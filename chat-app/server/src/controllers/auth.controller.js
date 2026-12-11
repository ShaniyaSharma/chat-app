import User from '../models/User.model.js';
import {
  generateToken,
  generateRefreshToken,
  verifyToken,
} from '../config/jwt.js';
import {
  generateOTP,
  getOTPExpiry,
  getLockDurationMs,
  formatLockDuration,
} from '../services/otp.service.js';
import { sendOTPEmail } from '../services/mail.service.js';

const MAX_OTP_ATTEMPTS = 4;

/* =========================================================
   REGISTER
========================================================= */
export const register = async (req, res) => {
  try {
    const { username, email, password, fullName } = req.body;

    if (!username || !email || !password || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'username, email, password, and fullName are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message:
          existingUser.email === normalizedEmail
            ? 'Email already registered'
            : 'Username already taken',
      });
    }

    const otp = generateOTP();

    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      fullName: fullName.trim(),
      isEmailVerified: false,
      otp: {
        code: otp,
        expiresAt: getOTPExpiry(10),
        attempts: 0,
        maxAttempts: MAX_OTP_ATTEMPTS,
        purpose: 'email_verification',
      },
    });

    await sendOTPEmail(normalizedEmail, otp, 'email_verification');

    return res.status(201).json({
      success: true,
      message: 'Registered. Please verify the OTP sent to your email.',
      data: {
        userId: user._id,
        email: user.email,
        otpExpiresIn: '10 minutes',
        maxAttempts: MAX_OTP_ATTEMPTS,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to register user',
    });
  }
};

/* =========================================================
   VERIFY OTP (email verification)
========================================================= */
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+otp.code +otp.expiresAt +otp.attempts +otp.maxAttempts +otp.purpose +password +refreshToken'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `User not found for email: ${normalizedEmail}`,
      });
    }

    // Lockout check
    if (user.isLocked && user.isLocked()) {
      const remaining = user.lockout.lockedUntil - new Date();
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${formatLockDuration(remaining)}.`,
        lockedUntil: user.lockout.lockedUntil,
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email already verified',
      });
    }

    if (!user.otp?.code || !user.otp?.expiresAt) {
      return res.status(400).json({
        success: false,
        message: 'No OTP found. Please request a new one.',
      });
    }

    if (user.otp.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please request a new one.',
      });
    }

    // Wrong OTP
    if (String(user.otp.code) !== String(otp).trim()) {
      user.otp.attempts += 1;
      const remainingAttempts = user.otp.maxAttempts - user.otp.attempts;

      if (remainingAttempts <= 0) {
        user.lockout.lockCount += 1;
        const lockMs = getLockDurationMs(user.lockout.lockCount);
        user.lockout.lockedUntil = new Date(Date.now() + lockMs);
        user.lockout.lastLockAt = new Date();
        user.otp.attempts = 0;
        user.otp.code = undefined;
        user.otp.expiresAt = undefined;

        await user.save({ validateBeforeSave: false });

        return res.status(423).json({
          success: false,
          message: `Too many wrong attempts. Account locked for ${formatLockDuration(lockMs)}.`,
          lockCount: user.lockout.lockCount,
          lockedUntil: user.lockout.lockedUntil,
        });
      }

      await user.save({ validateBeforeSave: false });

      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${remainingAttempts} attempt(s) remaining.`,
        remainingAttempts,
      });
    }

    // ✅ Correct OTP
    user.isEmailVerified = true;
    user.otp = {
      code: undefined,
      expiresAt: undefined,
      attempts: 0,
      maxAttempts: MAX_OTP_ATTEMPTS,
      purpose: 'email_verification',
    };
    user.lockout = { lockCount: 0, lockedUntil: null, lastLockAt: null };
    user.isOnline = true;
    user.lastSeen = new Date();

    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;

    await user.save({ validateBeforeSave: false });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      data: {
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          avatar: user.avatar,
          isEmailVerified: user.isEmailVerified,
        },
        token,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to verify OTP',
    });
  }
};

/* =========================================================
   RESEND OTP
========================================================= */
export const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+otp.code +otp.expiresAt +otp.attempts +otp.maxAttempts +otp.purpose'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `User not found for email: ${normalizedEmail}`,
      });
    }

    if (user.isLocked && user.isLocked()) {
      const remaining = user.lockout.lockedUntil - new Date();
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${formatLockDuration(remaining)}.`,
        lockedUntil: user.lockout.lockedUntil,
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email already verified',
      });
    }

    const otp = generateOTP();
    user.otp = {
      code: otp,
      expiresAt: getOTPExpiry(10),
      attempts: 0,
      maxAttempts: MAX_OTP_ATTEMPTS,
      purpose: 'email_verification',
    };
    await user.save({ validateBeforeSave: false });

    await sendOTPEmail(normalizedEmail, otp, 'email_verification');

    return res.status(200).json({
      success: true,
      message: 'New OTP sent to your email',
      data: { otpExpiresIn: '10 minutes', maxAttempts: MAX_OTP_ATTEMPTS },
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return res.status(500).json({ success: false, message: 'Failed to resend OTP' });
  }
};

/* =========================================================
   LOGIN
========================================================= */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +refreshToken'
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.isLocked && user.isLocked()) {
      const remaining = user.lockout.lockedUntil - new Date();
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${formatLockDuration(remaining)}.`,
        lockedUntil: user.lockout.lockedUntil,
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Email not verified. Please verify your OTP.',
        needsVerification: true,
      });
    }

    user.isOnline = true;
    user.lastSeen = new Date();

    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Strip sensitive data
    user.password = undefined;
    user.refreshToken = undefined;

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user, token, refreshToken },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Failed to login' });
  }
};

/* =========================================================
   LOGOUT
========================================================= */
export const logout = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.isOnline = false;
      user.lastSeen = new Date();
      user.refreshToken = undefined;
      await user.save({ validateBeforeSave: false });
    }
    res.clearCookie('token');
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({ success: false, message: 'Failed to logout' });
  }
};

/* =========================================================
   REFRESH TOKEN
========================================================= */
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token required' });
    }

    const decoded = verifyToken(refreshToken);
    if (!decoded) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const user = await User.findById(decoded.userId).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const newToken = generateToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      data: { token: newToken, refreshToken: newRefreshToken },
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(500).json({ success: false, message: 'Failed to refresh token' });
  }
};

/* =========================================================
   GET CURRENT USER
========================================================= */
export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -refreshToken')
      .populate('friends', 'username email fullName avatar isOnline lastSeen')
      .populate('friendRequests', 'username email fullName avatar')
      .populate('sentFriendRequests', 'username email fullName avatar');

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Get current user error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get current user' });
  }
};

/* =========================================================
   FORGOT PASSWORD — REQUEST OTP
========================================================= */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+otp.code +otp.expiresAt +otp.attempts +otp.maxAttempts +otp.purpose'
    );

    // Security: don't reveal if email exists
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If that email is registered, an OTP has been sent.',
      });
    }

    if (user.isLocked && user.isLocked()) {
      const remaining = user.lockout.lockedUntil - new Date();
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${formatLockDuration(remaining)}.`,
        lockedUntil: user.lockout.lockedUntil,
      });
    }

    const otp = generateOTP();
    user.otp = {
      code: otp,
      expiresAt: getOTPExpiry(10),
      attempts: 0,
      maxAttempts: MAX_OTP_ATTEMPTS,
      purpose: 'password_reset',
    };
    await user.save({ validateBeforeSave: false });

    await sendOTPEmail(normalizedEmail, otp, 'password_reset');

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email (check terminal if mail not configured).',
      data: { otpExpiresIn: '10 minutes', maxAttempts: MAX_OTP_ATTEMPTS },
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process request' });
  }
};

/* =========================================================
   RESET PASSWORD — VERIFY OTP + SET NEW PASSWORD
========================================================= */
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP, and new password are required',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+otp.code +otp.expiresAt +otp.attempts +otp.maxAttempts +otp.purpose +password'
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isLocked && user.isLocked()) {
      const remaining = user.lockout.lockedUntil - new Date();
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${formatLockDuration(remaining)}.`,
        lockedUntil: user.lockout.lockedUntil,
      });
    }

    if (!user.otp?.code || !user.otp?.expiresAt) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP. Please request a new one.',
      });
    }

    if (user.otp.purpose !== 'password_reset') {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP purpose. Please request a new one.',
      });
    }

    if (user.otp.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please request a new one.',
      });
    }

    // Wrong OTP
    if (String(user.otp.code) !== String(otp).trim()) {
      user.otp.attempts += 1;
      const remaining = user.otp.maxAttempts - user.otp.attempts;

      if (remaining <= 0) {
        user.lockout.lockCount += 1;
        const lockMs = getLockDurationMs(user.lockout.lockCount);
        user.lockout.lockedUntil = new Date(Date.now() + lockMs);
        user.lockout.lastLockAt = new Date();
        user.otp.attempts = 0;
        user.otp.code = undefined;
        user.otp.expiresAt = undefined;
        await user.save({ validateBeforeSave: false });

        return res.status(423).json({
          success: false,
          message: `Too many wrong attempts. Locked for ${formatLockDuration(lockMs)}.`,
        });
      }

      await user.save({ validateBeforeSave: false });
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${remaining} attempt(s) remaining.`,
        remainingAttempts: remaining,
      });
    }

    // ✅ Correct OTP → reset password
    user.password = newPassword; // pre('save') hook will hash it
    user.otp = {
      code: undefined,
      expiresAt: undefined,
      attempts: 0,
      maxAttempts: MAX_OTP_ATTEMPTS,
      purpose: 'email_verification',
    };
    user.lockout = { lockCount: 0, lockedUntil: null, lastLockAt: null };

    await user.save(); // password hashed here

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can now login.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};