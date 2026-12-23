import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatOvers } from "@/core";
import { LandingAuthButtons } from "@/components/LandingAuthButtons";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  let tournaments: Array<{
    id: string;
    name: string;
    short_name: string;
    venue: string | null;
    city: string | null;
    status: string;
  }> = [];

  let matches: Array<{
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
  }> = [];

  try {
    const supabase = await createClient();
    const [{ data: tData }, { data: mData }] = await Promise.all([
      supabase
        .from("tournaments")
        .select("id, name, short_name, venue, city, status")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("matches")
        .select(
          "id, status, overs, state, team_a:teams!matches_team_a_id_fkey(name, short_code), team_b:teams!matches_team_b_id_fkey(name, short_code)"
        )
        .order("created_at", { ascending: false })
        .limit(12),
    ]);
    tournaments = tData ?? [];
    matches = (mData as unknown as typeof matches) ?? [];
  } catch {
    // Supabase env vars not configured yet
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Mobile App Welcome Screen */}
      <div className="flex min-h-screen flex-col justify-between px-6 py-10 md:hidden">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-lg font-black text-slate-950">
            CS
          </span>
          <span className="text-xl font-bold tracking-tight">CricSric</span>
        </div>

        <div className="my-auto space-y-5">
          <div className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            Live Cricket Scoring
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Score every ball. Stream like a pro.
          </h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Ball-by-ball scoring, instant OBS overlays, Hinglish commentary, and live match scorecards.
          </p>
        </div>

        <div className="space-y-3">
          <LandingAuthButtons fullWidth />
          <a
            href="#matches"
            className="block w-full rounded-xl border border-slate-800 py-3 text-center text-sm font-medium text-slate-300"
          >
            Browse Live Matches
          </a>
        </div>
      </div>

      {/* Desktop Website Landing */}
      <header className="hidden border-b border-slate-800/80 bg-slate-950/70 backdrop-blur md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-bold text-slate-950">
              CS
            </span>
            <span className="text-lg font-bold tracking-tight">CricSric</span>
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            <LandingAuthButtons />
          </nav>
        </div>
      </header>

      <main id="matches" className="mx-auto max-w-6xl space-y-10 px-4 py-8 pb-20 md:pb-8">
        <section className="hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-8 md:block">
          <h1 className="text-3xl font-bold tracking-tight">
            Live Cricket Scoring &amp; Broadcast
          </h1>
          <p className="mt-2 max-w-2xl text-base text-slate-400">
            Ball-by-ball scoring, sub-second OBS overlays, Hinglish AI commentary, and stadium scoreboards.
          </p>
          <div className="mt-5">
            <LandingAuthButtons />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Live &amp; Recent Matches</h2>
          </div>
          {matches.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
              No matches yet. Open the{" "}
              <Link href="/admin" className="text-emerald-400 underline">
                Manager Console
              </Link>{" "}
              to create your first tournament and match.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((m) => {
                const inn =
                  m.state?.currentInnings === 2 && m.state?.innings2
                    ? m.state.innings2
                    : m.state?.innings1;
                return (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-emerald-400">
                          {m.status.replace("_", " ")}
                        </span>
                        <span>{m.overs} overs</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between font-semibold">
                        <span>{m.team_a?.short_code ?? "TMA"}</span>
                        <span className="text-xs text-slate-500">vs</span>
                        <span>{m.team_b?.short_code ?? "TMB"}</span>
                      </div>
                      {inn && (
                        <div className="mt-2 font-mono text-xl font-bold text-white">
                          {inn.runs}/{inn.wickets}{" "}
                          <span className="text-sm font-normal text-slate-400">
                            ({formatOvers(inn.legalBalls)})
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <Link
                        href={`/match/${m.id}`}
                        className="rounded-md bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
                      >
                        Match
                      </Link>
                      <Link
                        href={`/commentary/${m.id}`}
                        className="rounded-md bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
                      >
                        Commentary
                      </Link>
                      <Link
                        href={`/stadium/${m.id}`}
                        className="rounded-md bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
                      >
                        Stadium
                      </Link>
                      <Link
                        href={`/overlay/${m.id}`}
                        className="rounded-md bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
                      >
                        OBS
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Tournaments</h2>
          {tournaments.length === 0 ? (
            <p className="text-sm text-slate-400">No tournaments created yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tournaments.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{t.name}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {t.short_name}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {[t.venue, t.city].filter(Boolean).join(", ") || "Venue TBD"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Mobile App Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-800 bg-slate-950/95 py-2.5 text-xs backdrop-blur md:hidden">
        <Link href="/" className="font-semibold text-emerald-400">
          Home
        </Link>
        <Link href="/admin" className="font-semibold text-slate-200">
          Manager Console
        </Link>
      </nav>
    </div>
  );
}
