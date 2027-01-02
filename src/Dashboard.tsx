import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Trophy,
  Users,
  Settings,
  Radio,
  Plus,
  Copy,
  ExternalLink,
  Search,
  LogOut,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL || 'https://xcyfhwbiddmdvtforxqr.supabase.co';
const SUPABASE_KEY =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Np_QUou5I7avDwliD-6VaA_PTlNdcXm';

function sbHeaders(token?: string): Record<string, string> {
  const h: Record<string, string> = {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json',
  };
  if (token) h.Authorization = `Bearer ${token}`;
  else if (!SUPABASE_KEY.startsWith('sb_publishable_')) h.Authorization = `Bearer ${SUPABASE_KEY}`;
  return h;
}

export function LoginPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Lucknow');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'Organizer / Scorer' | 'Player'>('Organizer / Scorer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const nextPath = new URLSearchParams(window.location.search).get('next') || '/dashboard';

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return setError('Enter a valid email address.');
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({ email: email.trim(), create_user: true }),
      });
      if (!res.ok) throw new Error('Could not send OTP');
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 6) return setError('Enter the 6-digit OTP.');
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({ email: email.trim(), token: otp.trim(), type: 'email' }),
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) throw new Error(data.error_description || 'Invalid OTP');
      localStorage.setItem('cricsric_token', data.access_token);
      localStorage.setItem('cricsric_email', email.trim());
      if (data.user?.id) localStorage.setItem('cricsric_uid', data.user.id);

      // Check if profile already exists
      const profRes = await fetch(
        `${SUPABASE_URL}/rest/v1/profiles?id=eq.${data.user?.id}&select=id,name,city`,
        { headers: sbHeaders(data.access_token) }
      );
      const profRows = profRes.ok ? await profRes.json() : [];
      if (Array.isArray(profRows) && profRows.length > 0 && profRows[0].name) {
        onNavigate(nextPath);
      } else {
        setNeedsOnboarding(true);
      }
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  const saveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !city.trim() || !phone.trim()) {
      return setError('Full Name, City, and Mobile Number are required.');
    }
    setBusy(true);
    setError('');
    try {
      const token = localStorage.getItem('cricsric_token') || undefined;
      const uid = localStorage.getItem('cricsric_uid');
      const username = fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'organizer';
      const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
        method: 'POST',
        headers: { ...sbHeaders(token), Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          ...(uid ? { id: uid } : {}),
          name: fullName.trim(),
          username,
          city: city.trim(),
          phone: phone.trim(),
          email: email.trim(),
        }),
      });
      if (!res.ok) throw new Error('Could not save profile');
      onNavigate(nextPath);
    } catch (err: any) {
      setError(err.message || 'Failed to save details');
    } finally {
      setBusy(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 12,
    border: '1px solid #E5E7EB',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
  };

  const btnStyle: React.CSSProperties = {
    width: '100%',
    padding: '13px 16px',
    borderRadius: 12,
    background: '#E50914',
    color: '#FFFFFF',
    fontWeight: 700,
    fontSize: 14,
    border: 'none',
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F8F9FA',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#FFFFFF',
          borderRadius: 20,
          border: '1px solid #E5E7EB',
          padding: 32,
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
        }}
      >
        <button
          onClick={() => onNavigate('/')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: '#6B7280',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            marginBottom: 20,
          }}
        >
          <ArrowLeft size={15} /> Back to CricSric
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ width: 9, height: 9, borderRadius: 999, background: '#E50914' }} />
          <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: '-0.5px', color: '#111111' }}>cricsric</span>
        </div>

        {needsOnboarding ? (
          <>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111111', margin: '0 0 4px' }}>
              Organizer / Scorer Setup
            </h1>
            <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 20px' }}>
              Complete your details to open your dashboard.
            </p>
            <form onSubmit={saveOnboarding} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                style={inputStyle}
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number *"
                style={inputStyle}
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City (e.g., Lucknow) *"
                style={inputStyle}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                {(['Organizer / Scorer', 'Player'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: role === r ? '1px solid #E50914' : '1px solid #E5E7EB',
                      background: role === r ? '#E50914' : '#FFFFFF',
                      color: role === r ? '#FFFFFF' : '#374151',
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
              {error && <p style={{ fontSize: 12, fontWeight: 600, color: '#E50914', margin: 0 }}>{error}</p>}
              <button type="submit" disabled={busy} style={btnStyle}>
                {busy ? 'Saving...' : 'Continue to Dashboard →'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111111', margin: '0 0 4px' }}>
              {sent ? 'Enter 6-digit OTP' : 'Organizer & Scorer Sign In'}
            </h1>
            <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 20px' }}>
              {sent ? `We sent a code to ${email}` : 'Sign in with Email & OTP to access your dashboard.'}
            </p>

            <form onSubmit={sent ? verifyOtp : sendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="email"
                value={email}
                disabled={sent}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={inputStyle}
              />
              {sent && (
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP"
                  style={{ ...inputStyle, letterSpacing: '0.2em', fontWeight: 700 }}
                />
              )}
              {error && <p style={{ fontSize: 12, fontWeight: 600, color: '#E50914', margin: 0 }}>{error}</p>}
              <button type="submit" disabled={busy} style={btnStyle}>
                {busy ? 'Please wait...' : sent ? 'Verify & Continue' : 'Send OTP'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function DashboardShell({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: (path: string) => void;
}) {
  const [matches, setMatches] = useState<any[]>([]);
  const [filter, setFilter] = useState<'All' | 'Live' | 'Upcoming' | 'Completed'>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`${SUPABASE_URL}/rest/v1/matches?select=*&order=updated_at.desc&limit=25`, {
      headers: sbHeaders(),
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setMatches(d))
      .catch(() => {});
  }, [pathname]);

  const activeMatch = matches.find((m) =>
    ['DRAFT', 'TOSS_PENDING', 'INNINGS_1_READY', 'LIVE_1', 'INNINGS_BREAK', 'LIVE_2', 'PAUSED', 'SUPER_OVER_LIVE'].includes(
      m.status
    )
  );

  const filteredMatches = matches.filter((m) => {
    if (filter === 'Live' && !['LIVE_1', 'LIVE_2', 'SUPER_OVER_LIVE'].includes(m.status)) return false;
    if (filter === 'Upcoming' && !['DRAFT', 'SCHEDULED', 'TOSS_PENDING'].includes(m.status)) return false;
    if (filter === 'Completed' && m.status !== 'COMPLETED') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const title = `${m.live_snapshot?.team_a_name || ''} ${m.live_snapshot?.team_b_name || ''} ${m.ground_name || ''}`.toLowerCase();
      if (!title.includes(q)) return false;
    }
    return true;
  });

  const navItems = [
    { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { path: '/dashboard/matches', label: 'Matches', icon: Radio },
    { path: '/dashboard/tournaments', label: 'Tournaments', icon: Trophy },
    { path: '/dashboard/teams', label: 'Teams', icon: Users },
    { path: '/dashboard/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col md:flex-row" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Left Sidebar (Desktop) */}
      <aside className="hidden md:flex w-60 bg-white border-r border-gray-200 flex-col p-4">
        <button onClick={() => onNavigate('/')} className="flex items-center gap-2 px-2 py-3 mb-4">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E50914]" />
          <span className="text-xl font-black tracking-tight text-gray-900">cricsric</span>
        </button>
        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => onNavigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active ? 'bg-red-50 text-[#E50914]' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <button
          onClick={() => {
            localStorage.removeItem('cricsric_token');
            onNavigate('/login');
          }}
          className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-gray-500 hover:text-[#E50914]"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col pb-20 md:pb-8">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 px-4 md:px-8 py-3 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search matches, teams, grounds..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-gray-100 text-sm focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Synced
            </span>
          </div>
        </header>

        <main className="p-4 md:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Priority Resume Scoring Card */}
          {activeMatch && (
            <div className="bg-[#111111] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E50914] text-[10px] font-bold uppercase tracking-wider mb-2">
                  {activeMatch.status}
                </span>
                <h2 className="text-2xl font-extrabold" style={{ fontFamily: '"Barlow Condensed", sans-serif' }}>
                  {activeMatch.live_snapshot?.team_a_name || 'Team A'} vs{' '}
                  {activeMatch.live_snapshot?.team_b_name || 'Team B'}
                </h2>
                <p className="text-sm text-gray-400">
                  {activeMatch.live_snapshot?.score_a || 'Ready to score'} · {activeMatch.ground_name}
                </p>
              </div>
              <button
                onClick={() => onNavigate(`/score/${activeMatch.id}`)}
                className="px-5 py-3 rounded-xl bg-[#E50914] text-white font-bold text-sm hover:bg-red-700 transition whitespace-nowrap"
              >
                Open Scoring Pad →
              </button>
            </div>
          )}

          {/* Quick Create Action Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={() => onNavigate('/dashboard/matches/new')}
              className="bg-white border border-gray-200 rounded-2xl p-5 text-left hover:border-[#E50914] transition"
            >
              <div className="w-9 h-9 rounded-xl bg-red-50 text-[#E50914] flex items-center justify-center mb-3">
                <Plus className="w-5 h-5" />
              </div>
              <div className="font-bold text-gray-900">+ Start Match</div>
              <div className="text-xs text-gray-500 mt-0.5">Individual or Tournament match</div>
            </button>
            <button
              onClick={() => onNavigate('/dashboard/tournaments/new')}
              className="bg-white border border-gray-200 rounded-2xl p-5 text-left hover:border-[#E50914] transition"
            >
              <div className="w-9 h-9 rounded-xl bg-red-50 text-[#E50914] flex items-center justify-center mb-3">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="font-bold text-gray-900">+ Create Tournament</div>
              <div className="text-xs text-gray-500 mt-0.5">League, Knockout, or Custom</div>
            </button>
            <button
              onClick={() => onNavigate('/dashboard/teams/new')}
              className="bg-white border border-gray-200 rounded-2xl p-5 text-left hover:border-[#E50914] transition"
            >
              <div className="w-9 h-9 rounded-xl bg-red-50 text-[#E50914] flex items-center justify-center mb-3">
                <Users className="w-5 h-5" />
              </div>
              <div className="font-bold text-gray-900">+ Create Team</div>
              <div className="text-xs text-gray-500 mt-0.5">Quick roster & invite link</div>
            </button>
          </div>

          {/* Active & Recent Matches */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-extrabold text-gray-900">Active & Recent Matches</h3>
              <div className="flex gap-2">
                {(['All', 'Live', 'Upcoming', 'Completed'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                      filter === f
                        ? 'bg-[#E50914] text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredMatches.length === 0 ? (
              <p className="text-sm text-gray-500 py-6 text-center">No matches found.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredMatches.map((m) => (
                  <div key={m.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-[10px] font-bold text-gray-700">
                          {m.status}
                        </span>
                        <span className="font-bold text-gray-900 text-sm">
                          {m.live_snapshot?.team_a_name || 'Team A'} vs{' '}
                          {m.live_snapshot?.team_b_name || 'Team B'}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {m.ground_name} · {m.city}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onNavigate(`/score/${m.id}`)}
                        className="px-3 py-1.5 rounded-lg bg-[#E50914] text-white text-xs font-bold"
                      >
                        Score
                      </button>
                      <button
                        onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/m/${m.id}`)}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900"
                        title="Copy Live Link"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onNavigate(`/m/${m.id}`)}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900"
                        title="View Scorecard"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Bottom Nav (Mobile Web) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 flex justify-around py-2">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => onNavigate(item.path)}
              className={`flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
                active ? 'text-[#E50914]' : 'text-gray-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function ScorePadPage({
  matchId,
  onNavigate,
}: {
  matchId: string;
  onNavigate: (path: string) => void;
}) {
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);

  const overs = `${Math.floor(balls / 6)}.${balls % 6}`;

  const record = async (r: number, isLegal = true, isWicket = false) => {
    const nextRuns = runs + r;
    const nextWickets = wickets + (isWicket ? 1 : 0);
    const nextBalls = balls + (isLegal ? 1 : 0);
    setRuns(nextRuns);
    setWickets(nextWickets);
    setBalls(nextBalls);
    const nextOvers = `${Math.floor(nextBalls / 6)}.${nextBalls % 6}`;
    await fetch(`${SUPABASE_URL}/rest/v1/matches?id=eq.${matchId}`, {
      method: 'PATCH',
      headers: sbHeaders(),
      body: JSON.stringify({
        status: 'LIVE_1',
        live_snapshot: { score_a: `${nextRuns}/${nextWickets} (${nextOvers})` },
      }),
    }).catch(() => {});
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] p-4 max-w-md mx-auto flex flex-col" style={{ fontFamily: 'Inter, sans-serif' }}>
      <button
        onClick={() => onNavigate('/dashboard')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Dashboard
      </button>
      <div className="bg-white border border-gray-200 rounded-2xl p-6 text-center mb-6">
        <div
          className="text-5xl font-extrabold text-gray-900"
          style={{ fontFamily: '"Barlow Condensed", sans-serif', fontVariantNumeric: 'tabular-nums' }}
        >
          {runs}/{wickets}
        </div>
        <div className="text-sm font-semibold text-gray-500 mt-1">Overs: {overs}</div>
      </div>
      <div className="grid grid-cols-3 gap-3 mt-auto">
        {[0, 1, 2, 3, 4, 6].map((r) => (
          <button
            key={r}
            onClick={() => record(r)}
            className="py-4 rounded-xl bg-white border border-gray-200 font-extrabold text-xl hover:border-[#E50914]"
          >
            {r}
          </button>
        ))}
        <button onClick={() => record(1, false)} className="py-4 rounded-xl bg-amber-50 text-amber-700 font-bold">
          WD
        </button>
        <button onClick={() => record(1, false)} className="py-4 rounded-xl bg-amber-50 text-amber-700 font-bold">
          NB
        </button>
        <button onClick={() => record(0, true, true)} className="py-4 rounded-xl bg-[#E50914] text-white font-extrabold">
          OUT
        </button>
      </div>
    </div>
  );
}
