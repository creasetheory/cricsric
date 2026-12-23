"use client";

import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { createInitialInningsState, type MatchState } from "@/core";
import { matchSchema, type MatchFormValues } from "@/lib/schemas/forms";

export function MatchWizard({
  tournaments,
  onCreated,
}: {
  tournaments: Array<{
    id: string;
    name: string;
    default_overs?: number;
    balls_per_over?: number;
    players_per_side?: number;
  }>;
  onCreated: () => void;
}) {
  const supabase = createClient();
  const [teams, setTeams] = useState<Array<{ id: string; name: string }>>([]);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MatchFormValues>({
    resolver: zodResolver(matchSchema) as Resolver<MatchFormValues>,
    defaultValues: {
      tournament_id: tournaments[0]?.id ?? "",
      stage: "league",
      team_a_id: "",
      team_b_id: "",
      match_date: today,
      overs: 20,
      balls_per_over: 6,
      players_per_side: 11,
      team_a_xi: [],
      team_b_xi: [],
      youtube_url: "",
    },
  });

  const tournamentId = watch("tournament_id");

  useEffect(() => {
    if (!tournamentId) return;
    const t = tournaments.find((x) => x.id === tournamentId);
    if (t) {
      if (t.default_overs) setValue("overs", t.default_overs);
      if (t.balls_per_over) setValue("balls_per_over", t.balls_per_over);
      if (t.players_per_side) setValue("players_per_side", t.players_per_side);
    }

    supabase
      .from("teams")
      .select("id, name")
      .eq("tournament_id", tournamentId)
      .then(({ data }) => {
        setTeams(data ?? []);
        if (data && data.length >= 2) {
          setValue("team_a_id", data[0].id);
          setValue("team_b_id", data[1].id);
        }
      });
  }, [tournamentId, tournaments, setValue]);

  async function onSubmit(values: MatchFormValues) {
    setSaving(true);
    setMsg("");

    const initialState: MatchState = {
      matchId: "pending",
      status: "live",
      rules: {
        overs: values.overs,
        ballsPerOver: values.balls_per_over,
        playersPerSide: values.players_per_side,
        wideRuns: 1,
        noBallRuns: 1,
        freeHit: true,
        lastManStands: false,
      },
      currentInnings: 1,
      innings1: createInitialInningsState(
        1,
        values.team_a_id,
        values.team_b_id,
        "Batter 1",
        "Batter 2",
        "Bowler 1"
      ),
      innings2: null,
    };

    const { data, error } = await supabase
      .from("matches")
      .insert({
        tournament_id: values.tournament_id,
        stage: values.stage,
        team_a_id: values.team_a_id,
        team_b_id: values.team_b_id,
        match_date: values.match_date,
        overs: values.overs,
        balls_per_over: values.balls_per_over,
        players_per_side: values.players_per_side,
        status: "live",
        youtube_url: values.youtube_url || null,
        state: initialState,
      })
      .select("id")
      .single();

    setSaving(false);
    if (error) {
      setMsg(error.message);
      return;
    }

    setMsg(`Match created (${data?.id?.slice(0, 8)})`);
    onCreated();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <h2 className="text-lg font-semibold">Match Setup</h2>

      {msg && (
        <div className="rounded-lg bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
          {msg}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-300">
            Tournament *
          </label>
          <select
            {...register("tournament_id")}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">Date *</label>
          <input
            type="date"
            {...register("match_date")}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-300">Team A *</label>
          <select
            {...register("team_a_id")}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            {teams.map((tm) => (
              <option key={tm.id} value={tm.id}>
                {tm.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">Team B *</label>
          <select
            {...register("team_b_id")}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            {teams.map((tm) => (
              <option key={tm.id} value={tm.id}>
                {tm.name}
              </option>
            ))}
          </select>
          {errors.team_b_id && (
            <p className="mt-1 text-xs text-rose-400">
              {errors.team_b_id.message}
            </p>
          )}
        </div>
      </div>

      <details className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-400">
          Rules &amp; Broadcast (copied from tournament)
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <input
            type="number"
            {...register("overs")}
            placeholder="Overs"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="number"
            {...register("balls_per_over")}
            placeholder="Balls/Over"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            {...register("youtube_url")}
            placeholder="YouTube Live URL"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
        </div>
      </details>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
      >
        {saving ? "Creating..." : "Create Match"}
      </button>
    </form>
  );
}
