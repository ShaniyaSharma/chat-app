import express from 'express';
import {
  register,
  login,
  logout,
  refreshToken,
  getCurrentUser,
  verifyOTP,
  resendOTP,
  forgotPassword,
  resetPassword,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Strict rate limit for OTP endpoints
const otpLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 min
  max: 10,                  // max 10 OTP requests per 5 min per IP
  message: {
    success: false,
    message: 'Too many OTP requests. Please wait and try again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', register);
router.post('/verify-otp', otpLimiter, verifyOTP);
router.post('/resend-otp', otpLimiter, resendOTP);
router.post('/login', login);
router.post('/forgot-password', otpLimiter, forgotPassword);   // ← new
router.post('/reset-password', otpLimiter, resetPassword);     // ← new
router.post('/logout', protect, logout);
router.post('/refresh-token', refreshToken);
router.get('/me', protect, getCurrentUser);

export default router;