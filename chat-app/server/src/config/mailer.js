import '../config/env.js';
import nodemailer from 'nodemailer';

// 🔍 DEBUG: Show what's actually loaded
console.log('\n🔧 MAILER ENV CHECK:');
console.log('   MAIL_HOST:', JSON.stringify(process.env.MAIL_HOST));
console.log('   MAIL_PORT:', JSON.stringify(process.env.MAIL_PORT));
console.log('   MAIL_USER:', JSON.stringify(process.env.MAIL_USER));
console.log('   MAIL_PASS:', process.env.MAIL_PASS ? `SET (${process.env.MAIL_PASS.length} chars)` : '❌ UNDEFINED');
console.log('   MAIL_FROM:', JSON.stringify(process.env.MAIL_FROM));
console.log('');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT) || 587,
  secure: Number(process.env.MAIL_PORT) === 465,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
  pool: true,
  maxConnections: 3,
  maxMessages: 100,
  tls: { rejectUnauthorized: false },
});

export const verifyMailer = async () => {
  if (!process.env.MAIL_HOST || !process.env.MAIL_USER || !process.env.MAIL_PASS) {
    console.warn('⚠️  Mailer not configured — OTP will be logged to console only');
    return;
  }
  try {
    await transporter.verify();
    console.log('✅ Mailer verified');
  } catch (error) {
    console.error('❌ Mailer connection failed:', error.message);
  }
};

export default transporter;