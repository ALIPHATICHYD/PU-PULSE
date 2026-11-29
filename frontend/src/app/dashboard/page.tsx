'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Radio,
  Truck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Smartphone,
  Lock,
  LogOut,
  MapPin,
  Users,
  WifiOff,
} from 'lucide-react';
import {
  getAuthHeaders,
  getOperationsEndpoint,
  getStoredSession,
  isDemoMode,
} from '@/lib/api-client';

interface LogisticsItem {
  id: string;
  pu_id: string;
  lga: string;
  ward: string;
  settlement: string;
  vehicle: string;
  distance_km: number;
  dispatch_hour: number;
  materials_complete: boolean;
  registered_voters: number;
  network_coverage: string;
  label: string;
  confidence: number;
  priority_index: number;
  explanation: string;
}

interface AnomalyItem {
  id: string;
  pu_id: string;
  label: string;
  confidence: number;
  explanation: string;
  benign_explanations: string[];
  metrics: {
    registered_voters: number;
    accredited_voters: number;
    total_cast: number;
  };
}

interface DecodedSmsAlert {
  pu_id: string;
  channel: string;
  severity: string;
  issue_code: string;
  issue_title: string;
  explanation: string;
  benign_explanations: string[];
  pu_context: {
    ward: string;
    lga: string;
    state: string;
    settlement: string;
    registered_voters: number;
    network_coverage: string;
    distance_to_lga_hq_km: number;
  } | null;
  timestamp_utc: string;
  ack_sms: string;
  status: 'OPEN' | 'DISPATCHED';
}

interface WardSession {
  role: 'SPO' | 'RATECH';
  wardCode: string;
}

const SESSION_KEY = 'populse_ward_session_v1';

