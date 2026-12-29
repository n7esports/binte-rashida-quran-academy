'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function ManagementLoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const cleanId = userId.trim().toLowerCase();
      const syntheticEmail = cleanId.includes('@') ? cleanId : `${cleanId}@academy.local`;
      const supabase = createClient();

      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: syntheticEmail,
        password,
      });

      if (signInErr || !data.user) {
        setError('Invalid User ID or password.');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, status')
        .eq('id', data.user.id)
        .single();

      if (profile?.status === 'suspended' || profile?.status === 'archived') {
        await supabase.auth.signOut();
        setError('This account is suspended or archived. Please contact the academy.');
        return;
      }

      if (profile?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/parents');
      }
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#0A0D14] border border-slate-800 rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F766E]/20 border border-[#10B981]/30 text-[#10B981]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Academy Portal Sign In
          </h1>
          <p className="text-sm text-slate-400">
            Enter your admin-assigned User ID and password to continue.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-900/70 text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="uid" className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
              User ID
            </label>
            <input
              id="uid"
              type="text"
              required
              autoComplete="username"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="e.g. parent_0104"
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <div>
            <label htmlFor="pwd" className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
              Password
            </label>
            <input
              id="pwd"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg bg-[#080C14] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-[#0F766E] disabled:opacity-50 text-[#080C14] font-semibold text-sm py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
