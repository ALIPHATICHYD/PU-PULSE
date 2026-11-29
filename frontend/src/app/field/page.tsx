'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wifi,
  WifiOff,
  ShieldAlert,
  Send,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RefreshCw,
  Lock,
  Unlock,
  GraduationCap,
  Radio,
  LayoutDashboard,
} from 'lucide-react';
import { CommandChannel, PollingUnit } from '@/lib/types';
import {
  OFFLINE_INEC_GUIDE,
  OfflineTriageOutput,
  runOfflineTriage,
} from '@/lib/offline-guide';
import {
  getAuthHeaders,
  getOperationsEndpoint,
  getStoredSession,
  isDemoMode,
  redeemActivationCode,
} from '@/lib/api-client';

const PU_CACHE_KEY = 'populse_cached_pus_v1';
const OUTBOX_KEY = 'populse_offline_outbox_v1';
const LOCKED_PU_KEY = 'populse_locked_pu_v1';
const GATEWAY_NUMBER = '+2348000002027';

export default function FieldCopilotPage() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [mode, setMode] = useState<'election' | 'training'>('election');

  const [pus, setPus] = useState<PollingUnit[]>([]);
  const [lockedPuId, setLockedPuId] = useState<string | null>(null);
  const [activationCodeInput, setActivationCodeInput] = useState<string>('');
  const [activating, setActivating] = useState<boolean>(false);
  const [lockError, setLockError] = useState<string>('');

  const [incidentText, setIncidentText] = useState<string>('');
  const [result, setResult] = useState<OfflineTriageOutput | null>(null);
  const [outbox, setOutbox] = useState<OfflineTriageOutput[]>([]);
  const [guideSearch, setGuideSearch] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const savedLock = localStorage.getItem(LOCKED_PU_KEY);
    if (savedLock) {
      setLockedPuId(savedLock);
    } else {
      const authSession = getStoredSession();
      if (authSession?.mapping?.puId) {
        setLockedPuId(authSession.mapping.puId);
        localStorage.setItem(LOCKED_PU_KEY, authSession.mapping.puId);
      }
    }

    const savedOutbox = localStorage.getItem(OUTBOX_KEY);
    if (savedOutbox) {
      try {
        setOutbox(JSON.parse(savedOutbox));
      } catch {}
    }

    const cachedPUs = localStorage.getItem(PU_CACHE_KEY);
    if (cachedPUs) {
      try {
        setPus(JSON.parse(cachedPUs));
      } catch {}
    }

    fetch(getOperationsEndpoint('/polling-units'), { headers: getAuthHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.units)) {
          setPus(data.units);
          localStorage.setItem(PU_CACHE_KEY, JSON.stringify(data.units));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const activePu =
    mode === 'election' && lockedPuId
      ? pus.find((u) => u.pu_id.toUpperCase() === lockedPuId.toUpperCase()) || null
      : null;

  async function handleRedeemActivationCode(e: React.FormEvent) {
    e.preventDefault();
    setLockError('');
    const code = activationCodeInput.trim().toUpperCase();
    if (!code) {
      setLockError('Enter your one-time Election Day activation code (e.g. PU-XXXX-XXXX).');
      return;
    }
    setActivating(true);
    try {
      const deviceId =
        typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 60) : 'field-pwa';
      const session = await redeemActivationCode(code, deviceId);
      const puId = session.mapping?.puId || 'SIM-00002';
      setLockedPuId(puId);
      localStorage.setItem(LOCKED_PU_KEY, puId);
      setActivationCodeInput('');
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Activation code redemption failed.');
    } finally {
      setActivating(false);
    }
  }

  function handleDemoLock() {
    setLockedPuId('SIM-00002');
    localStorage.setItem(LOCKED_PU_KEY, 'SIM-00002');
  }

  function handleUnlockPu() {
    setLockedPuId(null);
    localStorage.removeItem(LOCKED_PU_KEY);
  }

  async function handleTriage(manualOverride?: CommandChannel) {
    if (!incidentText.trim()) return;
    const output = await runOfflineTriage(incidentText, activePu, manualOverride);
    setResult(output);

    if (mode === 'election' && output.channel !== 'SELF_RESOLVE') {
      const updatedOutbox = [output, ...outbox];
      setOutbox(updatedOutbox);
      localStorage.setItem(OUTBOX_KEY, JSON.stringify(updatedOutbox));
    }
  }

  async function syncOutbox() {
    if (!isOnline) return;
    const updated = [...outbox];
    for (let i = 0; i < updated.length; i++) {
      if (!updated[i].synced) {
        try {
          const res = await fetch(getOperationsEndpoint('/triage'), {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              text: `[SYNCED] ${updated[i].issue_code}: ${updated[i].explanation}`,
              pu_id: lockedPuId || 'SIM-00002',
            }),
          });
          if (res.ok) updated[i] = { ...updated[i], synced: true };
        } catch {}
      }
    }
    setOutbox(updated);
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(updated));
  }

  const filteredGuide = OFFLINE_INEC_GUIDE.filter(
    (g) =>
      g.title.toLowerCase().includes(guideSearch.toLowerCase()) ||
      g.category.toLowerCase().includes(guideSearch.toLowerCase()) ||
      g.signals.some((s) => s.phrase.includes(guideSearch.toLowerCase()))
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-slate-900/95 border-b border-slate-800 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold tracking-tight text-emerald-400">
            PO-Pulse Field Companion
          </h1>
          <p className="text-xs text-slate-400">
            Offline INEC 2026 Manual & Zero-Data 2G SMS Escalation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => {
                setMode('training');
                setResult(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                mode === 'training'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Training Mode
            </button>
            <button
              onClick={() => {
                setMode('election');
                setResult(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                mode === 'election'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Election Day Mode
            </button>
          </div>

          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-700"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400" />
            Ward Dashboard
          </Link>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
              isOnline
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online (RAC)' : 'Offline (2G Ready)'}
          </div>
        </div>
      </header>

      {/* Main Responsive 2-Column Workspace */}
      <div className="max-w-6xl mx-auto px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (7 cols): Provisioning + AI Triage + SMS Output */}
        <div className="lg:col-span-7 space-y-5">
          {/* Training Mode Banner OR Election Day BVAS-Style PU Lock */}
          {mode === 'training' ? (
            <section className="bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3">
              <GraduationCap className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-emerald-300">
                  Pre-Election Training Companion Mode
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Open offline access to the INEC 2026 Polling Unit Guidelines. Ask any operational question (e.g., signing ballots, PO/APO arrangement, PVC rules) without locking to a Polling Unit or sending SMS alerts.
                </p>
              </div>
            </section>
          ) : !lockedPuId ? (
            <section className="bg-slate-900 border border-amber-500/40 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <Lock className="w-4 h-4" />
                Election Day One-Time PU Activation
              </div>
              <p className="text-xs text-slate-400">
                Enter the single-use activation code issued by your Admin or Ward Supervisor to map and lock this device to your Polling Unit.
                {isDemoMode() && (
                  <>
                    {' '}Demo codes: <strong className="text-emerald-300 font-mono">PU-DEMO-0002</strong> or{' '}
                    <strong className="text-emerald-300 font-mono">PU-DEMO-0005</strong>.
                  </>
                )}
              </p>
              <form onSubmit={handleRedeemActivationCode} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={activationCodeInput}
                  onChange={(e) => setActivationCodeInput(e.target.value)}
                  placeholder="Activation Code (e.g. PU-XXXX-XXXX)"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono uppercase text-white"
                />
                <button
                  type="submit"
                  disabled={activating}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                >
                  {activating ? 'Activating...' : 'Activate & Lock PU'}
                </button>
              </form>
              {lockError && <p className="text-xs text-rose-400">{lockError}</p>}
              {isDemoMode() && (
                <button
                  type="button"
                  onClick={handleDemoLock}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-2 rounded-lg border border-slate-700"
                >
                  1-Click Demo Lock (SIM-00002 • Rural / No Internet)
                </button>
              )}
            </section>
          ) : (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    LOCKED TO: {lockedPuId}
                  </span>
                  {activePu && (
                    <span className="text-xs text-slate-400">
                      {activePu.ward} • {activePu.state}
                    </span>
                  )}
                </div>
                <button
                  onClick={handleUnlockPu}
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Re-provision
                </button>
              </div>
              {activePu && (
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-slate-950 rounded-lg p-2.5 border border-slate-800">
                    <div className="text-slate-400">Registered Voters</div>
                    <div className="font-bold text-white text-sm">{activePu.registered_voters}</div>
                  </div>
                  <div className="bg-slate-950 rounded-lg p-2.5 border border-slate-800">
                    <div className="text-slate-400">Baseline Network</div>
                    <div className="font-bold text-amber-300 uppercase text-sm">
                      {activePu.network_coverage}
                    </div>
                  </div>
                  <div className="bg-slate-950 rounded-lg p-2.5 border border-slate-800">
                    <div className="text-slate-400">Distance to LGA HQ</div>
                    <div className="font-bold text-white text-sm">
                      {activePu.distance_to_lga_hq_km} km
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Ask / Triage Box */}
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              {mode === 'training'
                ? 'Ask the Offline INEC 2026 Manual'
                : 'Report Field Issue or Ask INEC Procedure (100% Offline)'}
            </div>
            <textarea
              rows={3}
              value={incidentText}
              onChange={(e) => setIncidentText(e.target.value)}
              placeholder={
                mode === 'training'
                  ? 'e.g. Do I need to sign the ballot paper? / How do we arrange PO and APOs?'
                  : 'e.g. BVAS is very slow and hanging for 5 minutes, should I reboot?'
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white placeholder-slate-500"
            />
            <button
              onClick={() => handleTriage()}
              disabled={mode === 'election' && !lockedPuId}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold py-2.5 rounded-lg text-sm transition"
            >
              {mode === 'training'
                ? 'Search Offline INEC 2026 Guidance'
                : 'Run Offline AI Triage & Build 2G SMS'}
            </button>
          </section>

          {/* Triage Output Card */}
          {result && (
            <section className="bg-slate-900 border border-emerald-500/40 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300">
                  {result.channel === 'SELF_RESOLVE'
                    ? 'INEC SOP — SELF-RESOLVE ON SITE'
                    : `Route: ${result.channel}`}
                </span>
                <span className="text-xs font-semibold text-slate-300">
                  Severity: <strong className="text-amber-300">{result.severity}</strong> • Conf:{' '}
                  {(result.confidence * 100).toFixed(0)}%
                </span>
              </div>

              <p className="text-xs text-slate-200">{result.explanation}</p>

              {/* Abstention Override Buttons (Election Day only) */}
              {mode === 'election' && result.label === 'needs_review' && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="w-4 h-4" />
                    Low Confidence — Confirm Escalation Channel:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleTriage('RATECH')}
                      className="bg-slate-800 hover:bg-slate-700 text-xs font-semibold py-2 rounded border border-slate-600"
                    >
                      Route to RATECH (BVAS)
                    </button>
                    <button
                      onClick={() => handleTriage('SPO')}
                      className="bg-slate-800 hover:bg-slate-700 text-xs font-semibold py-2 rounded border border-slate-600"
                    >
                      Route to SPO (Materials/Conduct)
                    </button>
                  </div>
                </div>
              )}

              {/* Official INEC Steps */}
              <div className="bg-slate-950 rounded-lg p-3.5 border border-slate-800 space-y-1.5">
                <div className="text-xs font-semibold text-emerald-400">
                  Official INEC Procedure / On-Site Steps (Zero Internet):
                </div>
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                  {result.self_fix_steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              {/* 160-Char SMS Packet (Shown ONLY in Election Day mode for RATECH/SPO escalations) */}
              {mode === 'election' && result.channel !== 'SELF_RESOLVE' && (
                <div className="bg-slate-950 rounded-lg p-3.5 border border-slate-700 space-y-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>HMAC-Signed 2G SMS Packet (Send from own or borrowed phone)</span>
                    <span>{result.sms_payload.length}/160 chars</span>
                  </div>
                  <code className="block text-xs font-mono text-emerald-300 break-all bg-slate-900 p-2.5 rounded">
                    {result.sms_payload}
                  </code>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`sms:${GATEWAY_NUMBER}?body=${encodeURIComponent(result.sms_payload)}`}
                      className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2 rounded-lg"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send via 2G SMS
                    </a>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(result.sms_payload);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-2 rounded-lg"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copied ? 'Copied!' : 'Copy SMS'}
                    </button>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                Guardrail: Strictly grounded in INEC 2026 Guidelines. Human review required. Zero voter PII collected.
              </p>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): Offline INEC Manual + Local Outbox */}
        <div className="lg:col-span-5 space-y-5">
          {/* Offline INEC Quick-Reference Manual */}
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Offline INEC 2026 Procedure Manual
            </div>
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              placeholder="Search BVAS, ballot, PVC, arrangement, secrecy..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            />
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredGuide.map((item) => (
                <details
                  key={item.id}
                  className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs"
                >
                  <summary className="font-semibold text-slate-200 cursor-pointer">
                    {item.title}{' '}
                    <span className="text-emerald-400 font-normal">({item.channel})</span>
                  </summary>
                  <ul className="list-disc list-inside text-slate-400 mt-2 space-y-1">
                    {item.self_fix_steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </section>

          {/* Local Outbox Queue (Election Day mode) */}
          {mode === 'election' && outbox.length > 0 && (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Local Device Outbox ({outbox.length} saved)
                </span>
                <button
                  onClick={syncOutbox}
                  disabled={!isOnline}
                  className="flex items-center gap-1 text-xs text-emerald-400 disabled:text-slate-600"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sync to RAC
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {outbox.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs bg-slate-950 px-3 py-2 rounded border border-slate-800"
                  >
                    <span className="font-mono text-slate-300 truncate max-w-[75%]">
                      {item.channel} • {item.issue_code}
                    </span>
                    <span className={item.synced ? 'text-emerald-400' : 'text-amber-400'}>
                      {item.synced ? (
                        <CheckCircle2 className="w-3.5 h-3.5 inline" />
                      ) : (
                        'Queued'
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}