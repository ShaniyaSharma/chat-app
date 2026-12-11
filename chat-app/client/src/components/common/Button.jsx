import React from 'react';

export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-gradient-to-r from-cyan-400 to-violet-500 text-white hover:opacity-90',
    ghost: 'text-gray-400 hover:text-white',
    danger: 'text-red-400 hover:text-red-300',
  };

  return (
    <button
      className={`px-4 py-2 rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}