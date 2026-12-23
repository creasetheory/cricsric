"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { calcRunRate, formatOvers, type MatchState } from "@/core";

interface BallFeedItem {
  id: string;
  ball_order: number;
  commentary: string | null;
  payload: {
    runsBat: number;
    wides: number;
    noBalls: number;
    boundary: 4 | 6 | "none";
    wicket: { type: string } | null;
  };
}

export default function CommentaryPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const [state, setState] = useState<MatchState | null>(null);
  const [feed, setFeed] = useState<BallFeedItem[]>([]);

  useEffect(() => {
    supabase
      .from("matches")
      .select("state")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data?.state) setState(data.state as MatchState);
      });

    supabase
      .from("balls")
      .select("id, ball_order, commentary, payload")
      .eq("match_id", id)
      .order("ball_order", { ascending: false })
      .limit(40)
      .then(({ data }) => {
        if (data) setFeed(data as BallFeedItem[]);
      });

    const channel = supabase
      .channel(`commentary-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "balls", filter: `match_id=eq.${id}` },
        () => {
          supabase
            .from("balls")
            .select("id, ball_order, commentary, payload")
            .eq("match_id", id)
            .order("ball_order", { ascending: false })
            .limit(40)
            .then(({ data }) => {
              if (data) setFeed(data as BallFeedItem[]);
            });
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
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href={`/match/${id}`} className="text-xs text-emerald-400 hover:underline">
          &larr; Match View
        </Link>
        <span className="text-xs text-slate-400">Hinglish Live Commentary</span>
      </div>

      {inn && (
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="font-mono text-2xl font-bold">
            {inn.runs}/{inn.wickets}{" "}
            <span className="text-sm font-normal text-slate-400">
              ({formatOvers(inn.legalBalls)})
            </span>
          </div>
          <div className="font-mono text-sm text-slate-300">
            CRR: {calcRunRate(inn.runs, inn.legalBalls)}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {feed.length === 0 ? (
          <p className="text-sm text-slate-400">Waiting for first ball...</p>
        ) : (
          feed.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">Ball #{item.ball_order}</span>
                {item.payload.wicket ? (
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-400">
                    WICKET
                  </span>
                ) : item.payload.boundary !== "none" ? (
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-400">
                    {item.payload.boundary} RUNS
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-slate-100">
                {item.commentary ?? "Gend kheli gayi, score update ho raha hai."}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
