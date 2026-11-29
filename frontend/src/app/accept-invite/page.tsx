'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, KeyRound, ArrowLeft } from 'lucide-react';
import { acceptInvite, UserRole } from '@/lib/api-client';

function routeForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'POLLING_AGENT') return '/field';
  return '/dashboard';
}

function AcceptInviteForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await acceptInvite({
        token,
        fullName: fullName.trim() || undefined,
        password,
      });
      router.push(routeForRole(session.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to accept invitation.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs text-slate-300 mb-1">Invitation Token</label>
        <input
          type="text"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste token from your invitation email"
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label className="block text-xs text-slate-300 mb-1">Full Name (optional if pre-filled)</label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Amina Bello"
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label className="block text-xs text-slate-300 mb-1">Create Password (min 8 chars)</label>
        <input
          type="password"
          required
          minLength={8}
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
        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition"
      >
        <CheckCircle2 className="w-4 h-4" />
        {loading ? 'Activating Account...' : 'Activate Training Account'}
      </button>
    </form>
  );
}

export default function AcceptInvitePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-7 space-y-5">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
        </Link>

        <div>
          <div className="flex items-center gap-2 text-emerald-400 mb-1">
            <KeyRound className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Invited User Onboarding
            </span>
          </div>
          <h1 className="text-xl font-bold text-white">Accept PO-Pulse Invitation</h1>
          <p className="text-xs text-slate-400 mt-1">
            Set your password to activate your Training Mode account.
          </p>
        </div>

        <Suspense fallback={<p className="text-xs text-slate-400">Loading invitation...</p>}>
          <AcceptInviteForm />
        </Suspense>
      </div>
    </main>
  );
}

