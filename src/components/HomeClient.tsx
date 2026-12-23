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
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/` },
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
          <main className="mx-auto max-w-6xl space-y-12 px-4 py-10">
            {/* Hero */}
            <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-8 md:p-12">
              <div className="max-w-2xl space-y-4">
                <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                  Live Cricket Scoring &amp; Broadcast
                </span>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                  Score every ball. Stream like a pro.
                </h1>
                <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                  Create tournaments, score ball-by-ball from any phone, and broadcast live OBS overlays with Hinglish commentary.
                </p>
                <div className="pt-2">
                  <button
                    onClick={signIn}
                    className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Sign in with Google
                  </button>
                </div>
              </div>
            </section>

            {/* Stats */}
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="font-mono text-2xl font-bold text-emerald-400">
                  {tournaments.length}
                </div>
                <div className="mt-1 text-xs text-slate-400">Tournaments</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="font-mono text-2xl font-bold text-sky-400">
                  {matches.length}
                </div>
                <div className="mt-1 text-xs text-slate-400">Matches</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="font-mono text-2xl font-bold text-amber-400">
                  &lt;500ms
                </div>
                <div className="mt-1 text-xs text-slate-400">Overlay Latency</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="font-mono text-2xl font-bold text-white">
                  100%
                </div>
                <div className="mt-1 text-xs text-slate-400">MCC 2026 Rules</div>
              </div>
            </section>

            {/* Searchable Tournaments */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Tournaments</h2>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tournaments by name or city..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm sm:w-72"
                />
              </div>

              {filteredTournaments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
                  No tournaments found.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredTournaments.map((t) => (
                    <Link
                      key={t.id}
                      href={`/tournaments/${t.id}`}
                      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-emerald-500/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{t.name}</span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-emerald-400">
                          {t.short_name}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        {t.city || "City TBD"} • {t.default_overs} overs • {t.status}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </main>

          <footer className="mt-16 border-t border-slate-800/80 bg-slate-950/60 py-8 text-center text-xs text-slate-500">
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