export default function WardDashboardPage() {
  const [session, setSession] = useState<WardSession | null>(null);
  const [loginRole, setLoginRole] = useState<'SPO' | 'RATECH'>('RATECH');
  const [loginWard, setLoginWard] = useState('Benue L1-W1');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  const [scopeAllWards, setScopeAllWards] = useState(true);
  const [showAllRoles, setShowAllRoles] = useState(false);
  const [activeTab, setActiveTab] = useState<'sms' | 'logistics' | 'anomalies'>('sms');
  const [smsInput, setSmsInput] = useState('');
  const [smsError, setSmsError] = useState('');
  const [alerts, setAlerts] = useState<DecodedSmsAlert[]>([]);

  const [logistics, setLogistics] = useState<LogisticsItem[]>([]);
  const [highRiskCount, setHighRiskCount] = useState(0);

  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [alertsPer1000, setAlertsPer1000] = useState(0);
  const [puFilter, setPuFilter] = useState('');

  useEffect(() => {
    const authSession = getStoredSession();
    if (
      authSession &&
      (authSession.role === 'ADMIN' ||
        authSession.role === 'SUPERVISOR' ||
        authSession.role === 'RATECH')
    ) {
      setSession({
        role: authSession.role === 'RATECH' ? 'RATECH' : 'SPO',
        wardCode: authSession.user?.wardCode || 'Benue L1-W1',
      });
    } else {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        try {
          setSession(JSON.parse(saved));
        } catch {}
      }
    }

    const headers = getAuthHeaders();

    fetch(getOperationsEndpoint('/logistics/predict'), { headers })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.predictions)) {
          setLogistics(d.predictions);
          setHighRiskCount(d.high_delay_risk_count || 0);
        }
      })
      .catch(() => {});

    fetch(getOperationsEndpoint('/anomalies/explain'), { headers })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.flagged)) {
          setAnomalies(d.flagged);
          setAlertsPer1000(d.alerts_per_1000 || 0);
        }
      })
      .catch(() => {});
  }, []);

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    if (!loginWard.trim()) {
      setLoginError('Please enter your assigned Ward Code (e.g. Benue L1-W1).');
      return;
    }
    if (loginPin.trim() !== '2027') {
      setLoginError('Invalid RAC Provisioning PIN. Use demo PIN: 2027');
      return;
    }
    const nextSession: WardSession = { role: loginRole, wardCode: loginWard.trim() };
    setSession(nextSession);
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
  }

  function handleDemoLogin() {
    const demo: WardSession = { role: 'RATECH', wardCode: 'Benue L1-W1' };
    setSession(demo);
    localStorage.setItem(SESSION_KEY, JSON.stringify(demo));
  }

  function handleLogout() {
    setSession(null);
    localStorage.removeItem(SESSION_KEY);
  }

  async function handleIngestSms() {
    setSmsError('');
    if (!smsInput.trim()) return;

    const res = await fetch(getOperationsEndpoint('/sms/ingest'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ sms: smsInput }),
    });
    const data = await res.json();

    if (!res.ok || !data.valid) {
      setSmsError(data.error || 'Invalid HMAC signature or packet format.');
      return;
    }

    setAlerts((prev) => [{ ...data.decoded, status: 'OPEN' }, ...prev]);
    setSmsInput('');
  }

  function markDispatched(idx: number) {
    setAlerts((prev) =>
      prev.map((a, i) => (i === idx ? { ...a, status: 'DISPATCHED' } : a))
    );
  }

  /* ---------- WARD SUPERVISOR LOGIN GATE ---------- */
  if (!session) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-7 space-y-5">
          <div className="flex items-center gap-2 text-emerald-400">
            <Lock className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              RAC Provisioning Gate
            </span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Ward Command Login</h1>
            <p className="text-xs text-slate-400 mt-1">
              Pre-configured Ward access for SPO & RATECH supervisors. Synthetic demo PIN: <strong className="text-emerald-300">2027</strong>.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Supervisor Role</label>
              <div className="grid grid-cols-2 gap-2">
                {(['RATECH', 'SPO'] as const).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setLoginRole(r)}
                    className={`py-2 rounded-lg text-xs font-semibold border ${
                      loginRole === r
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Assigned Ward Code</label>
              <input
                type="text"
                value={loginWard}
                onChange={(e) => setLoginWard(e.target.value)}
                placeholder="e.g. Benue L1-W1"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">RAC Provisioning PIN</label>
              <input
                type="password"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                placeholder="Enter 2027"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            {loginError && <p className="text-xs text-rose-400">{loginError}</p>}

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-lg text-sm"
            >
              Unlock Ward Dashboard
            </button>
          </form>

          <button
            onClick={handleDemoLogin}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-2.5 rounded-lg border border-slate-700"
          >
            1-Click Demo Login (RATECH • Benue L1-W1)
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <Link href="/login" className="text-emerald-400 hover:underline">
              Training Mode Email Login →
            </Link>
            <span className="uppercase font-semibold text-slate-500">
              {isDemoMode() ? 'Demo Mode' : 'Live Backend'}
            </span>
          </div>
        </div>
      </main>
    );
  }

  const visibleAlerts = showAllRoles
    ? alerts
    : alerts.filter((a) => a.channel === session.role || a.channel === 'NEEDS_REVIEW');

  const scopedLogistics = scopeAllWards
    ? logistics
    : logistics.filter((item) => item.ward.toLowerCase() === session.wardCode.toLowerCase());

  const filteredLogistics = scopedLogistics.filter(
    (item) =>
      item.pu_id.toLowerCase().includes(puFilter.toLowerCase()) ||
      item.ward.toLowerCase().includes(puFilter.toLowerCase()) ||
      item.lga.toLowerCase().includes(puFilter.toLowerCase())
  );

  const filteredAnomalies = anomalies.filter(
    (a) =>
      a.pu_id.toLowerCase().includes(puFilter.toLowerCase()) ||
      a.label.toLowerCase().includes(puFilter.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-emerald-400">
              PO-Pulse Ward / RAC Command
            </h1>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {session.role} • {session.wardCode}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            SPO & RATECH Decision Support • Track 2C Logistics & Track 2D Anomaly Oversight
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScopeAllWards(!scopeAllWards)}
            className="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
          >
            Scope: {scopeAllWards ? 'All Wards (LGA View)' : `My Ward (${session.wardCode})`}
          </button>
          <Link
            href="/field"
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-700"
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            Field PWA
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1 bg-slate-950 hover:bg-slate-800 text-xs text-slate-400 px-3 py-2 rounded-lg border border-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch Ward
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 pt-6 space-y-6">
        {/* KPI Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Verified 2G SMS Field Alerts</div>
            <div className="text-2xl font-bold text-white mt-1">{alerts.length}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">High Delay-Risk Units (Track 2C)</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{highRiskCount}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Anomaly Flags / 1,000 Records (Track 2D)</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {alertsPer1000}{' '}
              <span className="text-xs font-normal text-slate-400">({anomalies.length} total)</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('sms')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
              activeTab === 'sms' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400'
            }`}
          >
            <Radio className="w-4 h-4" /> 2G SMS Triage Queue
          </button>
          <button
            onClick={() => setActiveTab('logistics')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
              activeTab === 'logistics' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400'
            }`}
          >
            <Truck className="w-4 h-4" /> Track 2C: Logistics Risk
          </button>
          <button
            onClick={() => setActiveTab('anomalies')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
              activeTab === 'anomalies' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> Track 2D: Anomaly Explainer
          </button>
        </div>

        {/* TAB 1: 2G SMS Gateway Simulator */}
        {activeTab === 'sms' && (
          <section className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="text-sm font-semibold text-white">
                Ingest & Verify 160-Character 2G SMS Packet
              </div>
              <p className="text-xs text-slate-400">
                Paste any HMAC-signed SMS string generated by `/field`. PO-Pulse verifies the cryptographic tag and enriches it with the INEC issue explanation, Polling Unit voter impact, and benign checks.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={smsInput}
                  onChange={(e) => setSmsInput(e.target.value)}
                  placeholder="POP|SIM-00002|RATECH|C|BVAS_HANG_LAG|..."
                  className="flex-1 min-w-[260px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300"
                />
                <button
                  onClick={handleIngestSms}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                >
                  Verify & Decode SMS
                </button>
              </div>
              {smsError && <p className="text-xs text-rose-400">{smsError}</p>}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Showing <strong className="text-white">{visibleAlerts.length}</strong> of {alerts.length} alerts ({showAllRoles ? 'All Roles' : `${session.role} Queue Only`})
              </span>
              <button
                onClick={() => setShowAllRoles(!showAllRoles)}
                className="text-emerald-400 hover:underline font-semibold"
              >
                {showAllRoles ? `Filter to ${session.role} Only` : 'Show Both RATECH & SPO'}
              </button>
            </div>

            {visibleAlerts.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-900/50 border border-slate-800 rounded-xl p-6 text-center">
                No incoming 2G SMS alerts for {session.role} yet. Generate one in `/field`, click Copy SMS, and paste it above.
              </div>
            ) : (
              <div className="space-y-4">
                {visibleAlerts.map((a, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-900 border border-emerald-500/30 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            {a.channel}
                          </span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            {a.severity}
                          </span>
                          <span className="text-sm font-mono font-bold text-white">{a.pu_id}</span>
                          <span className="text-xs text-slate-400 font-mono">{a.issue_code}</span>
                        </div>
                        <h3 className="text-sm font-bold text-white pt-1">{a.issue_title}</h3>
                        <p className="text-xs text-slate-300">{a.explanation}</p>
                      </div>

                      <button
                        onClick={() => markDispatched(idx)}
                        disabled={a.status === 'DISPATCHED'}
                        className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-emerald-400 shrink-0"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {a.status === 'DISPATCHED' ? 'ACK Sent to Field' : 'Dispatch & Send ACK SMS'}
                      </button>
                    </div>

                    {/* Enriched PU Context */}
                    {a.pu_context && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-slate-950 p-3 rounded-lg border border-slate-800">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {a.pu_context.ward} ({a.pu_context.settlement}, {a.pu_context.distance_to_lga_hq_km} km)
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Users className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            <strong>{a.pu_context.registered_voters}</strong> Registered Voters
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-amber-300">
                          <WifiOff className="w-3.5 h-3.5" />
                          <span>Network: {a.pu_context.network_coverage.toUpperCase()}</span>
                        </div>
                      </div>
                    )}

                    {/* Benign Explanations */}
                    <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 text-xs">
                      <div className="font-semibold text-emerald-400 mb-1">
                        Possible Benign Causes to Verify (Human Review Required):
                      </div>
                      <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                        {a.benign_explanations.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="text-xs text-slate-400 font-mono">
                      1-Tap Return 2G SMS: <span className="text-emerald-300">{a.ack_sms}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {(activeTab === 'logistics' || activeTab === 'anomalies') && (
          <input
            type="text"
            value={puFilter}
            onChange={(e) => setPuFilter(e.target.value)}
            placeholder="Filter by PU ID (e.g. SIM-00002), Ward, LGA, or anomaly type..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
          />
        )}

        {/* TAB 2: Track 2C Logistics Delay Predictor */}
        {activeTab === 'logistics' && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-3">PU ID & Ward</th>
                    <th className="p-3">Voters</th>
                    <th className="p-3">Route / Vehicle</th>
                    <th className="p-3">Risk & Conf</th>
                    <th className="p-3">Plain-Language Explanation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredLogistics.slice(0, 25).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/40">
                      <td className="p-3">
                        <div className="font-mono font-bold text-white">{item.pu_id}</div>
                        <div className="text-slate-400">{item.ward}</div>
                      </td>
                      <td className="p-3 font-semibold">{item.registered_voters}</td>
                      <td className="p-3">
                        {item.distance_km} km • {item.vehicle} ({item.settlement})
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            item.label === 'high_delay_risk'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {(item.confidence * 100).toFixed(0)}%
                        </span>
                      </td>
                      <td className="p-3 text-slate-300">{item.explanation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: Track 2D Anomaly Explainer */}
        {activeTab === 'anomalies' && (
          <section className="space-y-3">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Responsible AI Guardrail: Every flag below requires human review (`human_review_required: true`). Benign explanations are always shown; this tool never accuses fraud or declares results.
            </div>
            {filteredAnomalies.slice(0, 25).map((a) => (
              <div
                key={a.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-white text-sm">{a.pu_id}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                      {a.label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Confidence: {(a.confidence * 100).toFixed(0)}% • Human Review Required
                  </span>
                </div>
                <p className="text-xs text-slate-200">{a.explanation}</p>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs">
                  <div className="font-semibold text-emerald-400 mb-1">
                    Possible Benign Explanations to Check First:
                  </div>
                  <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                    {a.benign_explanations.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}