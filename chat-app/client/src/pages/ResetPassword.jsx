import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import AuthLayout from '../components/auth/AuthLayout';

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || '';

  const [form, setForm] = useState({ otp: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.newPassword !== form.confirm) {
      setError('Passwords do not match');
      return;
    }

    if (form.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await api.post('/auth/reset-password', {
        email,
        otp: form.otp,
        newPassword: form.newPassword,
      });

      alert('✅ Password reset successfully! Please login.');
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    return (
      <AuthLayout icon="⚠️" title="Missing Email" subtitle="Please start over">
        <Link to="/forgot-password" className="btn-primary block text-center">
          Back to Forgot Password
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon="🔑"
      title="Reset Password"
      subtitle={`Code sent to ${email}`}
    >
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          name="otp"
          maxLength={6}
          placeholder="000000"
          value={form.otp}
          onChange={(e) =>
            setForm((p) => ({ ...p, otp: e.target.value.replace(/\D/g, '') }))
          }
          className="w-full text-center text-3xl tracking-[0.5em] py-3 rounded-xl
                     bg-(--bg-input) border border-white/10
                     text-(--text-primary) font-mono
                     outline-none focus:border-cyan-400"
          required
        />

        <input
          type="password"
          name="newPassword"
          placeholder="New password"
          value={form.newPassword}
          onChange={handleChange}
          className="input"
          minLength={6}
          required
        />

        <input
          type="password"
          name="confirm"
          placeholder="Confirm new password"
          value={form.confirm}
          onChange={handleChange}
          className="input"
          minLength={6}
          required
        />

        <button
          type="submit"
          disabled={loading || form.otp.length !== 6}
          className="btn-primary"
        >
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>

      <p className="text-center text-(--text-muted) mt-6 text-sm">
        Remembered?{' '}
        <Link to="/" className="text-cyan-400 font-semibold hover:text-cyan-300 transition">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}