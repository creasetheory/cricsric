"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { formatOvers, type MatchState } from "@/core";

export default function OverlayPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const [state, setState] = useState<MatchState | null>(null);
  const [banner, setBanner] = useState<{ type: string; label: string } | null>(
    null
  );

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
      .channel(`overlay-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "matches", filter: `id=eq.${id}` },
        (payload) => {
          const next = payload.new.state as MatchState;
          setState(next);
          if (
            next.lastEvent &&
            ["four", "six", "wicket", "new_batter"].includes(next.lastEvent.type)
          ) {
            setBanner({ type: next.lastEvent.type, label: next.lastEvent.label });
            setTimeout(() => setBanner(null), 2800);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const inn =
    state?.currentInnings === 2 && state?.innings2
      ? state.innings2
      : state?.innings1;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-transparent">
      {/* Event Banner (transform + opacity only) */}
      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, transform: "translateY(24px) scale(0.95)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(-16px) scale(0.95)" }}
            transition={{ duration: 0.28 }}
            className={`absolute inset-x-0 top-12 mx-auto w-fit rounded-2xl px-10 py-4 text-4xl font-black tracking-wider shadow-2xl ${
              banner.type === "wicket"
                ? "bg-rose-600 text-white"
                : banner.type === "six"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-sky-500 text-slate-950"
            }`}
          >
            {banner.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Score Bug */}
      {inn && (
        <div className="absolute bottom-8 left-8 right-8 flex items-center justify-between rounded-2xl border border-white/15 bg-slate-950/90 px-6 py-4 text-white shadow-2xl backdrop-blur">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs uppercase tracking-widest text-emerald-400">
                LIVE • INN {inn.inningsNumber}
              </div>
              <div className="font-mono text-3xl font-black">
                {inn.runs}/{inn.wickets}{" "}
                <span className="text-lg font-normal text-slate-300">
                  ({formatOvers(inn.legalBalls)})
                </span>
              </div>
            </div>
            <div className="hidden gap-4 text-sm sm:flex">
              <span>
                <strong className="text-emerald-400">*</strong> {inn.strikerId}{" "}
                {inn.batters[inn.strikerId]?.runs ?? 0}(
                {inn.batters[inn.strikerId]?.balls ?? 0})
              </span>
              <span className="text-slate-300">
                {inn.nonStrikerId} {inn.batters[inn.nonStrikerId]?.runs ?? 0}(
                {inn.batters[inn.nonStrikerId]?.balls ?? 0})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {inn.currentOverBalls.map((b, i) => (
              <span
                key={i}
                className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-sm font-bold"
              >
                {b}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
