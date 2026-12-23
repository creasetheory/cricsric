"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ProfileStep } from "@/components/admin/ProfileStep";
import { formatOvers } from "@/core";

interface TournamentItem {
  id: string;
  name: string;
  short_name: string;
  city: string | null;
  status: string;
  default_overs: number;
}

interface MatchItem {
  id: string;
  status: string;
  overs: number;
  state: {
    innings1?: { runs: number; wickets: number; legalBalls: number };
    innings2?: { runs: number; wickets: number; legalBalls: number } | null;
    currentInnings?: 1 | 2;
  } | null;
  team_a: { name: string; short_code: string } | null;
  team_b: { name: string; short_code: string } | null;
}

interface PlayerItem {
  id: string;
  name: string;
  role: string;
  team: { name: string; short_code: string } | null;
}

export function HomeClient({
  tournaments,
  matches,
  players,
}: {
  tournaments: TournamentItem[];
  matches: MatchItem[];
  players: PlayerItem[];
}) {
  const supabase = createClient();
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (code) {
      window.location.replace(
        `/auth/callback?code=${encodeURIComponent(code)}&next=/`
      );
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) {
        setUser({ id: u.id, email: u.email });
        checkProfile(u.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user;
      if (u) {
        setUser({ id: u.id, email: u.email });
        checkProfile(u.id);
      } else {
        setUser(null);
        setNeedsProfile(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  async function checkProfile(userId: string) {
    const { data } = await supabase
      .from("profiles")
      .select("name, phone")
      .eq("id", userId)
      .maybeSingle();
    if (!data || !data.name || !data.phone) {
      setNeedsProfile(true);
    } else {
      setNeedsProfile(false);
    }
  }

  async function signIn() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  const filteredTournaments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tournaments;
    return tournaments.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.short_name.toLowerCase().includes(q) ||
        (t.city ?? "").toLowerCase().includes(q)
    );
  }, [tournaments, search]);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 font-black text-slate-950">
              CS
            </span>
            <span className="text-lg font-bold tracking-tight">CricSric</span>
          </Link>

          <nav className="flex items-center gap-3 text-sm">
            {user ? (
              <>
                <Link
                  href="/admin"
                  className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Manager Console
                </Link>
                <button
                  onClick={signOut}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                onClick={signIn}
                className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Sign in with Google
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Profile Popup Modal after Sign-In */}
      {user && needsProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md">
            <ProfileStep
              userId={user.id}
              email={user.email}
              onSaved={() => setNeedsProfile(false)}
            />
          </div>
        </div>
      )}

      {/* LANDING PAGE (shown only when NOT signed in) */}
      {!user && (
        <>
          <main className="mx-auto max-w-6xl space-y-14 px-4 py-12">
            {/* Hero */}
            <section className="flex flex-col items-center space-y-6 text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black shadow-lg">
                <span>⚡</span>
                <span>Live Cricket Scoring &amp; Broadcast</span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-lime-300 text-[10px]">
                  ↗
                </span>
              </div>

              <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
                Score Every Ball.
                <br />
                Stream Like a Pro.
              </h1>

              {/* Pill Search Bar */}
              <div className="relative flex w-full max-w-md items-center rounded-full border border-neutral-800 bg-neutral-900/90 p-1.5 pl-5 shadow-xl">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tournaments, teams & cities..."
                  className="w-full bg-transparent text-sm text-white placeholder-neutral-400 focus:outline-none"
                />
                <span className="rounded-full bg-white px-3.5 py-1.5 font-mono text-xs font-bold text-black">
                  ⌘ F
                </span>
              </div>
            </section>

            {/* Explore Tournaments */}
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">
                  Explore Tournaments
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full border border-neutral-700 bg-neutral-900 px-3.5 py-1.5 text-white">
                    Featured
                  </span>
                  <span className="rounded-full bg-neutral-800 px-3.5 py-1.5 text-neutral-300">
                    Live ({matches.length})
                  </span>
                  <button
                    onClick={signIn}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white font-bold text-black transition hover:scale-105"
                    title="Sign in"
                  >
                    ↗
                  </button>
                </div>
              </div>

              {filteredTournaments.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-neutral-800 p-10 text-center text-sm text-neutral-400">
                  No tournaments found. Sign in to create the first one!
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredTournaments.map((t, idx) => {
                    const cardColors = [
                      "bg-[#10f473] text-neutral-950",
                      "bg-[#f6ff47] text-neutral-950",
                      "bg-[#3898ff] text-neutral-950",
                    ];
                    const colorClass = cardColors[idx % cardColors.length];
                    return (
                      <Link
                        key={t.id}
                        href={`/tournaments/${t.id}`}
                        className={`flex flex-col justify-between rounded-3xl p-6 transition hover:-translate-y-1 ${colorClass}`}
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider opacity-80">
                            <span>{t.short_name}</span>
                            <span>♥ {t.status}</span>
                          </div>
                          <h3 className="mt-3 text-xl font-extrabold tracking-tight">
                            {t.name}
                          </h3>
                        </div>

                        <div className="mt-8 flex items-end justify-between border-t border-black/15 pt-4">
                          <div>
                            <div className="text-[11px] font-semibold uppercase opacity-70">
                              Format
                            </div>
                            <div className="font-mono text-lg font-extrabold">
                              {t.default_overs} Overs
                            </div>
                          </div>
                          <span className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-bold text-white">
                            Open ↗
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </main>

          <footer className="mt-16 border-t border-neutral-900 py-8 text-center text-xs text-neutral-500">
            CricSric — Built for local &amp; broadcast cricket tournaments.
          </footer>
        </>
      )}

      {/* SIGNED-IN HOME VIEW (Landing page hidden) */}
      {user && (
        <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 pb-20 md:pb-10">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Public Tournaments</h2>
              <Link
                href="/admin"
                className="text-xs font-semibold text-emerald-400 hover:underline"
              >
                + Setup Tournament
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tournaments.map((t) => (
                <Link
                  key={t.id}
                  href={`/tournaments/${t.id}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-emerald-500/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{t.name}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-emerald-400">
                      {t.short_name}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {t.city || "City TBD"} • {t.status}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold">Live &amp; Recent Matches</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((m) => {
                const inn =
                  m.state?.currentInnings === 2 && m.state?.innings2
                    ? m.state.innings2
                    : m.state?.innings1;
                return (
                  <Link
                    key={m.id}
                    href={`/match/${m.id}`}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-sky-500/50"
                  >
                    <div className="flex justify-between text-xs text-slate-400">
                      <span className="text-emerald-400 uppercase">{m.status}</span>
                      <span>{m.overs} ov</span>
                    </div>
                    <div className="mt-2 flex justify-between font-semibold">
                      <span>{m.team_a?.short_code ?? "TMA"}</span>
                      <span className="text-xs text-slate-500">vs</span>
                      <span>{m.team_b?.short_code ?? "TMB"}</span>
                    </div>
                    {inn && (
                      <div className="mt-2 font-mono text-lg font-bold">
                        {inn.runs}/{inn.wickets} ({formatOvers(inn.legalBalls)})
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold">Top Players</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-sm"
                >
                  <div className="font-semibold">{p.name}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {p.team?.short_code ?? "TEAM"} • {p.role}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
