import transporter from '../config/mailer.js';

export const sendOTPEmail = async (email, otp, purpose = 'email_verification') => {
  const subjectMap = {
    email_verification: 'Verify your email - OTP',
    password_reset: 'Reset your password - OTP',
    login_2fa: 'Your login OTP',
  };

  const titleMap = {
    email_verification: 'Email Verification',
    password_reset: 'Password Reset',
    login_2fa: 'Login Verification',
  };

  // Always log to console (dev safety net)
  console.log(`📧 OTP for ${email} [${purpose}]: ${otp}`);

  // Skip sending if SMTP not configured
  if (!process.env.MAIL_HOST || !process.env.MAIL_USER || !process.env.MAIL_PASS) {
    console.warn('⚠️  SMTP not configured — OTP printed above only');
    return false;
  }

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #eee;border-radius:10px;">
      <h2 style="color:#4f46e5;margin:0 0 12px;">${titleMap[purpose]}</h2>
      <p style="color:#333;font-size:15px;">Use the OTP below to continue. It expires in <b>10 minutes</b>.</p>
      <div style="text-align:center;margin:24px 0;">
        <span style="display:inline-block;font-size:34px;letter-spacing:8px;font-weight:bold;color:#111;background:#f3f4f6;padding:14px 24px;border-radius:8px;">
          ${otp}
        </span>
      </div>
      <p style="color:#666;font-size:13px;">If you didn't request this, you can safely ignore this email.</p>
      <hr style="border:none;border-top:1px solid #eee;margin:20px 0;" />
      <p style="color:#999;font-size:12px;text-align:center;">Realtime Chat • Do not reply</p>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: subjectMap[purpose] || 'Your OTP',
      html,
      text: `Your OTP is ${otp}. It expires in 10 minutes.`,
    });
    console.log(`✅ OTP email sent to ${email} (id: ${info.messageId})`);
    return true;
  } catch (error) {
    console.error('❌ ================================');
    console.error('❌ MAIL SEND FAILED');
    console.error('❌ Code:', error.code);
    console.error('❌ Message:', error.message);
    console.error('❌ Response:', error.response);
    console.error('❌ ================================');
    console.warn(`⚠️  OTP for ${email}: ${otp} (email failed, use this manually)`);
    return false;
  }
};