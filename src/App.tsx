import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Menu, Radio, Sparkles, Trophy, Users, Smartphone, Volume2, VolumeX, X } from 'lucide-react';
import { AdminPanel } from './AdminPanel';
import { DashboardShell, LoginPage, ScorePadPage } from './Dashboard';
import { FallbackEntityPage, LiveMatchPage } from './LiveRoutes';

const SECTIONS = [
  {
    id: 'scoring',
    badge: 'LIVE SCORING',
    icon: Radio,
    title: 'Ball-by-ball scoring built for speed.',
    desc: 'Score every delivery with a tactile, MCC 2026-compliant keypad. Automatic strike rotation, wides, no-balls, free hits, and one-tap undo keep your match accurate.',
    points: ['MCC 2026 Laws & custom overs', 'Instant striker & bowler stats', 'Offline-resilient with live sync'],
  },
  {
    id: 'profiles',
    badge: 'PLAYER PROFILES',
    icon: Users,
    title: 'Verified stats. Zero fake numbers.',
    desc: 'Every run, wicket, and catch updates automatically from scored matches. Filter your career figures by Leather, Tennis, or Box cricket and share your profile link with captains.',
    points: ['Auto-computed batting, bowling & fielding', 'Last 5 scores & career milestones', 'Shareable public player card'],
  },
  {
    id: 'tournaments',
    badge: 'TOURNAMENTS & DUGOUT',
    icon: Trophy,
    title: 'Run leagues & squads in one place.',
    desc: 'Create tournaments, invite players via unique team codes, and broadcast live scorecards and links from your Dugout.',
    points: ['Create or join teams by code', 'Unique live links for every match', 'Fixtures, results & points'],
  },
  {
    id: 'ai',
    badge: 'CRICSRIC AI',
    icon: Sparkles,
    title: 'Your pocket cricket analyst.',
    desc: 'Ask CricSric AI for powerplay field placements, death-over bowling plans, or match strategy tailored to your format.',
    points: ['Instant tactical recommendations', 'Format-aware insights (T10, T20, Box)', 'Built right into the app'],
  },
];

