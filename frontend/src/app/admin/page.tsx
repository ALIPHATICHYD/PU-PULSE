'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  UserPlus,
  Users,
  KeyRound,
  LogOut,
  Copy,
  Check,
  Trash2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import {
  ActivationCodeRecord,
  AuthSession,
  AuthUser,
  clearStoredSession,
  createActivationCode,
  createInvite,
  demoQuickLogin,
  getStoredSession,
  InviteRecord,
  isDemoMode,
  listActivationCodes,
  listInvites,
  listUsers,
  revokeActivationCode,
  revokeInvite,
  updateUserRole,
  updateUserStatus,
  UserRole,
} from '@/lib/api-client';

export default function AdminConsolePage() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'invites' | 'users' | 'codes'>('invites');

  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [codes, setCodes] = useState<ActivationCodeRecord[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Invite form
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invRole, setInvRole] = useState<UserRole>('RATECH');
  const [invWard, setInvWard] = useState('Benue L1-W1');
  const [invPu, setInvPu] = useState('');
  const [lastInviteLink, setLastInviteLink] = useState('');

  // Activation code form
  const [codePuId, setCodePuId] = useState('SIM-00002');
  const [codeWard, setCodeWard] = useState('Benue L1-W1');
  const [codeLabel, setCodeLabel] = useState('');
  const [codeEmail, setCodeEmail] = useState('');
  const [lastPlainCode, setLastPlainCode] = useState('');
  const [copiedText, setCopiedText] = useState('');

  async function refreshAll() {
    try {
      const [invList, userList, codeList] = await Promise.all([
        listInvites(),
        listUsers(),
        listActivationCodes(),
      ]);
      setInvites(invList);
      setUsers(userList);
      setCodes(codeList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    }
  }

  useEffect(() => {
    const stored = getStoredSession();
    setSession(stored);
    setReady(true);
    if (stored?.role === 'ADMIN') {
      refreshAll();
    }
  }, []);

  async function handleCreateInvite(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLastInviteLink('');
    try {
      const res = await createInvite({
        email: invEmail,
        fullName: invName || undefined,
        role: invRole,
        wardCode: invWard || undefined,
        assignedPuId: invPu || undefined,
      });
      setNotice(`Invitation issued for ${res.invitation.email} (${res.emailProvider}).`);
      if (res.inviteLink) setLastInviteLink(res.inviteLink);
      setInvEmail('');
      setInvName('');
      setInvPu('');
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation.');
    }
  }

  async function handleCreateCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLastPlainCode('');
    try {
      const res = await createActivationCode({
        puId: codePuId,
        wardCode: codeWard,
        agentLabel: codeLabel || undefined,
        recipientEmail: codeEmail || undefined,
      });
      setLastPlainCode(res.activationCode);
      setNotice(`One-time Election Day code created for ${res.record.puId}. Save it now — it is shown only once.`);
      setCodeLabel('');
      setCodeEmail('');
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate activation code.');
    }
  }

  function handleCopy(text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(''), 2000);
  }

  function handleLogout() {
    clearStoredSession();
    setSession(null);
  }

  function handleDemoAdmin() {
    const s = demoQuickLogin('ADMIN');
    setSession(s);
    refreshAll();
  }

  if (!ready) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Loading Admin Console...
      </main>
    );
  }

  if (!session || session.role !== 'ADMIN') {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-7 space-y-5">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </Link>
          <div className="flex items-center gap-2 text-sky-400">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">RBAC Protected</span>
          </div>
          <h1 className="text-xl font-bold text-white">Admin Access Required</h1>
          <p className="text-xs text-slate-400">
            Only users with the <strong className="text-white">ADMIN</strong> role can invite users, manage roles, and oversee all Polling Unit activation codes.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href="/login"
              className="text-center bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-lg text-sm transition"
            >
              Sign In as Admin
            </Link>
            {isDemoMode() && (
              <button
                type="button"
                onClick={handleDemoAdmin}
                className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold py-2.5 rounded-lg text-sm transition"
              >
                <Sparkles className="w-4 h-4" />
                Enter as Demo Admin
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
              <h1 className="text-lg font-bold text-white">PO-Pulse Admin &amp; RBAC Console</h1>
              <span
                className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
                  isDemoMode()
                    ? 'bg-amber-950/60 text-amber-300 border-amber-700'
                    : 'bg-emerald-950/60 text-emerald-300 border-emerald-700'
                }`}
              >
                {isDemoMode() ? 'Demo Mode' : 'Live MongoDB'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Signed in as {session.user?.email || 'Admin'} • Role: ADMIN
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700"
            >
              Ward Dashboard
            </Link>
            <Link
              href="/field"
              className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700"
            >
              Field PWA
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-xs bg-slate-900 hover:bg-slate-800 text-rose-300 px-3 py-1.5 rounded-lg border border-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </header>

        {/* Alerts */}
        {error && (
          <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800 rounded-xl p-3">
            {error}
          </div>
        )}
        {notice && (
          <div className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-800 rounded-xl p-3 space-y-2">
            <div>{notice}</div>
            {lastInviteLink && (
              <div className="flex items-center gap-2 bg-slate-950 p-2 rounded-lg border border-slate-800">
                <code className="text-[11px] text-sky-300 truncate flex-1">{lastInviteLink}</code>
                <button
                  type="button"
                  onClick={() => handleCopy(lastInviteLink)}
                  className="text-[11px] bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded inline-flex items-center gap-1"
                >
                  {copiedText === lastInviteLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  Copy Link
                </button>
              </div>
            )}
            {lastPlainCode && (
              <div className="flex items-center justify-between gap-2 bg-slate-950 p-2.5 rounded-lg border border-emerald-700">
                <span className="font-mono text-base font-bold tracking-widest text-emerald-400">
                  {lastPlainCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(lastPlainCode)}
                  className="text-xs bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1 rounded inline-flex items-center gap-1"
                >
                  {copiedText === lastPlainCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Code
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('invites')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'invites'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Invite Users ({invites.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'users'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Users className="w-4 h-4" /> Users &amp; Roles ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('codes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'codes'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <KeyRound className="w-4 h-4" /> Election Day Codes ({codes.length})
          </button>
        </div>

        {/* TAB 1: INVITES */}
        {activeTab === 'invites' && (
          <div className="grid md:grid-cols-5 gap-6">
            <form
              onSubmit={handleCreateInvite}
              className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 h-fit"
            >
              <h2 className="text-sm font-bold text-white">Invite New Official (Brevo)</h2>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  placeholder="official@inec.demo"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="e.g. Musa Ibrahim"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">RBAC Role *</label>
                <select
                  value={invRole}
                  onChange={(e) => setInvRole(e.target.value as UserRole)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="RATECH">RATECH</option>
                  <option value="SUPERVISOR">SUPERVISOR (SPO)</option>
                  <option value="POLLING_AGENT">POLLING_AGENT (PO / APO)</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Ward Code</label>
                  <input
                    type="text"
                    value={invWard}
                    onChange={(e) => setInvWard(e.target.value)}
                    placeholder="Benue L1-W1"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Assigned PU</label>
                  <input
                    type="text"
                    value={invPu}
                    onChange={(e) => setInvPu(e.target.value)}
                    placeholder="SIM-00002"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 rounded-lg text-xs transition"
              >
                Send Invitation Email
              </button>
            </form>

            <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-white">Recent Invitations</h2>
              {invites.length === 0 ? (
                <p className="text-xs text-slate-500">No invitations sent yet.</p>
              ) : (
                <div className="space-y-2">
                  {invites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{inv.email}</div>
                        <div className="text-[11px] text-slate-400">
                          {inv.role} {inv.wardCode ? `• ${inv.wardCode}` : ''} •{' '}
                          <span className="text-emerald-400">{inv.status}</span>
                        </div>
                      </div>
                      {inv.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await revokeInvite(inv.id);
                            await refreshAll();
                          }}
                          className="text-rose-400 hover:text-rose-300 p-1.5 rounded bg-slate-900 border border-slate-800"
                          title="Revoke invite"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: USERS */}
        {activeTab === 'users' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 overflow-x-auto">
            <h2 className="text-sm font-bold text-white">Registered Users &amp; RBAC Roles</h2>
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Name / Email</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Ward / PU</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-white">{u.fullName}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          await updateUserRole(u.id, e.target.value as UserRole, u.wardCode);
                          await refreshAll();
                        }}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPERVISOR">SUPERVISOR</option>
                        <option value="RATECH">RATECH</option>
                        <option value="POLLING_AGENT">POLLING_AGENT</option>
                      </select>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300">
                      {u.wardCode || '—'} {u.assignedPuId ? `/ ${u.assignedPuId}` : ''}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          u.status === 'ACTIVE'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateUserStatus(
                            u.id,
                            u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
                          );
                          await refreshAll();
                        }}
                        className="text-[11px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: ELECTION DAY ACTIVATION CODES */}
        {activeTab === 'codes' && (
          <div className="grid md:grid-cols-5 gap-6">
            <form
              onSubmit={handleCreateCode}
              className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 h-fit"
            >
              <h2 className="text-sm font-bold text-white">Generate One-Time PU Activation Code</h2>
              <p className="text-[11px] text-slate-400">
                Single-use Election Day code that maps and locks a Polling Agent&apos;s device to a specific Polling Unit.
              </p>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Polling Unit ID *</label>
                <input
                  type="text"
                  required
                  value={codePuId}
                  onChange={(e) => setCodePuId(e.target.value)}
                  placeholder="SIM-00002"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white uppercase"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ward Code *</label>
                <input
                  type="text"
                  required
                  value={codeWard}
                  onChange={(e) => setCodeWard(e.target.value)}
                  placeholder="Benue L1-W1"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Agent Label (optional)</label>
                <input
                  type="text"
                  value={codeLabel}
                  onChange={(e) => setCodeLabel(e.target.value)}
                  placeholder="e.g. PO Chinedu"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Email Code via Brevo (optional)</label>
                <input
                  type="email"
                  value={codeEmail}
                  onChange={(e) => setCodeEmail(e.target.value)}
                  placeholder="agent@inec.demo"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 rounded-lg text-xs transition"
              >
                Generate One-Time Code
              </button>
            </form>

            <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-white">Issued Activation Codes</h2>
              <div className="space-y-2">
                {codes.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-white">
                        {c.codeHint}{' '}
                        <span className="text-emerald-400 ml-1">→ {c.puId}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {c.wardCode} {c.agentLabel ? `• ${c.agentLabel}` : ''} • Status:{' '}
                        <strong className="text-slate-200">{c.status}</strong>
                      </div>
                    </div>
                    {c.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await revokeActivationCode(c.id);
                          await refreshAll();
                        }}
                        className="text-rose-400 hover:text-rose-300 p-1.5 rounded bg-slate-900 border border-slate-800"
                        title="Revoke unused code"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
