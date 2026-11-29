'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ArrowLeft, Shield, Sparkles } from 'lucide-react';
import {
  demoQuickLogin,
  isDemoMode,
  loginTraining,
  UserRole,
} from '@/lib/api-client';
import { BackendUrlSwitcher } from '@/components/BackendUrlSwitcher';

function routeForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'POLLING_AGENT') return '/field';
  return '/dashboard';
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const demoMode = isDemoMode();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await loginTraining(email, password);
      router.push(routeForRole(session.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleDemoRole(role: UserRole) {
    const session = demoQuickLogin(role);
    router.push(routeForRole(session.role));
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-7 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </Link>
          <span
            className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
              demoMode
                ? 'bg-amber-950/60 text-amber-300 border-amber-700'
                : 'bg-emerald-950/60 text-emerald-300 border-emerald-700'
            }`}
          >
            {demoMode ? 'Demo Mode' : 'Live Backend'}
          </span>
        </div>

        <div>
          <div className="flex items-center gap-2 text-emerald-400 mb-1">
            <Lock className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Training Mode Authentication
            </span>
          </div>
          <h1 className="text-xl font-bold text-white">Sign in to PO-Pulse</h1>
          <p className="text-xs text-slate-400 mt-1">
            Use your invited email &amp; password. On Election Day, Polling Agents use a{' '}
            <Link href="/field" className="text-emerald-400 underline">
              one-time activation code
            </Link>{' '}
            instead.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@populse.local"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800 rounded-lg p-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <BackendUrlSwitcher />

        {demoMode && (
          <div className="border-t border-slate-800 pt-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              1-Tap Demo Role Access (No Backend Required)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['ADMIN', 'SUPERVISOR', 'RATECH', 'POLLING_AGENT'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleDemoRole(r)}
                  className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 py-2 px-3 rounded-lg transition"
                >
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  {r.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
