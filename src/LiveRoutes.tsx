import React, { useEffect, useState } from 'react';
import { Smartphone, Trophy, Users, Radio } from 'lucide-react';

const SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL || 'https://xcyfhwbiddmdvtforxqr.supabase.co';
const SUPABASE_KEY =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Np_QUou5I7avDwliD-6VaA_PTlNdcXm';

async function querySupabase(path: string) {
  const headers: Record<string, string> = { apikey: SUPABASE_KEY };
  if (!SUPABASE_KEY.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
  if (!res.ok) return null;
  return res.json();
}

function formatOvers(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export const LiveMatchPage: React.FC<{ matchId: string; mode: 'viewer' | 'overlay' | 'stadium' }> = ({
  matchId,
  mode,
}) => {
  const [match, setMatch] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      const data = await querySupabase(`matches?id=eq.${encodeURIComponent(matchId)}&select=*`);
      if (Array.isArray(data) && data[0]) setMatch(data[0]);
    };
    load();
    const timer = setInterval(load, 2500);
    return () => clearInterval(timer);
  }, [matchId]);

  const title = match?.title || 'CricSric Live Match';
  const score = match?.score_state || {};
  const runs = score.runs ?? 0;
  const wickets = score.wickets ?? 0;
  const balls = score.balls ?? 0;
  const teamCode = (title.split(' vs ')[0] || 'TMA').slice(0, 3).toUpperCase();

  if (mode === 'overlay') {
    return (
      <div style={{ minHeight: '100vh', background: 'transparent', display: 'flex', alignItems: 'flex-end', padding: 24 }}>
        <div
          style={{
            background: 'rgba(9, 9, 11, 0.92)',
            border: '2px solid #E03B32',
            borderRadius: 16,
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            color: '#09090B',
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#E03B32', letterSpacing: 1 }}>● LIVE</div>
            <div style={{ fontSize: 18, fontWeight: 900 }}>{title}</div>
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#E03B32' }}>
            {teamCode} {runs}/{wickets}
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#52525B' }}>({formatOvers(balls)} ov)</div>
        </div>
      </div>
    );
  }

  if (mode === 'stadium') {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#F8FAFC',
          color: '#09090B',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 900, color: '#E03B32', letterSpacing: 2, marginBottom: 12 }}>
          ● LIVE STADIUM SCOREBOARD
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 900, marginBottom: 24 }}>{title}</h1>
        <div style={{ fontSize: 'clamp(64px, 12vw, 120px)', fontWeight: 900, color: '#E03B32', lineHeight: 1 }}>
          {runs}/{wickets}
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#52525B', marginTop: 16 }}>
          {teamCode} • {formatOvers(balls)} Overs
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', padding: '48px 24px' }}>
      <div style={{ maxWidth: 520, margin: '0 auto', background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 24, padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#E03B32' }}>
            <Radio size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> LIVE MATCH
          </span>
          <span style={{ fontSize: 12, color: '#52525B' }}>{match?.format || 'T20'}</span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 900, marginBottom: 16 }}>{title}</h1>
        <div style={{ fontSize: 44, fontWeight: 900, color: '#E03B32' }}>
          {teamCode} {runs}/{wickets}
        </div>
        <div style={{ fontSize: 15, color: '#52525B', marginBottom: 28 }}>
          {formatOvers(balls)} overs • {match?.venue || 'Local Ground'}
        </div>
        <a
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            background: '#E03B32',
            color: '#FFFFFF',
            padding: '14px 20px',
            borderRadius: 14,
            fontWeight: 800,
          }}
        >
          <Smartphone size={18} /> Open in CricSric App
        </a>
      </div>
    </div>
  );
};

export const FallbackEntityPage: React.FC<{ kind: 'tournament' | 'team' | 'player'; id: string }> = ({ kind, id }) => {
  const Icon = kind === 'tournament' ? Trophy : Users;
  const label = kind === 'tournament' ? 'Tournament' : kind === 'team' ? 'Join Team' : 'Player Profile';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [joined, setJoined] = useState(false);
  const [err, setErr] = useState('');

  const handleJoinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !email.trim()) {
      setErr('Name, Mobile Number, and Email are all mandatory.');
      return;
    }
    setErr('');
    const headers: Record<string, string> = {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    };
    if (!SUPABASE_KEY.startsWith('sb_publishable_')) headers.Authorization = `Bearer ${SUPABASE_KEY}`;

    try {
      await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          role: 'player',
          player_details: { photoUrl: photoUrl.trim() || null, joinedTeam: decodeURIComponent(id) },
        }),
      });
      const teamCode = encodeURIComponent(decodeURIComponent(id));
      const tRes = await fetch(`${SUPABASE_URL}/rest/v1/teams?code=eq.${teamCode}&select=players`, { headers });
      const tData = tRes.ok ? await tRes.json() : [];
      if (Array.isArray(tData) && tData[0]) {
        const existingPlayers = Array.isArray(tData[0].players) ? tData[0].players : [];
        const updatedPlayers = [...existingPlayers, { name: name.trim(), phone: phone.trim(), role: 'Player' }];
        await fetch(`${SUPABASE_URL}/rest/v1/teams?code=eq.${teamCode}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ players: updatedPlayers }),
        });
      }
      setJoined(true);
    } catch {
      setErr('Could not join right now. Please try again.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', padding: '48px 24px' }}>
      <div style={{ maxWidth: 460, margin: '0 auto', background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 24, padding: 28 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Icon size={36} color="#E03B32" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 12, fontWeight: 800, color: '#E03B32', letterSpacing: 1 }}>{label.toUpperCase()}</div>
          <h1 style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>
            {kind === 'team' ? 'Join Squad on CricSric' : decodeURIComponent(id)}
          </h1>
        </div>

        {kind === 'team' ? (
          joined ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#16A34A', marginBottom: 16 }}>
                You've joined the team!
              </div>
              <a
                href="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#E03B32',
                  color: '#FFFFFF',
                  padding: '12px 22px',
                  borderRadius: 12,
                  fontWeight: 800,
                }}
              >
                <Smartphone size={17} /> Download CricSric App
              </a>
            </div>
          ) : (
            <form onSubmit={handleJoinTeam} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                placeholder="Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ padding: '11px 14px', borderRadius: 12, border: '1px solid #E4E4E7', fontSize: 14 }}
              />
              <input
                placeholder="Mobile Number *"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{ padding: '11px 14px', borderRadius: 12, border: '1px solid #E4E4E7', fontSize: 14 }}
              />
              <input
                placeholder="Email Address *"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ padding: '11px 14px', borderRadius: 12, border: '1px solid #E4E4E7', fontSize: 14 }}
              />
              <input
                placeholder="Profile Image URL (optional)"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                style={{ padding: '11px 14px', borderRadius: 12, border: '1px solid #E4E4E7', fontSize: 14 }}
              />
              {err && <div style={{ color: '#E03B32', fontSize: 13, fontWeight: 700 }}>{err}</div>}
              <button
                type="submit"
                style={{
                  background: '#E03B32',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '13px 20px',
                  borderRadius: 12,
                  fontWeight: 800,
                  fontSize: 15,
                  cursor: 'pointer',
                }}
              >
                Join Team
              </button>
            </form>
          )
        ) : (
          <div style={{ textAlign: 'center' }}>
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: '#E03B32',
                color: '#FFFFFF',
                padding: '12px 22px',
                borderRadius: 12,
                fontWeight: 800,
              }}
            >
              <Smartphone size={17} /> Open in CricSric App
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
