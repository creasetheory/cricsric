"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ProfileStep } from "@/components/admin/ProfileStep";
import { TournamentWizard } from "@/components/admin/TournamentWizard";
import { MatchWizard } from "@/components/admin/MatchWizard";

export default function AdminPage() {
  const supabase = createClient();
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeForm, setActiveForm] = useState<"none" | "tournament" | "match">("none");
  const [tournaments, setTournaments] = useState<
    Array<{
      id: string;
      owner_id: string;
      name: string;
      short_name: string;
      status: string;
      default_overs?: number;
      balls_per_over?: number;
      players_per_side?: number;
    }>
  >([]);
  const [matches, setMatches] = useState<Array<{ id: string; status: string }>>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setUser(u ? { id: u.id, email: u.email } : null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setUser(u ? { id: u.id, email: u.email } : null);
      setLoading(false);
    });

    loadData();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function loadData() {
    const [{ data: tData }, { data: mData }] = await Promise.all([
      supabase
        .from("tournaments")
        .select("id, owner_id, name, short_name, status, default_overs, balls_per_over, players_per_side")
        .order("created_at", { ascending: false }),
      supabase
        .from("matches")
        .select("id, status")
        .order("created_at", { ascending: false }),
    ]);
    if (tData) setTournaments(tData);
    if (mData) setMatches(mData);
  }

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  if (loading) {
    return <div className="p-8 text-sm text-slate-400">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 font-black text-slate-950">
                CS
              </span>
              <span className="font-bold tracking-tight">CricSric</span>
            </Link>
            <span className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-neutral-300">
              Manager Console
            </span>
          </div>

          {user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden text-xs text-slate-400 sm:inline">
                {user.email}
              </span>
              <button
                onClick={signOut}
                className="rounded-full border border-slate-700 px-3.5 py-1.5 text-xs hover:bg-slate-800"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={signInWithGoogle}
              className="rounded-full bg-[#10f473] px-4 py-2 text-xs font-bold text-neutral-950 transition hover:opacity-90"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">

      {user ? (
        <div className="space-y-6">
          <ProfileStep userId={user.id} email={user.email} onSaved={loadData} />

          {/* Manager's Tournaments (clickable -> /tournaments/[id]) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                Your Tournaments ({tournaments.filter((t) => t.owner_id === user.id).length}/4)
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {tournaments
                .filter((t) => t.owner_id === user.id)
                .map((t, idx) => {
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
                      className={`flex items-center justify-between rounded-3xl p-5 transition hover:-translate-y-0.5 ${colorClass}`}
                    >
                      <div>
                        <div className="font-extrabold tracking-tight">{t.name}</div>
                        <div className="mt-0.5 text-xs font-semibold opacity-75">
                          {t.short_name} • {t.status}
                        </div>
                      </div>
                      <span className="rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-bold text-white">
                        Open ↗
                      </span>
                    </Link>
                  );
                })}
            </div>
          </section>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            {tournaments.filter((t) => t.owner_id === user.id).length >= 4 ? (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300">
                Max 4 tournaments reached
              </span>
            ) : (
              <button
                onClick={() =>
                  setActiveForm(activeForm === "tournament" ? "none" : "tournament")
                }
                className="rounded-full bg-[#10f473] px-5 py-2.5 text-xs font-bold text-neutral-950 transition hover:opacity-90"
              >
                {activeForm === "tournament" ? "Close Tournament Form" : "+ Setup Tournament"}
              </button>
            )}

            {tournaments.length > 0 && (
              <button
                onClick={() =>
                  setActiveForm(activeForm === "match" ? "none" : "match")
                }
                className="rounded-full bg-[#3898ff] px-5 py-2.5 text-xs font-bold text-neutral-950 transition hover:opacity-90"
              >
                {activeForm === "match" ? "Close Match Form" : "+ Create Match"}
              </button>
            )}
          </div>

          {activeForm === "tournament" && (
            <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-2 shadow-2xl">
              <TournamentWizard
                userId={user.id}
                onCreated={() => {
                  setActiveForm("none");
                  loadData();
                }}
              />
            </div>
          )}

          {activeForm === "match" && tournaments.length > 0 && (
            <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-2 shadow-2xl">
              <MatchWizard
                tournaments={tournaments}
                onCreated={() => {
                  setActiveForm("none");
                  loadData();
                }}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
          Sign in with Google to complete your manager profile, create tournaments, and score matches.
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Your Matches</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {matches.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm"
            >
              <span className="font-mono text-xs text-slate-400">
                {m.id.slice(0, 8)}
              </span>
              <div className="flex gap-2">
                <Link
                  href={`/score/${m.id}`}
                  className="rounded bg-emerald-500 px-3 py-1 font-semibold text-slate-950"
                >
                  Score
                </Link>
                <Link
                  href={`/overlay/${m.id}`}
                  className="rounded bg-slate-800 px-3 py-1 hover:bg-slate-700"
                >
                  OBS
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
}
