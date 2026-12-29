'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface LoginGateProps {
  role: 'admin' | 'parent';
  title: string;
  subtitle: string;
  onSuccess: () => void;
}

export function LoginGate({ role, title, subtitle, onSuccess }: LoginGateProps) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid Login ID or password.');
        return;
      }
      onSuccess();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen dot-pattern-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#B1D3B9] rounded-3xl p-8 shadow-sm space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo variant="light" />
          </div>
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#E6F2DD] text-[#4B7268] mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#27403A]">{title}</h1>
          <p className="text-sm text-[#4B7268]">{subtitle}</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-id" className="block text-sm font-medium text-[#27403A] mb-1.5">
              Login ID
            </label>
            <input
              id="login-id"
              type="text"
              required
              autoComplete="username"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder={role === 'admin' ? 'binterashidaonlinequrantutor@gmail.com' : 'parent@binterashidaacademy.com'}
              className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#27403A] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-[#B1D3B9] bg-[#FAFDF8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#659287]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#4B7268] hover:bg-[#27403A] disabled:opacity-60 text-white font-medium py-3 rounded-full transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
