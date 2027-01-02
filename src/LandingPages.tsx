import React from 'react';
import { ArrowRight, CheckCircle2, Download, Radio, ShieldCheck, Smartphone, Trophy } from 'lucide-react';

function Navbar({ active }: { active: '/' | '/about' | '/download' }) {
  return (
    <header
      className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-200"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E50914]" />
          <span className="text-xl font-black tracking-tight text-[#111111]">cricsric</span>
        </a>
        <nav className="flex items-center gap-6 text-sm font-semibold text-gray-600">
          <a href="/about" className={active === '/about' ? 'text-[#111111]' : 'hover:text-[#111111]'}>
            About
          </a>
          <a href="/download" className={active === '/download' ? 'text-[#111111]' : 'hover:text-[#111111]'}>
            Download
          </a>
          <a
            href="/login"
            className="px-4 py-2 rounded-full bg-[#E50914] text-white text-xs font-bold hover:bg-red-700 transition"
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
    <div className="min-h-screen bg-white text-[#111111]" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <Navbar active="/" />

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-[#E50914] text-xs font-bold tracking-wide uppercase mb-6">
            <span className="w-2 h-2 rounded-full bg-[#E50914] animate-pulse" />
            Grassroots Cricket · Live Scoring
          </span>
          <h1
            className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[0.95] text-[#111111] mb-6"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            EVERY BALL.
            <br />
            LIVE TO THE WORLD.
          </h1>
          <p className="text-base md:text-lg text-gray-600 leading-relaxed max-w-lg mb-8">
            Fast, offline-ready ball-by-ball scoring built for local matches and tournaments—with instant shareable
            scorecards.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#E50914] text-white font-bold text-sm hover:bg-red-700 transition"
            >
              Start Scoring Free <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/download"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-gray-300 text-[#111111] font-bold text-sm hover:border-gray-900 transition"
            >
              <Download className="w-4 h-4" /> Download App
            </a>
          </div>
        </div>

        {/* Minimal Broadcast Card Mockup */}
        <div className="bg-[#F8F9FA] border border-gray-200 rounded-3xl p-8">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-[#E50914] text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E50914]" /> LIVE · T10
              </span>
              <span className="text-xs font-medium text-gray-400">Green Park Ground</span>
            </div>
            <div className="flex items-baseline justify-between mb-2">
              <span
                className="text-2xl font-bold tracking-wide"
                style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
              >
                INXI
              </span>
              <span
                className="text-4xl font-extrabold"
                style={{ fontFamily: "'Barlow Condensed', sans-serif", fontVariantNumeric: 'tabular-nums' }}
              >
                112/4 <span className="text-lg font-bold text-gray-400">(8.2)</span>
              </span>
            </div>
            <div className="text-xs font-semibold text-[#E50914] mb-5">Need 18 runs in 10 balls · RRR 10.80</div>
            <div className="flex gap-2">
              {['1', '4', '0', '6', 'W', '2'].map((b, i) => (
                <span
                  key={i}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    b === 'W'
                      ? 'bg-[#E50914] text-white'
                      : b === '6'
                        ? 'bg-green-100 text-green-700'
                        : b === '4'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Minimal Strip */}
      <section className="border-t border-gray-200 bg-[#F8F9FA]">
        <div className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-8">
          {[
            { step: '01', title: 'Create Team or Tournament', desc: 'Add squads in seconds or invite players via link.' },
            { step: '02', title: 'Score Ball-by-Ball', desc: 'Works offline on the boundary with one-tap undo.' },
            { step: '03', title: 'Share Live Link', desc: 'Spectators watch live scores on any phone browser.' },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-gray-200 rounded-2xl p-6">
              <div
                className="text-2xl font-extrabold text-[#E50914] mb-2"
                style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
              >
                {item.step}
              </div>
              <h3 className="font-bold text-base mb-1">{item.title}</h3>
              <p className="text-sm text-gray-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-8 px-6 text-xs text-gray-500">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>© 2027 CricSric. Everything Cricket.</span>
          <div className="flex gap-5">
            <a href="/about" className="hover:text-gray-900">About</a>
            <a href="/download" className="hover:text-gray-900">Download</a>
            <a href="/privacy" className="hover:text-gray-900">Privacy</a>
            <a href="/terms" className="hover:text-gray-900">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-[#111111]" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <Navbar active="/about" />
      <main className="max-w-4xl mx-auto px-6 py-20">
        <span className="text-xs font-bold uppercase tracking-wider text-[#E50914]">About CricSric</span>
        <h1
          className="text-5xl font-extrabold mt-2 mb-6"
          style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
        >
          BUILT FOR GRASSROOTS CRICKET.
        </h1>
        <p className="text-base text-gray-600 leading-relaxed mb-12">
          CricSric gives local clubs, street tournaments, and weekend leagues the same live scoring, verified career
          stats, and broadcast-grade scorecards as international cricket.
        </p>
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            { icon: Radio, title: 'Offline-First Scoring', desc: 'Score every delivery even without mobile signal.' },
            { icon: Trophy, title: 'Automated NRR & Points', desc: 'Instant tournament tables and leaderboards.' },
            { icon: ShieldCheck, title: 'Verified Career Stats', desc: 'Leather, Tennis, and Box cricket stats.' },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="p-6 rounded-2xl border border-gray-200 bg-[#F8F9FA]">
                <Icon className="w-6 h-6 text-[#E50914] mb-3" />
                <h3 className="font-bold text-sm mb-1">{f.title}</h3>
                <p className="text-xs text-gray-500">{f.desc}</p>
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
    <div className="min-h-screen bg-[#F8F9FA] text-[#111111]" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <Navbar active="/download" />
      <main className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-gray-200 rounded-3xl p-10">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-[#E50914] flex items-center justify-center mx-auto mb-5">
            <Smartphone className="w-7 h-7" />
          </div>
          <h1
            className="text-4xl font-extrabold mb-3"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            DOWNLOAD CRICSRIC
          </h1>
          <p className="text-sm text-gray-600 mb-8">
            Get the Android app for offline ball-by-ball scoring, GPS nearby matches, and instant WhatsApp scorecard
            sharing.
          </p>
          <div className="space-y-3 text-left max-w-xs mx-auto mb-8 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E50914]" /> Offline-first SQLite ball queue
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E50914]" /> Deep links open matches directly
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E50914]" /> Free for players & organizers
            </div>
          </div>
          <a
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-full bg-[#E50914] text-white font-bold text-sm hover:bg-red-700 transition"
          >
            Or Score Directly on Web →
          </a>
        </div>
      </main>
    </div>
  );
}
