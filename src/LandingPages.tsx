import React from 'react';
import { ArrowRight, CheckCircle2, Download, Radio, ShieldCheck, Smartphone, Trophy } from 'lucide-react';

const fontBody = "'Inter', system-ui, -apple-system, sans-serif";
const fontDisplay = "'Barlow Condensed', sans-serif";

function Navbar({ active }: { active: '/' | '/about' | '/download' }) {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid #E5E7EB',
        fontFamily: fontBody,
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          margin: '0 auto',
          padding: '0 24px',
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
          <span style={{ width: 10, height: 10, borderRadius: 999, background: '#E50914' }} />
          <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: '-0.5px', color: '#111111' }}>
            cricsric
          </span>
        </a>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 14, fontWeight: 600 }}>
          <a
            href="/about"
            style={{ color: active === '/about' ? '#111111' : '#6B7280', textDecoration: 'none' }}
          >
            About
          </a>
          <a
            href="/download"
            style={{ color: active === '/download' ? '#111111' : '#6B7280', textDecoration: 'none' }}
          >
            Download
          </a>
          <a
            href="/login"
            style={{
              background: '#E50914',
              color: '#FFFFFF',
              padding: '8px 18px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Sign In
          </a>
        </nav>
      </div>
    </header>
  );
}

export function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', color: '#111111', fontFamily: fontBody }}>
      <Navbar active="/" />

      {/* Hero */}
      <section
        style={{
          maxWidth: 1120,
          margin: '0 auto',
          padding: '72px 24px 84px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 48,
          alignItems: 'center',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px',
              borderRadius: 999,
              background: '#FEF2F2',
              color: '#E50914',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 0.8,
              textTransform: 'uppercase',
              marginBottom: 20,
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: 999, background: '#E50914' }} />
            Grassroots Cricket · Live Scoring
          </span>
          <h1
            style={{
              fontFamily: fontDisplay,
              fontSize: 'clamp(48px, 6vw, 72px)',
              fontWeight: 800,
              lineHeight: 0.95,
              letterSpacing: '-0.5px',
              margin: '0 0 20px',
              color: '#111111',
            }}
          >
            EVERY BALL.
            <br />
            LIVE TO THE WORLD.
          </h1>
          <p style={{ fontSize: 17, color: '#4B5563', lineHeight: 1.6, maxWidth: 460, margin: '0 0 28px' }}>
            Fast, offline-ready ball-by-ball scoring built for local matches and tournaments—with instant shareable
            scorecards.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <a
              href="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '14px 26px',
                borderRadius: 999,
                background: '#E50914',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              Start Scoring Free <ArrowRight size={16} />
            </a>
            <a
              href="/download"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '14px 26px',
                borderRadius: 999,
                border: '1px solid #D1D5DB',
                color: '#111111',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              <Download size={16} /> Download App
            </a>
          </div>
        </div>

        {/* Broadcast Card Preview */}
        <div style={{ background: '#F8F9FA', border: '1px solid #E5E7EB', borderRadius: 24, padding: 28 }}>
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: 18,
              padding: 24,
              boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: '#FEF2F2',
                  color: '#E50914',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: 999, background: '#E50914' }} />
                LIVE · T10
              </span>
              <span style={{ fontSize: 12, color: '#9CA3AF', fontWeight: 500 }}>Green Park Ground</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontFamily: fontDisplay, fontSize: 26, fontWeight: 700, letterSpacing: 0.6 }}>INXI</span>
              <span
                style={{
                  fontFamily: fontDisplay,
                  fontSize: 40,
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                112/4 <span style={{ fontSize: 18, color: '#9CA3AF', fontWeight: 700 }}>(8.2)</span>
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#E50914', marginBottom: 18 }}>
              Need 18 runs in 10 balls · RRR 10.80
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {['1', '4', '0', '6', 'W', '2'].map((b, i) => (
                <span
                  key={i}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    background:
                      b === 'W' ? '#E50914' : b === '6' ? '#DCFCE7' : b === '4' ? '#DBEAFE' : '#F3F4F6',
                    color: b === 'W' ? '#FFFFFF' : b === '6' ? '#15803D' : b === '4' ? '#1D4ED8' : '#374151',
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Strip */}
      <section style={{ borderTop: '1px solid #E5E7EB', background: '#F8F9FA', padding: '64px 24px' }}>
        <div
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 24,
          }}
        >
          {[
            { step: '01', title: 'Create Team or Tournament', desc: 'Add squads in seconds or invite players via link.' },
            { step: '02', title: 'Score Ball-by-Ball', desc: 'Works offline on the boundary with one-tap undo.' },
            { step: '03', title: 'Share Live Link', desc: 'Spectators watch live scores on any phone browser.' },
          ].map((item) => (
            <div
              key={item.step}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: 18,
                padding: 24,
              }}
            >
              <div style={{ fontFamily: fontDisplay, fontSize: 28, fontWeight: 800, color: '#E50914', marginBottom: 8 }}>
                {item.step}
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px' }}>{item.title}</h3>
              <p style={{ fontSize: 14, color: '#6B7280', margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #E5E7EB', padding: '28px 24px', fontSize: 12, color: '#6B7280' }}>
        <div
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <span>© 2027 CricSric. Everything Cricket.</span>
          <div style={{ display: 'flex', gap: 20 }}>
            <a href="/about" style={{ color: '#6B7280', textDecoration: 'none' }}>About</a>
            <a href="/download" style={{ color: '#6B7280', textDecoration: 'none' }}>Download</a>
            <a href="/privacy" style={{ color: '#6B7280', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" style={{ color: '#6B7280', textDecoration: 'none' }}>Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AboutPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', color: '#111111', fontFamily: fontBody }}>
      <Navbar active="/about" />
      <main style={{ maxWidth: 880, margin: '0 auto', padding: '72px 24px' }}>
        <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, color: '#E50914' }}>
          About CricSric
        </span>
        <h1 style={{ fontFamily: fontDisplay, fontSize: 48, fontWeight: 800, margin: '8px 0 18px' }}>
          BUILT FOR GRASSROOTS CRICKET.
        </h1>
        <p style={{ fontSize: 16, color: '#4B5563', lineHeight: 1.65, marginBottom: 44 }}>
          CricSric gives local clubs, street tournaments, and weekend leagues the same live scoring, verified career
          stats, and broadcast-grade scorecards as international cricket.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 20,
          }}
        >
          {[
            { icon: Radio, title: 'Offline-First Scoring', desc: 'Score every delivery even without mobile signal.' },
            { icon: Trophy, title: 'Automated NRR & Points', desc: 'Instant tournament tables and leaderboards.' },
            { icon: ShieldCheck, title: 'Verified Career Stats', desc: 'Leather, Tennis, and Box cricket stats.' },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                style={{ padding: 24, borderRadius: 18, border: '1px solid #E5E7EB', background: '#F8F9FA' }}
              >
                <Icon size={22} color="#E50914" style={{ marginBottom: 12 }} />
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 6px' }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: '#6B7280', margin: 0 }}>{f.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export function DownloadPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#F8F9FA', color: '#111111', fontFamily: fontBody }}>
      <Navbar active="/download" />
      <main style={{ maxWidth: 480, margin: '0 auto', padding: '72px 24px', textAlign: 'center' }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 24, padding: 36 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: '#FEF2F2',
              color: '#E50914',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
            }}
          >
            <Smartphone size={26} />
          </div>
          <h1 style={{ fontFamily: fontDisplay, fontSize: 38, fontWeight: 800, margin: '0 0 10px' }}>
            DOWNLOAD CRICSRIC
          </h1>
          <p style={{ fontSize: 14, color: '#6B7280', lineHeight: 1.55, margin: '0 0 24px' }}>
            Get the Android app for offline ball-by-ball scoring, GPS nearby matches, and instant WhatsApp scorecard
            sharing.
          </p>
          <div style={{ textAlign: 'left', maxWidth: 260, margin: '0 auto 28px', fontSize: 13, color: '#4B5563' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <CheckCircle2 size={16} color="#E50914" /> Offline-first SQLite ball queue
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <CheckCircle2 size={16} color="#E50914" /> Deep links open matches directly
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={16} color="#E50914" /> Free for players & organizers
            </div>
          </div>
          <a
            href="/login"
            style={{
              display: 'inline-block',
              width: '100%',
              padding: '14px 20px',
              borderRadius: 999,
              background: '#E50914',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: 14,
              textDecoration: 'none',
              boxSizing: 'border-box',
            }}
          >
            Or Score Directly on Web →
          </a>
        </div>
      </main>
    </div>
  );
}
