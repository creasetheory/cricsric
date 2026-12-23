"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  applyBall,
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

  const [state, setState] = useState<MatchState | null>(null);
  const [sheet, setSheet] = useState<SheetType>(null);
  const [extraKind, setExtraKind] = useState<"wide" | "noball" | "bye" | "legbye">("wide");
  const [extraRuns, setExtraRuns] = useState(1);
  const [nextBatter, setNextBatter] = useState("");
  const [newBowler, setNewBowler] = useState("");
  const [strikerInput, setStrikerInput] = useState("Batter 1");
  const [nonStrikerInput, setNonStrikerInput] = useState("Batter 2");
  const [bowlerInput, setBowlerInput] = useState("Bowler 1");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    supabase
      .from("matches")
      .select("id, overs, state")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (!data) return;
        if (data.state) {
          setState(data.state as MatchState);
        } else {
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
      });
  }, [id]);

  async function sendBall(partial: Partial<BallRecord>) {
    if (!state) return;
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
      setState(optimistic);

      const res = await fetch(`/api/matches/${id}/ball`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ballId: crypto.randomUUID(), ball }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.state) setState(data.state);
      } else {
        const err = await res.json();
        setErrorMsg(err.error ?? "Failed to save ball");
      }

      // Prompt for bowler if over just ended
      if (
        optimistic[optimistic.currentInnings === 2 ? "innings2" : "innings1"]
          ?.currentOverBalls.length === 0 &&
        !optimistic[optimistic.currentInnings === 2 ? "innings2" : "innings1"]
          ?.isCompleted
      ) {
        setSheet("bowler");
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Invalid ball");
    }
  }

  async function handleUndo() {
    setErrorMsg("");
    const res = await fetch(`/api/matches/${id}/ball`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      if (data.state) setState(data.state);
    }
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
    return <div className="p-6 text-sm text-slate-400">Loading scorer...</div>;
  }

  const inn =
    state.currentInnings === 2 && state.innings2
      ? state.innings2
      : state.innings1;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-3 py-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <Link href="/admin" className="text-emerald-400 hover:underline">
            &larr; Admin
          </Link>
          <button
            onClick={() => setSheet("toss")}
            className="rounded bg-slate-800 px-2 py-1 text-slate-300"
          >
            Toss / Openers
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-rose-500/15 p-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Score Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-emerald-400">
                Inn {inn.inningsNumber}
                {inn.freeHit ? " • FREE HIT" : ""}
              </div>
              <div className="font-mono text-4xl font-black">
                {inn.runs}/{inn.wickets}{" "}
                <span className="text-base font-normal text-slate-400">
                  ({formatOvers(inn.legalBalls, state.rules.ballsPerOver)})
                </span>
              </div>
            </div>
            {inn.target && (
              <div className="text-right text-xs text-amber-400">
                Target {inn.target}
                <div>Need {Math.max(0, inn.target - inn.runs)}</div>
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-950 p-2">
              <span className="text-emerald-400">*</span> {inn.strikerId}:{" "}
              <span className="font-mono font-bold">
                {inn.batters[inn.strikerId]?.runs ?? 0}(
                {inn.batters[inn.strikerId]?.balls ?? 0})
              </span>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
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

      {/* Phone Keypad */}
      <div className="space-y-2 pt-3">
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((r) => (
            <button
              key={r}
              onClick={() => sendBall({ runsBat: r, ranRuns: r })}
              className="rounded-xl bg-slate-800 py-3.5 font-mono text-xl font-bold active:scale-95"
            >
              {r}
            </button>
          ))}
          <button
            onClick={() => sendBall({ runsBat: 4, boundary: 4 })}
            className="rounded-xl bg-sky-600 py-3.5 font-mono text-xl font-bold active:scale-95"
          >
            4
          </button>
          <button
            onClick={() => sendBall({ runsBat: 5, ranRuns: 5 })}
            className="rounded-xl bg-slate-800 py-3.5 font-mono text-xl font-bold active:scale-95"
          >
            5
          </button>
          <button
            onClick={() => sendBall({ runsBat: 6, boundary: 6 })}
            className="rounded-xl bg-emerald-600 py-3.5 font-mono text-xl font-bold active:scale-95"
          >
            6
          </button>
          <button
            onClick={() => setSheet("wicket")}
            className="rounded-xl bg-rose-600 py-3.5 text-sm font-bold active:scale-95"
          >
            WICKET
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 text-xs font-semibold">
          <button
            onClick={() => {
              setExtraKind("wide");
              setExtraRuns(1);
              setSheet("extra");
            }}
            className="rounded-xl bg-amber-600 py-3"
          >
            Wide
          </button>
          <button
            onClick={() => {
              setExtraKind("noball");
              setExtraRuns(1);
              setSheet("extra");
            }}
            className="rounded-xl bg-amber-700 py-3"
          >
            No Ball
          </button>
          <button
            onClick={() => {
              setExtraKind("bye");
              setExtraRuns(1);
              setSheet("extra");
            }}
            className="rounded-xl bg-slate-800 py-3"
          >
            Bye
          </button>
          <button
            onClick={() => {
              setExtraKind("legbye");
              setExtraRuns(1);
              setSheet("extra");
            }}
            className="rounded-xl bg-slate-800 py-3"
          >
            Leg Bye
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <button
            onClick={() => sendBall({ penalty: 5, isPenaltyOnly: true })}
            className="rounded-xl border border-slate-700 py-2.5"
          >
            +5 Penalty
          </button>
          <button
            onClick={() =>
              sendBall({
                wicket: { type: "retired_hurt", playerOutId: inn.strikerId },
                nextBatterId: nextBatter || `Batter ${inn.wickets + 3}`,
              })
            }
            className="rounded-xl border border-slate-700 py-2.5"
          >
            Retire Hurt
          </button>
          <button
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

      {/* Bottom Sheets */}
      {sheet === "extra" && (
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5 shadow-2xl">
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
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5 shadow-2xl">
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
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5 shadow-2xl">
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
        <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-slate-700 bg-slate-900 p-5 shadow-2xl">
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
