"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, LayoutList, Share2, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { AnimatedGround } from "@/components/match/AnimatedGround";
import {
  calcEconomy,
  calcRequiredRunRate,
  calcRunRate,
  calcStrikeRate,
  createInitialInningsState,
  formatOvers,
  type MatchState,
} from "@/core";

const TABS = [
  { id: "live", label: "Live" },
  { id: "scorecard", label: "Scorecard" },
  { id: "squad", label: "Squad" },
  { id: "analysis", label: "Analysis" },
] as const;

type TabId = (typeof TABS)[number]["id"];

interface CommentaryRow {
  id: string;
  ball_order: number;
  commentary: string | null;
  payload: {
    overBall?: string;
    runsBat?: number;
    wides?: number;
    noBalls?: number;
    boundary?: 4 | 6 | "none";
    wicket?: { type: string } | null;
  };
}

function MatchContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>(
    (searchParams.get("tab") as TabId) || "live"
  );
  const supabase = createClient();

  function switchTab(tab: TabId) {
    setActiveTab(tab);
    window.history.replaceState(null, "", `/match/${id}?tab=${tab}`);
  }

  const [state, setState] = useState<MatchState | null>(null);
  const [teamA, setTeamA] = useState<{ name: string; short_code: string }>({
    name: "Team A",
    short_code: "TMA",
  });
  const [teamB, setTeamB] = useState<{ name: string; short_code: string }>({
    name: "Team B",
    short_code: "TMB",
  });
  const [ballsFeed, setBallsFeed] = useState<CommentaryRow[]>([]);
  const [squads, setSquads] = useState<
    Array<{ id: string; team_id: string; is_captain: boolean; is_keeper: boolean; player: { name: string; role: string } | null }>
  >([]);
  const [animationView, setAnimationView] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [toast, setToast] = useState("");
  const latestVersionRef = useRef<number>(0);

  useEffect(() => {
    const saved = localStorage.getItem("cricsric_match_view");
    if (saved === "animation") setAnimationView(true);
  }, []);

  function toggleView() {
    setAnimationView((prev) => {
      const next = !prev;
      localStorage.setItem("cricsric_match_view", next ? "animation" : "classic");
      return next;
    });
  }

  const fetchSnapshot = useCallback(async () => {
    const [{ data }, { data: bData }, { data: sqData }] = await Promise.all([
      supabase
        .from("matches")
        .select(
          "id, overs, status, team_a_id, team_b_id, state, team_a:teams!matches_team_a_id_fkey(name, short_code), team_b:teams!matches_team_b_id_fkey(name, short_code)"
        )
        .eq("id", id)
        .single(),
      supabase
        .from("balls")
        .select("id, ball_order, commentary, payload")
        .eq("match_id", id)
        .order("ball_order", { ascending: false })
        .limit(60),
      supabase
        .from("match_squads")
        .select("id, team_id, is_captain, is_keeper, player:players(name, role)")
        .eq("match_id", id),
    ]);

    if (data) {
      const ta = data.team_a as unknown as { name: string; short_code: string } | null;
      const tb = data.team_b as unknown as { name: string; short_code: string } | null;
      if (ta) setTeamA(ta);
      if (tb) setTeamB(tb);

      if (data.state) {
        setState(data.state as MatchState);
      } else {
        setState({
          matchId: id,
          status: (data.status as MatchState["status"]) ?? "scheduled",
          rules: {
            overs: data.overs ?? 20,
            ballsPerOver: 6,
            playersPerSide: 11,
            wideRuns: 1,
            noBallRuns: 1,
            freeHit: true,
            lastManStands: false,
          },
          currentInnings: 1,
          innings1: createInitialInningsState(
            1,
            data.team_a_id ?? "Team A",
            data.team_b_id ?? "Team B",
            "Opener 1",
            "Opener 2",
            "Bowler 1"
          ),
          innings2: null,
        });
      }
    }
    if (bData) setBallsFeed(bData as CommentaryRow[]);
    if (sqData) setSquads(sqData as unknown as typeof squads);
  }, [id, supabase]);

  useEffect(() => {
    fetchSnapshot();

    const channel = supabase
      .channel(`match:${id}`, { config: { private: true } })
      .on("broadcast", { event: "snapshot" }, ({ payload }) => {
        const version = Number(payload?.version ?? 0);
        if (version <= latestVersionRef.current) return;
        latestVersionRef.current = version;
        setState(payload.state as MatchState);
        fetchSnapshot();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setReconnecting(true);
        } else if (status === "SUBSCRIBED" && reconnecting) {
          setReconnecting(false);
          fetchSnapshot();
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, fetchSnapshot, reconnecting, supabase]);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${teamA.short_code} vs ${teamB.short_code}`,
          url,
        });
        return;
      } catch {
        // Fallback
      }
    }
    await navigator.clipboard?.writeText(url);
    setToast("Link copied");
    setTimeout(() => setToast(""), 2000);
  }

  if (!state) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <div className="h-12 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-36 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  const inn =
    state.currentInnings === 2 && state.innings2
      ? state.innings2
      : state.innings1;
  const oversStr = formatOvers(inn.legalBalls, state.rules.ballsPerOver);
  const striker = inn.batters[inn.strikerId];
  const nonStriker = inn.batters[inn.nonStrikerId];
  const partnershipRuns = (striker?.runs ?? 0) + (nonStriker?.runs ?? 0);
  const partnershipBalls = (striker?.balls ?? 0) + (nonStriker?.balls ?? 0);
  const fowList = Object.values(inn.batters).filter((b) => b.isOut);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/matches"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
              aria-label="Back to matches"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="font-bold tracking-tight">
              {teamA.short_code} vs {teamB.short_code}
            </span>
            {reconnecting && (
              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-300">
                Reconnecting
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleView}
              aria-label={
                animationView
                  ? "Switch to Classic View"
                  : "Switch to Animation View"
              }
              title={animationView ? "Classic View" : "Animation View"}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
                animationView
                  ? "border-emerald-500 bg-emerald-500/20 text-emerald-400"
                  : "border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
              }`}
            >
              {animationView ? (
                <LayoutList className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </button>
            <button
              onClick={handleShare}
              aria-label="Share match"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="mx-auto flex max-w-4xl gap-6 px-4 text-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={`border-b-2 pb-2.5 font-medium transition ${
                activeTab === t.id
                  ? "border-emerald-400 text-emerald-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-5">
        {activeTab === "live" && (
          <>
            {/* Sticky Score Tracker OR Animation View */}
            <div className="sticky top-[104px] z-20">
              {animationView ? (
                <AnimatedGround
                  eventType={state.lastEvent?.type}
                  label={state.lastEvent?.label}
                  runs={inn.runs}
                  wickets={inn.wickets}
                  overs={oversStr}
                />
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 shadow-xl backdrop-blur">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-emerald-400">
                        Inn {inn.inningsNumber} • {state.status.replace("_", " ")}
                      </div>
                      <div className="font-mono text-3xl font-black">
                        {inn.runs}/{inn.wickets}{" "}
                        <span className="text-sm font-normal text-slate-400">
                          ({oversStr} ov)
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs text-slate-300">
                      <div>
                        CRR:{" "}
                        {calcRunRate(inn.runs, inn.legalBalls, state.rules.ballsPerOver)}
                      </div>
                      {inn.target && (
                        <div>
                          Target {inn.target} • RRR{" "}
                          {calcRequiredRunRate(
                            inn.target,
                            inn.runs,
                            inn.legalBalls,
                            state.rules.overs,
                            state.rules.ballsPerOver
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <div>
                      <span className="text-emerald-400">*</span> {inn.strikerId}{" "}
                      <span className="font-mono font-bold">
                        {striker?.runs ?? 0}({striker?.balls ?? 0})
                      </span>{" "}
                      • {inn.nonStrikerId}{" "}
                      <span className="font-mono">
                        {nonStriker?.runs ?? 0}({nonStriker?.balls ?? 0})
                      </span>
                    </div>
                    <div>Bowler: {inn.bowlerId}</div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {inn.currentOverBalls.map((c, i) => (
                      <span
                        key={i}
                        className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Commentary Feed */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Commentary
              </h2>
              {ballsFeed.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-400">
                  Waiting for the first ball...
                </div>
              ) : (
                ballsFeed.map((b, idx) => {
                  const isWicket = Boolean(b.payload.wicket);
                  const isSix = b.payload.boundary === 6;
                  const isFour = b.payload.boundary === 4;
                  const badge = isWicket
                    ? { text: "W", cls: "bg-rose-600 text-white" }
                    : isSix
                      ? { text: "6", cls: "bg-emerald-500 text-slate-950" }
                      : isFour
                        ? { text: "4", cls: "bg-sky-500 text-slate-950" }
                        : (b.payload.wides ?? 0) > 0
                          ? { text: "WD", cls: "bg-amber-500 text-slate-950" }
                          : (b.payload.noBalls ?? 0) > 0
                            ? { text: "NB", cls: "bg-amber-600 text-white" }
                            : {
                                text: String(b.payload.runsBat ?? 0),
                                cls: "bg-slate-800 text-slate-200",
                              };

                  return (
                    <motion.div
                      key={b.id}
                      initial={idx === 0 ? { opacity: 0, y: -6 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
                        isWicket
                          ? "border-rose-500/40 bg-rose-500/10"
                          : isSix || isFour
                            ? "border-emerald-500/30 bg-emerald-500/5"
                            : "border-slate-800 bg-slate-900/60"
                      }`}
                    >
                      <span className="font-mono text-xs text-slate-400">
                        {b.payload.overBall ?? `#${b.ball_order}`}
                      </span>
                      <span
                        className={`inline-flex h-6 min-w-7 items-center justify-center rounded px-1.5 font-mono text-xs font-bold ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                      <p className="flex-1 whitespace-pre-line text-slate-200">
                        {b.commentary ?? "Ball bowled."}
                      </p>
                    </motion.div>
                  );
                })
              )}
            </section>
          </>
        )}

        {activeTab === "scorecard" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Batting
              </h3>
              <div className="space-y-2 text-sm">
                {Object.values(inn.batters).map((b) => (
                  <div key={b.playerId} className="flex justify-between">
                    <span>
                      {b.playerId}
                      {b.playerId === inn.strikerId ? " *" : ""}
                    </span>
                    <span className="font-mono">
                      {b.runs} ({b.balls}) • 4s:{b.fours} 6s:{b.sixes} • SR{" "}
                      {calcStrikeRate(b.runs, b.balls)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-400">
                Extras: Wd {inn.extras.wides}, Nb {inn.extras.noBalls}, B{" "}
                {inn.extras.byes}, Lb {inn.extras.legByes}, P {inn.extras.penalty} •
                Total: {inn.runs}/{inn.wickets} ({oversStr})
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Bowling
              </h3>
              <div className="space-y-2 text-sm">
                {Object.values(inn.bowlers).map((bw) => (
                  <div key={bw.playerId} className="flex justify-between">
                    <span>{bw.playerId}</span>
                    <span className="font-mono">
                      {formatOvers(bw.legalBalls, state.rules.ballsPerOver)}-
                      {bw.maidens}-{bw.runsConceded}-{bw.wickets} • Econ{" "}
                      {calcEconomy(
                        bw.runsConceded,
                        bw.legalBalls,
                        state.rules.ballsPerOver
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {fowList.length > 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Fall of Wickets
                </h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  {fowList.map((b, i) => (
                    <span key={b.playerId} className="rounded bg-slate-800 px-2.5 py-1">
                      {i + 1}. {b.playerId} ({b.runs})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "squad" && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            {squads.length === 0 ? (
              <p className="text-sm text-slate-400">Playing XIs not announced yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {squads.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg bg-slate-950 p-3 text-sm"
                  >
                    <span>
                      {s.player?.name ?? "Player"}
                      {s.is_captain ? " (C)" : ""}
                      {s.is_keeper ? " (WK)" : ""}
                    </span>
                    <span className="text-xs text-slate-400">
                      {s.player?.role ?? ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "analysis" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="text-xs text-slate-400">Current Partnership</div>
              <div className="mt-1 font-mono text-2xl font-bold">
                {partnershipRuns} ({partnershipBalls})
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="text-xs text-slate-400">Current Run Rate</div>
              <div className="mt-1 font-mono text-2xl font-bold">
                {calcRunRate(inn.runs, inn.legalBalls, state.rules.ballsPerOver)}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function MatchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-400">Loading...</div>}>
      <MatchContent />
    </Suspense>
  );
}
