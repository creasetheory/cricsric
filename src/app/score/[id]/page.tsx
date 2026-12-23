"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  applyBall,
  calcEconomy,
  calcStrikeRate,
  createInitialInningsState,
  formatOvers,
  type BallRecord,
  type MatchState,
  type WicketType,
} from "@/core";

type SheetType = "extra" | "wicket" | "bowler" | "toss" | null;

export default function ScorerPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<0 | 1 | 2>(0);
  const [state, setState] = useState<MatchState | null>(null);
  const [history, setHistory] = useState<Array<{ id: string; ball_order: number; payload: BallRecord }>>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"Saved" | "Saving..." | "Offline">("Saved");
  const [errorMsg, setErrorMsg] = useState("");

  const [sheet, setSheet] = useState<SheetType>(null);
  const [extraKind, setExtraKind] = useState<"wide" | "noball" | "bye" | "legbye">("wide");
  const [extraRuns, setExtraRuns] = useState(1);
  const [nextBatter, setNextBatter] = useState("");
  const [newBowler, setNewBowler] = useState("");
  const [strikerInput, setStrikerInput] = useState("Batter 1");
  const [nonStrikerInput, setNonStrikerInput] = useState("Batter 2");
  const [bowlerInput, setBowlerInput] = useState("Bowler 1");

  // Wake Lock & Online/Offline status
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    if ("wakeLock" in navigator) {
      (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock
        .request("screen")
        .then((wl) => {
          wakeLock = wl;
        })
        .catch(() => {});
    }

    const onOnline = () => setSaveStatus("Saved");
    const onOffline = () => setSaveStatus("Offline");
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if (!navigator.onLine) setSaveStatus("Offline");

    return () => {
      wakeLock?.release().catch(() => {});
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    loadMatch();
  }, [id]);

  async function loadMatch() {
    const [{ data }, { data: bData }] = await Promise.all([
      supabase.from("matches").select("id, overs, state").eq("id", id).single(),
      supabase
        .from("balls")
        .select("id, ball_order, payload")
        .eq("match_id", id)
        .order("ball_order", { ascending: false })
        .limit(60),
    ]);

    if (data?.state) {
      setState(data.state as MatchState);
    } else if (data) {
      setState({
        matchId: id,
        status: "scheduled",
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
          "teamA",
          "teamB",
          "Batter 1",
          "Batter 2",
          "Bowler 1"
        ),
        innings2: null,
      });
      setSheet("toss");
    }

    if (bData) {
      setHistory(bData as unknown as typeof history);
    }
  }

  function goToTab(idx: 0 | 1 | 2) {
    setActiveTab(idx);
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
    }
  }

  async function sendBall(partial: Partial<BallRecord>) {
    if (!state || isSaving) return;
    if (!navigator.onLine) {
      setSaveStatus("Offline");
      setErrorMsg("Offline: reconnect before scoring");
      return;
    }

    setIsSaving(true);
    setSaveStatus("Saving...");
    setErrorMsg("");

    const inn =
      state.currentInnings === 2 && state.innings2
        ? state.innings2
        : state.innings1;

    const ball: BallRecord = {
      innings: state.currentInnings,
      runsBat: 0,
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      penalty: 0,
      ranRuns: 0,
      boundary: "none",
      wicket: null,
      strikerId: inn.strikerId,
      nonStrikerId: inn.nonStrikerId,
      bowlerId: inn.bowlerId,
      ...partial,
    };

    try {
      const optimistic = applyBall(state, ball);
      const res = await fetch(`/api/matches/${id}/ball`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ballId: crypto.randomUUID(), ball }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error ?? "Failed to save ball");
        setSaveStatus("Saved");
        setIsSaving(false);
        return;
      }

      const data = await res.json();
      setState(data.state ?? optimistic);
      setSaveStatus("Saved");
      loadMatch();

      const nextInn =
        optimistic.currentInnings === 2 && optimistic.innings2
          ? optimistic.innings2
          : optimistic.innings1;
      if (nextInn.currentOverBalls.length === 0 && !nextInn.isCompleted) {
        setSheet("bowler");
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Invalid ball");
      setSaveStatus("Saved");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUndo() {
    if (isSaving) return;
    setIsSaving(true);
    setSaveStatus("Saving...");
    const res = await fetch(`/api/matches/${id}/ball`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      if (data.state) setState(data.state);
      loadMatch();
    }
    setSaveStatus("Saved");
    setIsSaving(false);
  }

  function swapStrike() {
    if (!state) return;
    const key = state.currentInnings === 2 ? "innings2" : "innings1";
    const inn = state[key];
    if (!inn) return;
    setState({
      ...state,
      [key]: {
        ...inn,
        strikerId: inn.nonStrikerId,
        nonStrikerId: inn.strikerId,
      },
    });
  }

  function endInnings() {
    if (!state) return;
    if (!window.confirm("End the current innings?")) return;
    if (state.currentInnings === 1) {
      setState({
        ...state,
        status: "live",
        currentInnings: 2,
        innings2: createInitialInningsState(
          2,
          state.innings1.bowlingTeamId,
          state.innings1.battingTeamId,
          "Batter B1",
          "Batter B2",
          "Bowler A1",
          state.innings1.runs + 1
        ),
      });
    } else {
      setState({ ...state, status: "completed" });
    }
  }

  if (!state) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#090d16] text-sm text-slate-400">
        Loading scorer...
      </div>
    );
  }

  const inn =
    state.currentInnings === 2 && state.innings2
      ? state.innings2
      : state.innings1;
  const oversStr = formatOvers(inn.legalBalls, state.rules.ballsPerOver);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#090d16] text-slate-100">
      {/* Top Tab Bar + Save Status (No Site Nav) */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-3 py-2">
        <div className="flex gap-2 text-xs font-semibold">
          {(["Scoring", "Scorecard", "History"] as const).map((label, idx) => (
            <button
              key={label}
              onClick={() => goToTab(idx as 0 | 1 | 2)}
              className={`rounded-full px-3 py-1.5 ${
                activeTab === idx
                  ? "bg-[#10f473] text-neutral-950"
                  : "text-slate-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            saveStatus === "Offline"
              ? "bg-rose-500/20 text-rose-300"
              : saveStatus === "Saving..."
                ? "bg-amber-500/20 text-amber-300"
                : "bg-emerald-500/20 text-emerald-300"
          }`}
        >
          {saveStatus}
        </span>
      </div>

      {/* 3 Swipeable CSS Scroll-Snap Pages */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const idx = Math.round(el.scrollLeft / el.clientWidth) as 0 | 1 | 2;
          if (idx !== activeTab) setActiveTab(idx);
        }}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {/* PAGE 1: SCORING */}
        <section className="flex h-full w-screen shrink-0 snap-start flex-col justify-between p-3">
          <div className="space-y-2">
            {errorMsg && (
              <div className="rounded-lg bg-rose-500/15 p-2 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-[11px] uppercase text-emerald-400">
                    Inn {inn.inningsNumber}
                    {inn.freeHit ? " • FREE HIT" : ""}
                  </div>
                  <div className="font-mono text-4xl font-black">
                    {inn.runs}/{inn.wickets}{" "}
                    <span className="text-base font-normal text-slate-400">
                      ({oversStr})
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSheet("toss")}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-300"
                >
                  Openers
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-slate-950 p-2">
                  <span className="text-emerald-400">*</span> {inn.strikerId}:{" "}
                  <span className="font-mono font-bold">
                    {inn.batters[inn.strikerId]?.runs ?? 0}(
                    {inn.batters[inn.strikerId]?.balls ?? 0})
                  </span>
                </div>
                <div className="rounded bg-slate-950 p-2">
                  {inn.nonStrikerId}:{" "}
                  <span className="font-mono font-bold">
                    {inn.batters[inn.nonStrikerId]?.runs ?? 0}(
                    {inn.batters[inn.nonStrikerId]?.balls ?? 0})
                  </span>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Bowler: {inn.bowlerId}</span>
                <div className="flex gap-1">
                  {inn.currentOverBalls.map((c, i) => (
                    <span key={i} className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((r) => (
                <button
                  key={r}
                  disabled={isSaving}
                  onClick={() => sendBall({ runsBat: r, ranRuns: r })}
                  className="rounded-xl bg-slate-800 py-3.5 font-mono text-xl font-bold active:scale-95 disabled:opacity-50"
                >
                  {r}
                </button>
              ))}
              <button
                disabled={isSaving}
                onClick={() => sendBall({ runsBat: 4, boundary: 4 })}
                className="rounded-xl bg-sky-600 py-3.5 font-mono text-xl font-bold active:scale-95 disabled:opacity-50"
              >
                4
              </button>
              <button
                disabled={isSaving}
                onClick={() => sendBall({ runsBat: 5, ranRuns: 5 })}
                className="rounded-xl bg-slate-800 py-3.5 font-mono text-xl font-bold active:scale-95 disabled:opacity-50"
              >
                5
              </button>
              <button
                disabled={isSaving}
                onClick={() => sendBall({ runsBat: 6, boundary: 6 })}
                className="rounded-xl bg-emerald-600 py-3.5 font-mono text-xl font-bold active:scale-95 disabled:opacity-50"
              >
                6
              </button>
              <button
                disabled={isSaving}
                onClick={() => setSheet("wicket")}
                className="rounded-xl bg-rose-600 py-3.5 text-sm font-bold active:scale-95 disabled:opacity-50"
              >
                WICKET
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 text-xs font-semibold">
              <button
                disabled={isSaving}
                onClick={() => {
                  setExtraKind("wide");
                  setExtraRuns(1);
                  setSheet("extra");
                }}
                className="rounded-xl bg-amber-600 py-3 disabled:opacity-50"
              >
                Wide
              </button>
              <button
                disabled={isSaving}
                onClick={() => {
                  setExtraKind("noball");
                  setExtraRuns(1);
                  setSheet("extra");
                }}
                className="rounded-xl bg-amber-700 py-3 disabled:opacity-50"
              >
                No Ball
              </button>
              <button
                disabled={isSaving}
                onClick={() => {
                  setExtraKind("bye");
                  setExtraRuns(1);
                  setSheet("extra");
                }}
                className="rounded-xl bg-slate-800 py-3 disabled:opacity-50"
              >
                Bye
              </button>
              <button
                disabled={isSaving}
                onClick={() => {
                  setExtraKind("legbye");
                  setExtraRuns(1);
                  setSheet("extra");
                }}
                className="rounded-xl bg-slate-800 py-3 disabled:opacity-50"
              >
                Leg Bye
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                disabled={isSaving}
                onClick={() => sendBall({ penalty: 5, isPenaltyOnly: true })}
                className="rounded-xl border border-slate-700 py-2.5"
              >
                +5 Penalty
              </button>
              <button
                disabled={isSaving}
                onClick={() =>
                  sendBall({
                    wicket: { type: "retired_hurt", playerOutId: inn.strikerId },
                    nextBatterId: nextBatter || `Batter ${inn.wickets + 3}`,
                  })
                }
                className="rounded-xl border border-slate-700 py-2.5"
              >
                Retire
              </button>
              <button
                disabled={isSaving}
                onClick={handleUndo}
                className="rounded-xl border border-slate-700 py-2.5 font-semibold"
              >
                Undo
              </button>
              <button
                onClick={swapStrike}
                className="rounded-xl border border-slate-700 py-2.5"
              >
                Swap Strike
              </button>
              <button
                onClick={() => setSheet("bowler")}
                className="rounded-xl border border-slate-700 py-2.5"
              >
                Change Bowler
              </button>
              <button
                onClick={endInnings}
                className="rounded-xl border border-rose-500/40 py-2.5 text-rose-300"
              >
                End Innings
              </button>
            </div>
          </div>
        </section>

        {/* PAGE 2: SCORECARD */}
        <section className="h-full w-screen shrink-0 snap-start overflow-y-auto p-4 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase text-slate-400">
              Batting
            </h3>
            <div className="space-y-2 text-sm">
              {Object.values(inn.batters).map((b) => (
                <div key={b.playerId} className="flex justify-between">
                  <span>{b.playerId}</span>
                  <span className="font-mono">
                    {b.runs} ({b.balls}) • SR {calcStrikeRate(b.runs, b.balls)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase text-slate-400">
              Bowling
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
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PAGE 3: HISTORY */}
        <section className="h-full w-screen shrink-0 snap-start overflow-y-auto p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase text-slate-400">
              Ball History
            </h3>
            {history.length > 0 && (
              <button
                disabled={isSaving}
                onClick={handleUndo}
                className="rounded-lg bg-rose-600/20 px-3 py-1 text-xs font-semibold text-rose-300"
              >
                Undo Latest
              </button>
            )}
          </div>
          {history.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs"
            >
              <span className="font-mono text-slate-400">#{h.ball_order}</span>
              <span>
                {h.payload.strikerId} • {h.payload.runsBat} runs
                {h.payload.wides ? ` + ${h.payload.wides}wd` : ""}
                {h.payload.noBalls ? ` + ${h.payload.noBalls}nb` : ""}
                {h.payload.wicket ? ` • ${h.payload.wicket.type}` : ""}
              </span>
            </div>
          ))}
        </section>
      </div>

      {/* Bottom Sheets */}
      {sheet === "extra" && (
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold capitalize">{extraKind} Details</h3>
          <div className="mt-3 flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setExtraRuns(n)}
                className={`flex-1 rounded-lg py-2 font-mono font-bold ${
                  extraRuns === n ? "bg-emerald-500 text-slate-950" : "bg-slate-800"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setSheet(null)}
              className="flex-1 rounded-lg border border-slate-700 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (extraKind === "wide") {
                  sendBall({ wides: extraRuns, ranRuns: Math.max(0, extraRuns - 1) });
                } else if (extraKind === "noball") {
                  sendBall({ noBalls: 1, runsBat: Math.max(0, extraRuns - 1) });
                } else if (extraKind === "bye") {
                  sendBall({ byes: extraRuns, ranRuns: extraRuns });
                } else {
                  sendBall({ legByes: extraRuns, ranRuns: extraRuns });
                }
                setSheet(null);
              }}
              className="flex-1 rounded-lg bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {sheet === "wicket" && (
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-rose-400">Wicket Details</h3>
          <input
            placeholder="Next batter name"
            value={nextBatter}
            onChange={(e) => setNextBatter(e.target.value)}
            className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            {(
              ["bowled", "caught", "lbw", "run_out", "stumped", "hit_wicket"] as WicketType[]
            ).map((wt) => (
              <button
                key={wt}
                onClick={() => {
                  sendBall({
                    wicket: { type: wt, playerOutId: inn.strikerId },
                    nextBatterId: nextBatter || `Batter ${inn.wickets + 3}`,
                  });
                  setNextBatter("");
                  setSheet(null);
                }}
                className="rounded-lg bg-rose-600/25 py-2 font-semibold uppercase text-rose-300"
              >
                {wt.replace("_", " ")}
              </button>
            ))}
          </div>
          <button
            onClick={() => setSheet(null)}
            className="mt-3 w-full text-xs text-slate-400 underline"
          >
            Cancel
          </button>
        </div>
      )}

      {sheet === "bowler" && (
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold">Next Bowler</h3>
          <input
            placeholder="Bowler name"
            value={newBowler}
            onChange={(e) => setNewBowler(e.target.value)}
            className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setSheet(null)}
              className="flex-1 rounded-lg border border-slate-700 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                const key = state.currentInnings === 2 ? "innings2" : "innings1";
                const currentInn = state[key];
                if (currentInn && newBowler.trim()) {
                  setState({
                    ...state,
                    [key]: { ...currentInn, bowlerId: newBowler.trim() },
                  });
                }
                setNewBowler("");
                setSheet(null);
              }}
              className="flex-1 rounded-lg bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
            >
              Set Bowler
            </button>
          </div>
        </div>
      )}

      {sheet === "toss" && (
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold">Toss &amp; Openers</h3>
          <div className="mt-3 space-y-2">
            <input
              placeholder="Opening Striker"
              value={strikerInput}
              onChange={(e) => setStrikerInput(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              placeholder="Non-Striker"
              value={nonStrikerInput}
              onChange={(e) => setNonStrikerInput(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              placeholder="Opening Bowler"
              value={bowlerInput}
              onChange={(e) => setBowlerInput(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setSheet(null)}
              className="flex-1 rounded-lg border border-slate-700 py-2 text-xs"
            >
              Close
            </button>
            <button
              onClick={() => {
                setState({
                  ...state,
                  status: "live",
                  innings1: createInitialInningsState(
                    1,
                    state.innings1.battingTeamId,
                    state.innings1.bowlingTeamId,
                    strikerInput,
                    nonStrikerInput,
                    bowlerInput
                  ),
                });
                setSheet(null);
              }}
              className="flex-1 rounded-lg bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
            >
              Start Match
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
