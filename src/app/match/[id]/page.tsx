"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import {
  calcEconomy,
  calcRequiredRunRate,
  calcRunRate,
  calcStrikeRate,
  createInitialInningsState,
  formatOvers,
  type MatchState,
} from "@/core";

function toEmbedUrl(url: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/|live\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=1` : null;
}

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

const MATCH_TABS = [
  "Summary",
  "Scorecard",
  "Commentary",
  "Analysis",
  "Heroes",
  "MVP",
  "Teams",
  "Gallery",
] as const;

type MatchTab = (typeof MATCH_TABS)[number];

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<MatchTab>("Summary");
  const [state, setState] = useState<MatchState | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState<string | null>(null);
  const [syncDelaySec, setSyncDelaySec] = useState(0);
  const [reconnecting, setReconnecting] = useState(false);
  const [ballsFeed, setBallsFeed] = useState<CommentaryRow[]>([]);
  const [filter, setFilter] = useState<"all" | "boundaries" | "wickets">("all");
  const [limit, setLimit] = useState(30);
  const [announcement, setAnnouncement] = useState("");
  const latestVersionRef = useRef<number>(0);

  const fetchSnapshot = useCallback(async () => {
    const [{ data }, { data: bData }] = await Promise.all([
      supabase
        .from("matches")
        .select("id, overs, status, team_a_id, team_b_id, state, youtube_url, viewer_sync_delay_seconds")
        .eq("id", id)
        .single(),
      supabase
        .from("balls")
        .select("id, ball_order, commentary, payload")
        .eq("match_id", id)
        .order("ball_order", { ascending: false })
        .limit(limit),
    ]);
    if (data?.state) {
      setState(data.state as MatchState);
    } else if (data) {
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
    if (data?.youtube_url) setYoutubeUrl(data.youtube_url);
    if (typeof data?.viewer_sync_delay_seconds === "number") {
      setSyncDelaySec(data.viewer_sync_delay_seconds);
    }
    if (bData) {
      setBallsFeed(bData as CommentaryRow[]);
      const latest = (bData as CommentaryRow[])[0];
      if (latest?.commentary) setAnnouncement(latest.commentary);
    }
  }, [id, limit, supabase]);

  useEffect(() => {
    fetchSnapshot();

    const channel = supabase
      .channel(`match:${id}`, { config: { private: true } })
      .on("broadcast", { event: "snapshot" }, ({ payload }) => {
        const version = Number(payload?.version ?? 0);
        if (version <= latestVersionRef.current) return;
        latestVersionRef.current = version;
        const next = payload.state as MatchState;
        if (syncDelaySec > 0) {
          setTimeout(() => {
            setState(next);
            fetchSnapshot();
          }, syncDelaySec * 1000);
        } else {
          setState(next);
          fetchSnapshot();
        }
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setReconnecting(true);
        } else if (status === "SUBSCRIBED") {
          if (reconnecting) {
            setReconnecting(false);
            fetchSnapshot();
          }
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, syncDelaySec, fetchSnapshot, reconnecting, supabase]);

  if (!state) {
    return <div className="p-6 text-sm text-slate-400">Loading match...</div>;
  }

  const inn =
    state.currentInnings === 2 && state.innings2
      ? state.innings2
      : state.innings1;
  const embed = toEmbedUrl(youtubeUrl);

  const striker = inn.batters[inn.strikerId];
  const nonStriker = inn.batters[inn.nonStrikerId];
  const partnershipRuns = (striker?.runs ?? 0) + (nonStriker?.runs ?? 0);
  const partnershipBalls = (striker?.balls ?? 0) + (nonStriker?.balls ?? 0);

  const fowList = Object.values(inn.batters).filter((b) => b.isOut);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-xs text-emerald-400 hover:underline">
            &larr; All Matches
          </Link>
          {reconnecting && (
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
              Reconnecting...
            </span>
          )}
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Viewer sync delay:</span>
          {[0, 3, 5, 10].map((s) => (
            <button
              key={s}
              onClick={() => setSyncDelaySec(s)}
              className={`rounded px-2 py-1 ${
                syncDelaySec === s
                  ? "bg-emerald-500 font-semibold text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {s}s
            </button>
          ))}
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
        {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

      {embed && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-800 bg-black">
          <iframe
            src={embed}
            className="h-full w-full"
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
      )}

      {/* Scoreboard */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-400">
              Innings {inn.inningsNumber} • {state.status.replace("_", " ")}
              {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
            <div className="mt-1 font-mono text-4xl font-bold">
              {inn.runs}/{inn.wickets}{" "}
              <span className="text-lg font-normal text-slate-400">
                ({formatOvers(inn.legalBalls, state.rules.ballsPerOver)} ov)
              </span>
              {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
            {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
          <div className="text-right font-mono text-sm text-slate-300">
            <div>CRR: {calcRunRate(inn.runs, inn.legalBalls, state.rules.ballsPerOver)}</div>
            {inn.target && (
              <div>
                RRR:{" "}
                {calcRequiredRunRate(
                  inn.target,
                  inn.runs,
                  inn.legalBalls,
                  state.rules.overs,
                  state.rules.ballsPerOver
                )}
                {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
            )}
            <div className="text-xs text-slate-400">
              Partnership: {partnershipRuns} ({partnershipBalls})
              {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
            {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

        {/* This Over */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-slate-400">This over:</span>
          {inn.currentOverBalls.map((b, i) => (
            <span
              key={i}
              className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-xs"
            >
              {b}
            </span>
          ))}
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
        {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

      {/* Match Tabs */}
      <div className="flex gap-4 overflow-x-auto border-b border-slate-800 text-sm">
        {MATCH_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap border-b-2 pb-2.5 font-medium transition ${
              activeTab === tab
                ? "border-emerald-400 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Full Scorecard */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Batting Scorecard
          </h3>
          <div className="space-y-2 text-sm">
            {Object.values(inn.batters).map((b) => (
              <div key={b.playerId} className="flex justify-between">
                <span>
                  {b.playerId}
                  {b.playerId === inn.strikerId ? " *" : ""}
                  {b.dismissalText && (
                    <span className="ml-2 text-xs text-slate-400">
                      ({b.dismissalText})
                    </span>
                  )}
                </span>
                <span className="font-mono">
                  {b.runs} ({b.balls}) • SR {calcStrikeRate(b.runs, b.balls)}
                </span>
                {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
            ))}
            {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Bowling Scorecard
          </h3>
          <div className="space-y-2 text-sm">
            {Object.values(inn.bowlers).map((bw) => (
              <div key={bw.playerId} className="flex justify-between">
                <span>{bw.playerId}</span>
                <span className="font-mono">
                  {formatOvers(bw.legalBalls, state.rules.ballsPerOver)}-
                  {bw.maidens}-{bw.runsConceded}-{bw.wickets} • Econ{" "}
                  {calcEconomy(bw.runsConceded, bw.legalBalls, state.rules.ballsPerOver)}
                </span>
                {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
            ))}
            {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
        {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

      {/* Fall of Wickets */}
      {fowList.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Fall of Wickets
          </h3>
          <div className="flex flex-wrap gap-3 text-xs text-slate-300">
            {fowList.map((b, idx) => (
              <span key={b.playerId} className="rounded bg-slate-800 px-2.5 py-1">
                {idx + 1}. {b.playerId} ({b.runs})
              </span>
            ))}
            {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
      )}

      {/* Ball-by-Ball Commentary */}
      <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="sr-only" aria-live="polite">
          {announcement}
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Ball-by-Ball Commentary</h3>
          <div className="flex gap-1.5 text-xs">
            {(["all", "boundaries", "wickets"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`rounded-md px-2.5 py-1 capitalize ${
                  filter === tab
                    ? "bg-emerald-500 font-semibold text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                {tab}
              </button>
            ))}
            {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

        <div className="space-y-2">
          {ballsFeed
            .filter((b) => {
              if (filter === "boundaries") {
                return b.payload.boundary === 4 || b.payload.boundary === 6;
              }
              if (filter === "wickets") {
                return Boolean(b.payload.wicket);
              }
              return true;
            })
            .map((b, idx) => {
              const isWicket = Boolean(b.payload.wicket);
              const isSix = b.payload.boundary === 6;
              const isFour = b.payload.boundary === 4;
              const isWide = (b.payload.wides ?? 0) > 0;
              const isNb = (b.payload.noBalls ?? 0) > 0;

              const badge = isWicket
                ? { text: "W", cls: "bg-rose-600 text-white" }
                : isSix
                  ? { text: "6", cls: "bg-emerald-500 text-slate-950" }
                  : isFour
                    ? { text: "4", cls: "bg-sky-500 text-slate-950" }
                    : isWide
                      ? { text: "WD", cls: "bg-amber-500 text-slate-950" }
                      : isNb
                        ? { text: "NB", cls: "bg-amber-600 text-white" }
                        : { text: String(b.payload.runsBat ?? 0), cls: "bg-slate-800 text-slate-200" };

              return (
                <motion.div
                  key={b.id}
                  initial={idx === 0 ? { opacity: 0, y: -8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${
                    isWicket
                      ? "border-rose-500/40 bg-rose-500/10"
                      : isSix || isFour
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : "border-slate-800 bg-slate-950/60"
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
            })}
          {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>

        {ballsFeed.length >= limit && (
          <button
            onClick={() => setLimit((l) => l + 30)}
            className="w-full rounded-lg border border-slate-700 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            Load more
          </button>
        )}
      </section>
      {(activeTab === "Analysis" ||
        activeTab === "Heroes" ||
        activeTab === "MVP" ||
        activeTab === "Teams" ||
        activeTab === "Gallery") && (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {activeTab} will populate as the match progresses.
        </div>
      )}
    </div>
  );
}
