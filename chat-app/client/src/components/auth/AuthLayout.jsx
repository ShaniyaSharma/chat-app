import React from 'react';

export default function AuthLayout({ icon, title, subtitle, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">

      {/* Ambient glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-violet-500/20 blur-3xl" />

      <div className="relative w-full max-w-md card p-8">

        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center mb-4 shadow-lg shadow-cyan-500/30">
            <span className="text-2xl">{icon}</span>
          </div>

          <h1 className="text-3xl font-bold text-gradient">{title}</h1>

          {subtitle && (
            <p className="text-sm text-[color:var(--text-muted)] mt-2">{subtitle}</p>
          )}
        </div>

        {children}
      </div>
    </div>
  );
}