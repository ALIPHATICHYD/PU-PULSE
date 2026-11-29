'use client';

import React, { useEffect, useState } from 'react';
import { Server, Plug, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  getApiBaseUrl,
  getRuntimeApiOverride,
  setRuntimeApiBaseUrl,
  testBackendHealth,
} from '@/lib/api-client';

export function BackendUrlSwitcher() {
  const [open, setOpen] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const active = getApiBaseUrl();
    setCurrentUrl(active);
    setInputUrl(getRuntimeApiOverride() || active || '');
  }, []);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const trimmed = inputUrl.trim().replace(/\/$/, '');
    if (!trimmed) {
      setRuntimeApiBaseUrl('');
      setCurrentUrl('');
      setStatus({ type: 'ok', text: 'Switched to Standalone Demo Mode.' });
      return;
    }

    setTesting(true);
    const check = await testBackendHealth(trimmed);
    setTesting(false);

    if (!check.ok) {
      setStatus({
        type: 'err',
        text: `Could not reach ${trimmed}/api/v1/health (${check.error}). Make sure your backend & tunnel are running.`,
      });
      return;
    }

    setRuntimeApiBaseUrl(trimmed);
    setCurrentUrl(trimmed);
    setStatus({ type: 'ok', text: `Connected to ${trimmed} (healthy).` });
  }

  function handleResetDemo() {
    setRuntimeApiBaseUrl('');
    setInputUrl('');
    setCurrentUrl('');
    setStatus({ type: 'ok', text: 'Cleared override — using Standalone Demo Mode.' });
  }

  return (
    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <Server className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-slate-300 font-medium">
            {currentUrl ? (
              <>
                Live Backend: <code className="text-emerald-400">{currentUrl}</code>
              </>
            ) : (
              <span className="text-amber-300">Standalone Demo Mode (No Backend Needed)</span>
            )}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold shrink-0"
        >
          {open ? 'Hide' : 'Configure URL / Tunnel'}
        </button>
      </div>

      {open && (
        <form onSubmit={handleConnect} className="space-y-2 pt-2 border-t border-slate-800">
          <p className="text-[11px] text-slate-400">
            Paste a deployed backend URL, <code className="text-slate-200">ngrok</code>, or{' '}
            <code className="text-slate-200">Cloudflare Tunnel</code> URL (e.g.{' '}
            <code className="text-slate-200">https://abc.trycloudflare.com</code>) to connect this
            Vercel frontend to your live local MongoDB without redeploying.
          </p>
          <div className="flex gap-2">
            <input
              type="url"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="https://your-tunnel.ngrok-free.app"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={testing}
              className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
            >
              <Plug className="w-3.5 h-3.5" />
              {testing ? 'Testing...' : 'Test & Connect'}
            </button>
            {currentUrl && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg"
                title="Switch back to Demo Mode"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Demo
              </button>
            )}
          </div>
          {status && (
            <div
              className={`flex items-center gap-1.5 text-[11px] p-2 rounded-lg border ${
                status.type === 'ok'
                  ? 'bg-emerald-950/50 text-emerald-300 border-emerald-800'
                  : 'bg-rose-950/50 text-rose-300 border-rose-800'
              }`}
            >
              {status.type === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{status.text}</span>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

