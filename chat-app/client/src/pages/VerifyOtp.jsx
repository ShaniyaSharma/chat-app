import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';

export default function VerifyOTP() {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  if (!email) {
    return (
      <AuthLayout icon="📧" title="No email" subtitle="Please register first">
        <Link to="/register" className="btn-primary block text-center">
          Go to Register
        </Link>
      </AuthLayout>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { email, otp });
      login(data.data.user, data.data.token, data.data.refreshToken);
      navigate('/chat');
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError('');
    try {
      await api.post('/auth/resend-otp', { email });
      alert('New OTP sent to your email');
    } catch (err) {
      setError(err.response?.data?.message || 'Resend failed');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout icon="📧" title="Verify Email" subtitle={`Code sent to ${email}`}>
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

        <input
          type="text"
          maxLength={6}
          placeholder="000000"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          className="w-full text-center text-3xl tracking-[0.5em] py-3 rounded-xl bg-[#080d17] border border-white/10 text-white font-mono outline-none focus:border-cyan-400"
          required
        />
        <form onSubmit={handleSubmit} className="space-y-5">
  <input
    type="text"
    maxLength={6}
    placeholder="• • • • • •"
    value={otp}
    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
    className="w-full text-center text-4xl tracking-[0.6em] py-5 rounded-2xl
               bg-(--bg-input) border border-white/10
               text-(--text-primary) font-mono
               outline-none focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/15
               transition"
    required
  />

  <button
    type="submit"
    disabled={loading || otp.length !== 6}
    className="btn-primary"
  >
    {loading ? 'Verifying...' : 'Verify OTP'}
  </button>
</form>

<button
  onClick={handleResend}
  disabled={resending}
  className="w-full text-center text-cyan-400 mt-5 text-sm hover:text-cyan-300 disabled:opacity-50 transition"
>
  {resending ? 'Sending...' : "Didn't receive code? Resend"}
</button>
    </AuthLayout>
  );
}