export default function App() {
  const [showAdmin, setShowAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [dbMatches, setDbMatches] = useState<any[]>([]);
  const [dbTournaments, setDbTournaments] = useState<any[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const url = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://xcyfhwbiddmdvtforxqr.supabase.co';
    const key = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Np_QUou5I7avDwliD-6VaA_PTlNdcXm';
    const headers: Record<string, string> = { apikey: key };
    if (!key.startsWith('sb_publishable_')) headers.Authorization = `Bearer ${key}`;

    fetch(`${url}/rest/v1/matches?select=*&order=created_at.desc&limit=6`, { headers })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setDbMatches(d))
      .catch(() => {});

    fetch(`${url}/rest/v1/tournaments?select=*&order=created_at.desc&limit=6`, { headers })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setDbTournaments(d))
      .catch(() => {});
  }, []);

  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const navigate = (to: string) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.location.href = to;
  };
  if (path === '/login') return <LoginPage onNavigate={navigate} />;
  if (path.startsWith('/dashboard')) return <DashboardShell pathname={path} onNavigate={navigate} />;
  if (path.startsWith('/score/')) return <ScorePadPage matchId={path.slice(7)} onNavigate={navigate} />;
  if (path.startsWith('/m/')) return <LiveMatchPage matchId={path.slice(3)} mode="viewer" />;
  if (path.startsWith('/overlay/')) return <LiveMatchPage matchId={path.slice(9)} mode="overlay" />;
  if (path.startsWith('/stadium/')) return <LiveMatchPage matchId={path.slice(9)} mode="stadium" />;
  if (path.startsWith('/t/')) return <FallbackEntityPage kind="tournament" id={path.slice(3)} />;
  if (path.startsWith('/team/')) return <FallbackEntityPage kind="team" id={path.slice(6)} />;
  if (path.startsWith('/p/')) return <FallbackEntityPage kind="player" id={path.slice(3)} />;

  if (path === '/privacy' || path === '/terms') {
    const isPrivacy = path === '/privacy';
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', padding: '24px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <a
              href="/"
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                background: '#FFFFFF',
                border: '1px solid #E4E4E7',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowLeft size={18} />
            </a>
            <h1 style={{ fontSize: 24, fontWeight: 900 }}>{isPrivacy ? 'Privacy Policy' : 'Terms of Use'}</h1>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 20, padding: 28, lineHeight: 1.75, color: '#52525B' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#E03B32', marginBottom: 12 }}>Last updated: December 2026</div>
            {isPrivacy ? (
              <>
                <p style={{ marginBottom: 14 }}>CricSric collects only the information needed to run your cricket profile, live match scoring, and team management—including your name, email address, phone number, and match statistics.</p>
                <p style={{ marginBottom: 14 }}>Your phone number and email are never shown publicly to other players when they view your shared profile. All data is stored securely via Supabase with row-level security.</p>
                <p>You can request deletion of your account and match data at any time from Settings.</p>
              </>
            ) : (
              <>
                <p style={{ marginBottom: 14 }}>By using CricSric, you agree to score matches accurately and respectfully within your local leagues and tournaments.</p>
                <p style={{ marginBottom: 14 }}>Career statistics are computed automatically from scored matches. Attempting to manipulate match records or impersonate other players may result in account suspension.</p>
                <p>CricSric is provided as-is for community cricket scoring and tournament organization.</p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (path === '/matches') {
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', padding: '24px' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <a
                href="/"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  background: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ArrowLeft size={18} />
              </a>
              <h1 style={{ fontSize: 22, fontWeight: 900 }}>Matches</h1>
            </div>
            <a
              href="/#download"
              style={{
                background: '#09090B',
                color: '#F8FAFC',
                padding: '8px 16px',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              Get App
            </a>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {dbMatches.length === 0 ? (
              <div style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 18, padding: 24, color: '#52525B' }}>
                No matches in database yet.
              </div>
            ) : (
              dbMatches.map((m) => (
                <a key={m.id} href={`/m/${m.id}`} style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 18, padding: 20, display: 'block' }}>
                  <div style={{ fontSize: 12, color: '#E03B32', fontWeight: 800, marginBottom: 6 }}>{(m.status || 'upcoming').toUpperCase()}</div>
                  <div style={{ fontSize: 17, fontWeight: 900 }}>{m.title}</div>
                  <div style={{ fontSize: 13, color: '#52525B', marginTop: 4 }}>{m.venue || 'Local Ground'} • {m.format || 'T20'}</div>
                </a>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (path === '/tournaments') {
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', padding: '24px' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <a
                href="/"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  background: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ArrowLeft size={18} />
              </a>
              <h1 style={{ fontSize: 22, fontWeight: 900 }}>Tournaments</h1>
            </div>
            <a
              href="/#download"
              style={{
                background: '#09090B',
                color: '#F8FAFC',
                padding: '8px 16px',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              Get App
            </a>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {dbTournaments.length === 0 ? (
              <div style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 18, padding: 24, color: '#52525B' }}>
                No tournaments in database yet.
              </div>
            ) : (
              dbTournaments.map((t) => (
                <a key={t.id} href={`/t/${t.id}`} style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 18, padding: 20, display: 'block' }}>
                  <div style={{ fontSize: 17, fontWeight: 900 }}>{t.title}</div>
                  <div style={{ fontSize: 13, color: '#52525B', marginTop: 4 }}>{t.teams_count || 16} Teams • {t.city || 'Mumbai'}</div>
                </a>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (path === '/ashwin/admin' || showAdmin) {
    return <AdminPanel onBack={() => { setShowAdmin(false); if (path === '/ashwin/admin') window.location.href = '/'; }} />;
  }

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', position: 'relative', overflowX: 'hidden' }}>
      {/* Ambient Glow */}
      <div
        style={{
          position: 'absolute',
          top: -180,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 780,
          height: 440,
          background: 'radial-gradient(circle, rgba(224, 59, 50, 0.16) 0%, rgba(9, 9, 11, 0) 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Minimal Header */}
      <header
        style={{
          maxWidth: 1080,
          margin: '0 auto',
          padding: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
          zIndex: 100,
        }}
      >
        <a href="/" style={{ display: 'flex', alignItems: 'center' }}>
          <img
            src="/header-logo.png"
            alt="cricsric"
            style={{ height: 26, width: 'auto', objectFit: 'contain', filter: 'brightness(0)' }}
          />
        </a>

        <nav className="desktop-nav" style={{ fontSize: 14, fontWeight: 700, color: '#52525B' }}>
          <a href="/matches">Matches</a>
          <a href="/tournaments">Tournaments</a>
          <a
            href="#download"
            style={{
              background: '#09090B',
              color: '#F8FAFC',
              padding: '8px 16px',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            Get App
          </a>
          <a
            href="/login"
            style={{
              background: '#E50914',
              color: '#FFFFFF',
              padding: '8px 16px',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            Sign In
          </a>
        </nav>

        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {menuOpen && (
          <div
            style={{
              position: 'absolute',
              top: 68,
              right: 24,
              width: 210,
              background: '#FFFFFF',
              border: '1px solid #E4E4E7',
              borderRadius: 16,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              fontSize: 14,
              fontWeight: 700,
              color: '#09090B',
              boxShadow: '0 20px 50px rgba(0,0,0,0.75)',
              zIndex: 50,
            }}
          >
            <a href="/matches" onClick={() => setMenuOpen(false)}>Matches</a>
            <a href="/tournaments" onClick={() => setMenuOpen(false)}>Tournaments</a>
            <a href="#download" onClick={() => setMenuOpen(false)} style={{ color: '#E03B32' }}>Get App</a>
          </div>
        )}
      </header>

      {/* Hero with Phone Mockup */}
      <main
        style={{
          maxWidth: 1080,
          margin: '0 auto',
          padding: '48px 24px 88px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 56,
          alignItems: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 1.2,
              color: '#E03B32',
              textTransform: 'uppercase',
              marginBottom: 16,
            }}
          >
            Everything Cricket
          </span>
          <h1 style={{ fontSize: 'clamp(40px, 5.5vw, 60px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: -1.5 }}>
            Score every ball.
            <br />
            <span style={{ color: '#E03B32' }}>Own your stats.</span>
          </h1>
          <p style={{ marginTop: 20, fontSize: 17, color: '#52525B', maxWidth: 440, lineHeight: 1.65 }}>
            A fast, dark-themed cricket scoring & tournament app built for local grounds, box leagues, and weekend
            matches.
          </p>

          <div id="download" style={{ marginTop: 32, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <a
              href="#scoring"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: '#E03B32',
                color: '#FFFFFF',
                padding: '13px 22px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 14,
              }}
            >
              <Smartphone size={17} /> Download App
            </a>
            <a
              href="#scoring"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#FFFFFF',
                color: '#09090B',
                border: '1px solid #E4E4E7',
                padding: '13px 20px',
                borderRadius: 12,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              Explore Features <ArrowUpRight size={16} />
            </a>
          </div>
        </div>

        {/* Phone Mockup */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              width: 286,
              height: 580,
              borderRadius: 42,
              background: '#FFFFFF',
              border: '6px solid #E4E4E7',
              boxShadow: '0 30px 80px rgba(0,0,0,0.75), 0 0 0 1px rgba(255,255,255,0.06)',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              transform: 'rotate(-4deg)',
            }}
          >
            {/* Notch / Dynamic Island */}
            <div
              style={{
                position: 'absolute',
                top: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 90,
                height: 22,
                borderRadius: 999,
                background: '#F8FAFC',
                zIndex: 3,
              }}
            />
            <video
              ref={videoRef}
              src="/CricSric_reel.mp4"
              autoPlay
              loop
              muted={muted}
              playsInline
              preload="metadata"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <button
              onClick={toggleMute}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              style={{
                position: 'absolute',
                bottom: 16,
                right: 16,
                width: 38,
                height: 38,
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.9)',
                border: '1px solid #E4E4E7',
                color: '#09090B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 4,
              }}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>
      </main>

      {/* App-Style Live Matches & Tournaments */}
      <section id="matches" style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px 72px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, letterSpacing: -0.5 }}>Featured Tournaments</h2>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#E03B32' }}>Live & Upcoming</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18, marginBottom: 40 }}>
          {dbTournaments.length === 0 ? (
            <div style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 18, padding: 24, color: '#52525B', fontSize: 14 }}>
              No tournaments in database yet.
            </div>
          ) : (
            dbTournaments.map((t, idx) => (
              <a
                key={t.id}
                href={`/t/${t.id}`}
                style={{
                  position: 'relative',
                  height: 112,
                  borderRadius: 20,
                  background: idx % 2 === 0
                    ? 'linear-gradient(135deg, #1E3A8A, #2563EB, #0284C7)'
                    : 'linear-gradient(135deg, #9A3412, #E03B32, #F97316)',
                  padding: '20px 110px 20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 8,
                  overflow: 'visible',
                }}
              >
                <div style={{ fontSize: 19, fontWeight: 900, letterSpacing: -0.3 }}>{t.title}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>
                  {t.teams_count || 16} Teams • {t.city || 'Mumbai'}
                </div>
                <img
                  src="/cricket-trophy.png"
                  alt="Trophy"
                  style={{
                    position: 'absolute',
                    right: 4,
                    top: -24,
                    width: 118,
                    height: 128,
                    objectFit: 'contain',
                    transform: 'rotate(-6deg)',
                    pointerEvents: 'none',
                  }}
                />
              </a>
            ))
          )}
        </div>

        <h2 style={{ fontSize: 24, fontWeight: 900, letterSpacing: -0.5, marginBottom: 18 }}>LIVE NEAR YOU</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          {dbMatches.length === 0 ? (
            <div style={{ background: '#FFFFFF', border: '1px solid #E4E4E7', borderRadius: 18, padding: 24, color: '#52525B', fontSize: 14 }}>
              No matches in database yet.
            </div>
          ) : (
            dbMatches.map((m) => {
              const parts = (m.title || 'Team A vs Team B').split(' vs ');
              const t1 = (parts[0] || 'TMA').slice(0, 3).toUpperCase();
              const t2 = (parts[1] || 'TMB').slice(0, 3).toUpperCase();
              const s = m.score_state || {};
              const overs = `${Math.floor((s.balls ?? 0) / 6)}.${(s.balls ?? 0) % 6}`;
              return (
                <a
                  key={m.id}
                  href={`/m/${m.id}`}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E4E4E7',
                    borderRadius: 20,
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#52525B' }}>{m.venue || 'Local Ground'} • {m.format || 'T20'}</span>
                    <span style={{ fontSize: 11, fontWeight: 900, color: '#E03B32', background: 'rgba(224, 59, 50, 0.14)', padding: '3px 10px', borderRadius: 999 }}>
                      ● {(m.status || 'upcoming').toUpperCase()}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 16, fontWeight: 900 }}>{t1}</span>
                    <span style={{ fontSize: 16, fontWeight: 900, color: '#09090B' }}>{s.runs ?? 0}/{s.wickets ?? 0} ({overs})</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 16, fontWeight: 900, color: '#52525B' }}>{t2}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#52525B' }}>Yet to bat</span>
                  </div>
                </a>
              );
            })
          )}
        </div>
      </section>

      {/* Multi-Section Feature Breakdown */}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px 96px', display: 'flex', flexDirection: 'column', gap: 32 }}>
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.id}
              id={sec.id}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E4E4E7',
                borderRadius: 24,
                padding: '36px 32px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#E03B32',
                    letterSpacing: 1,
                    marginBottom: 12,
                  }}
                >
                  <Icon size={16} /> {sec.badge}
                </div>
                <h2 style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.15, marginBottom: 12 }}>{sec.title}</h2>
                <p style={{ fontSize: 15, color: '#52525B', lineHeight: 1.65 }}>{sec.desc}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {sec.points.map((pt) => (
                  <div
                    key={pt}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      background: '#F1F5F9',
                      border: '1px solid #E4E4E7',
                      borderRadius: 14,
                      padding: '14px 16px',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    <CheckCircle2 size={18} color="#E03B32" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Minimal Footer */}
      <footer
        style={{
          borderTop: '1px solid #E4E4E7',
          padding: '24px',
          maxWidth: 1080,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 13,
          color: '#71717A',
        }}
      >
        <span>© {new Date().getFullYear()} cricsric</span>
        <div style={{ display: 'flex', gap: 20 }}>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </div>
      </footer>
    </div>
  );
}
