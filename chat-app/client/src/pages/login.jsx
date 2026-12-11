import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log("🚀 SUBMIT FIRED with:", form);

    setError("");

    if (!form.email || !form.password) {
      setError("Please fill in both email and password");
      return;
    }

    setLoading(true);

    try {
      console.log("📡 Sending request to /auth/login...");
      const { data } = await api.post("/auth/login", form);
      console.log("✅ Response received:", data);

      if (data?.success) {
        console.log("🔑 Logging in user:", data.data.user.email);
        login(data.data.user, data.data.token, data.data.refreshToken);
        console.log("➡️ Navigating to /chat...");
        navigate("/chat");
      } else {
        setError(data?.message || "Login failed");
      }
    } catch (err) {
      console.error("❌ LOGIN ERROR:", err);
      console.error("❌ Response:", err.response);
      console.error("❌ Message:", err.message);

      const d = err.response?.data;

      if (d?.needsVerification) {
        console.log("📧 Email not verified. Redirecting to OTP...");
        navigate("/verify-otp", { state: { email: form.email } });
        return;
      }

      if (!err.response) {
        setError("Cannot reach server. Is the backend running?");
      } else {
        setError(d?.message || "Login failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout icon="💬" title="Brotherhood" subtitle="Sign in to continue">
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
  <input
    type="email"
    name="email"
    placeholder="Email"
    value={form.email}
    onChange={handleChange}
    className="input"
    autoComplete="email"
    required
  />

  <input
    type="password"
    name="password"
    placeholder="Password"
    value={form.password}
    onChange={handleChange}
    className="input"
    autoComplete="current-password"
    required
  />
  <div className="flex justify-end -mt-2">
  <Link
    to="/forgot-password"
    className="text-xs text-cyan-400 hover:text-cyan-300 transition"
  >
    Forgot password?
  </Link>
</div>

  <button type="submit" disabled={loading} className="btn-primary">
    {loading ? 'Signing in...' : 'Sign In'}
  </button>
</form>

<p className="text-center text-(--text-muted) mt-6 text-sm">
  Don't have an account?{' '}
  <Link to="/register" className="text-cyan-400 font-semibold hover:text-cyan-300 transition">
    Sign up
  </Link>
</p>
    </AuthLayout>
  );
}