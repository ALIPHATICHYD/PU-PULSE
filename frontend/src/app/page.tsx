import Link from 'next/link';
import {
  Smartphone,
  LayoutDashboard,
  ShieldCheck,
  LogIn,
  Activity,
} from 'lucide-react';
import { BackendUrlSwitcher } from '@/components/BackendUrlSwitcher';

const isLiveBackend = Boolean(process.env.NEXT_PUBLIC_API_URL);

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              #AI4Elections • PO-Pulse
            </span>
            <h1 className="text-2xl font-bold text-white mt-1">PO-Pulse</h1>
            <p className="text-sm text-slate-400 mt-1">
              Offline-First Polling Unit Copilot, RBAC Ward Command &amp; Election Day Activation System.
            </p>
          </div>
          <span
            className={`shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
              isLiveBackend
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700'
                : 'bg-amber-950/60 text-amber-300 border-amber-700'
            }`}
          >
            {isLiveBackend ? 'Live API' : 'Demo Mode'}
          </span>
        </div>

        <BackendUrlSwitcher />

        <div className="grid gap-3">
          <Link
            href="/field"
            className="flex items-center gap-3 bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-xl transition"
          >
            <Smartphone className="w-5 h-5 shrink-0" />
            <div>
              <div className="font-semibold text-sm">Offline Field Copilot (Mobile PWA)</div>
              <div className="text-xs text-emerald-100">
                Polling Agents: Election Day one-time PU activation code, offline INEC guide &amp; 2G SMS
              </div>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="flex items-center gap-3 bg-slate-800 hover:bg-slate-700 text-white p-4 rounded-xl border border-slate-700 transition"
          >
            <LayoutDashboard className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="font-semibold text-sm">Supervisor &amp; RATECH Ward Command</div>
              <div className="text-xs text-slate-400">
                SMS packet verifier, Track 2C Logistics Risk, Track 2D Anomalies &amp; PU Activation Codes
              </div>
            </div>
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-3 bg-slate-800/80 hover:bg-slate-700 text-white p-4 rounded-xl border border-slate-700 transition"
          >
            <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="font-semibold text-sm">Admin &amp; RBAC Console</div>
              <div className="text-xs text-slate-400">
                Invite RATECH, Supervisors &amp; Polling Agents via Brevo, manage roles &amp; issue PU codes
              </div>
            </div>
          </Link>

          <Link
            href="/login"
            className="flex items-center gap-3 bg-slate-950 hover:bg-slate-800 text-slate-200 p-3.5 rounded-xl border border-slate-800 transition"
          >
            <LogIn className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="font-semibold text-xs">Training Mode Login (Email &amp; Password)</div>
              <div className="text-[11px] text-slate-400">
                Sign in with invited credentials or use 1-tap Demo Role access
              </div>
            </div>
          </Link>

          <Link
            href="/v1/health"
            className="flex items-center gap-3 bg-slate-950 hover:bg-slate-800 text-slate-400 p-3 rounded-xl border border-slate-800 text-xs"
          >
            <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
            Frontend API Health Check: GET /v1/health
          </Link>
        </div>

        <p className="text-[11px] text-slate-500 border-t border-slate-800 pt-4">
          {isLiveBackend
            ? 'Connected to standalone Node.js + MongoDB backend.'
            : 'Running in standalone Demo Mode with built-in synthetic data — no backend required.'}{' '}
          Zero voter PII collected.
        </p>
      </div>
    </main>
  );
}
