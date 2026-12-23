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
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/" className="text-xs text-emerald-400 hover:underline">
            &larr; Back to Home
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Manager Console</h1>
        </div>
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-400">{user.email}</span>
            <button
              onClick={signOut}
              className="rounded-lg border border-slate-700 px-3 py-1.5 hover:bg-slate-800"
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            onClick={signInWithGoogle}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Sign in with Google
          </button>
        )}
      </div>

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
            <div className="grid gap-3 sm:grid-cols-2">
              {tournaments
                .filter((t) => t.owner_id === user.id)
                .map((t) => (
                  <Link
                    key={t.id}
                    href={`/tournaments/${t.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-emerald-500/50"
                  >
                    <div>
                      <div className="font-semibold">{t.name}</div>
                      <div className="text-xs text-slate-400">
                        {t.short_name} • {t.status}
                      </div>
                    </div>
                    <span className="text-xs text-emerald-400">Open &rarr;</span>
                  </Link>
                ))}
            </div>
          </section>

          {tournaments.filter((t) => t.owner_id === user.id).length >= 4 ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
              You have reached the maximum of 4 tournaments for now.
            </div>
          ) : (
            <TournamentWizard userId={user.id} onCreated={loadData} />
          )}

          {tournaments.length > 0 && (
            <MatchWizard tournaments={tournaments} onCreated={loadData} />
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
  );
}
