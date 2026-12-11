import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import AuthLayout from '../components/auth/AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      navigate('/reset-password', { state: { email: email.trim() } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon="🔐"
      title="Forgot Password?"
      subtitle="We'll send an OTP to reset it"
    >
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          required
        />

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Sending OTP...' : 'Send OTP'}
        </button>
      </form>

      <p className="text-center text-(--text-muted) mt-6 text-sm">
        Remember it?{' '}
        <Link to="/" className="text-cyan-400 font-semibold hover:text-cyan-300 transition">
          Back to Login
        </Link>
      </p>
    </AuthLayout>
  );
}