import crypto from 'crypto';

// Generate 6-digit OTP
export const generateOTP = (length = 6) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[crypto.randomInt(0, digits.length)];
  }
  return otp;
};

// OTP expiry time (10 minutes)
export const getOTPExpiry = (minutes = 10) => {
  return new Date(Date.now() + minutes * 60 * 1000);
};

/**
 * Progressive lock durations:
 * 1st lock  → 1 minute
 * 2nd lock  → 5 minutes
 * 3rd lock  → 10 minutes
 * 4th lock  → 30 minutes
 * 5th lock  → 60 minutes
 * 6th+ lock → 120 minutes (2 hours, capped)
 */
export const getLockDurationMs = (lockCount) => {
  const minute = 60 * 1000;
  switch (lockCount) {
    case 1: return 1 * minute;
    case 2: return 5 * minute;
    case 3: return 10 * minute;
    case 4: return 30 * minute;
    case 5: return 60 * minute;
    default: return 120 * minute; // cap at 2 hours
  }
};

// Human-readable lock duration for response
export const formatLockDuration = (ms) => {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remMin = minutes % 60;
    return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  return `${seconds}s`;
};