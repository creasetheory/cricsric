"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  calcRequiredRunRate,
  calcRunRate,
  formatOvers,
  type MatchState,
} from "@/core";

export default function StadiumPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const [state, setState] = useState<MatchState | null>(null);

  useEffect(() => {
    supabase
      .from("matches")
      .select("state")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data?.state) setState(data.state as MatchState);
      });

    const channel = supabase
      .channel(`stadium-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "matches", filter: `id=eq.${id}` },
        (payload) => {
          setState(payload.new.state as MatchState);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-400">
        Loading stadium screen...
      </div>
    );
  }

  const inn =
    state.currentInnings === 2 && state.innings2
      ? state.innings2
      : state.innings1;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#050811] p-6 sm:p-12">
      <div className="flex items-center justify-between text-sm uppercase tracking-widest text-emerald-400">
        <span>CricSric Stadium</span>
        <span>Innings {inn.inningsNumber}</span>
      </div>

      <div className="my-auto space-y-6 text-center">
        <div className="font-mono text-7xl font-black tracking-tight sm:text-9xl">
          {inn.runs}/{inn.wickets}
        </div>
        <div className="font-mono text-2xl text-slate-300 sm:text-4xl">
          Overs: {formatOvers(inn.legalBalls, state.rules.ballsPerOver)} • CRR:{" "}
          {calcRunRate(inn.runs, inn.legalBalls, state.rules.ballsPerOver)}
        </div>
        {inn.target && (
          <div className="text-xl font-semibold text-amber-400 sm:text-3xl">
            Target {inn.target} • Need {Math.max(0, inn.target - inn.runs)} • RRR{" "}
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

      <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-lg sm:text-2xl">
        <div>
          <span className="text-emerald-400">*</span> {inn.strikerId}:{" "}
          <span className="font-mono font-bold">
            {inn.batters[inn.strikerId]?.runs ?? 0} (
            {inn.batters[inn.strikerId]?.balls ?? 0})
          </span>
        </div>
        <div className="text-right">
          {inn.nonStrikerId}:{" "}
          <span className="font-mono font-bold">
            {inn.batters[inn.nonStrikerId]?.runs ?? 0} (
            {inn.batters[inn.nonStrikerId]?.balls ?? 0})
          </span>
        </div>
      </div>
    </div>
  );
}
