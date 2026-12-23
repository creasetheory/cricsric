"use client";

import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import {
  tournamentSchema,
  type TournamentFormValues,
} from "@/lib/schemas/forms";

const STEPS = [
  "Basics",
  "Schedule & Place",
  "Format & Rules",
  "Teams & Bulk Players",
];

export function TournamentWizard({
  userId,
  onCreated,
}: {
  userId: string;
  onCreated: () => void;
}) {
  const supabase = createClient();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<TournamentFormValues>({
    resolver: zodResolver(tournamentSchema) as Resolver<TournamentFormValues>,
    defaultValues: {
      name: "",
      short_name: "",
      slug: "",
      category: "open",
      gender: "men",
      visibility: "public",
      status: "upcoming",
      start_date: today,
      end_date: today,
      city: "Bengaluru",
      format_type: "league",
      team_count: 8,
      default_overs: 20,
      balls_per_over: 6,
      players_per_side: 11,
      wide_runs: 1,
      no_ball_runs: 1,
      free_hit: true,
      last_man_stands: false,
      ball_type: "leather",
      terms_accepted: true,
    },
  });

  const nameVal = watch("name");

  function autoSlug() {
    if (!getValues("slug") && nameVal) {
      setValue(
        "slug",
        nameVal
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
          "-" +
          Math.floor(100 + Math.random() * 900)
      );
    }
  }

  async function saveTournament(values: TournamentFormValues, isDraft: boolean) {
    setSaving(true);
    setMsg("");

    const slug =
      values.slug ||
      `${values.short_name.toLowerCase()}-${Date.now().toString().slice(-4)}`;

    const { data: tournament, error } = await supabase
      .from("tournaments")
      .insert({
        owner_id: userId,
        name: values.name,
        short_name: values.short_name.toUpperCase(),
        slug,
        category: values.category,
        gender: values.gender,
        visibility: values.visibility,
        status: isDraft ? "draft" : values.status,
        description: values.description || null,
        season: values.season || null,
        organising_body: values.organising_body || null,
        co_organiser: values.co_organiser || null,
        start_date: values.start_date,
        end_date: values.end_date,
        city: values.city,
        state: values.state || null,
        format_type: values.format_type,
        team_count: values.team_count,
        default_overs: values.default_overs,
        balls_per_over: values.balls_per_over,
        players_per_side: values.players_per_side,
        wide_runs: values.wide_runs,
        no_ball_runs: values.no_ball_runs,
        free_hit: values.free_hit,
        last_man_stands: values.last_man_stands,
        ball_type: values.ball_type,
        terms_accepted: values.terms_accepted,
      })
      .select("id")
      .single();

    if (error || !tournament) {
      setSaving(false);
      setMsg(error?.message ?? "Failed to save tournament");
      return;
    }

    if (values.venue_name) {
      await supabase.from("venues").insert({
        tournament_id: tournament.id,
        name: values.venue_name,
        city: values.city,
      });
    }

    // Create teams & bulk players if provided
    const teamConfigs = [
      { name: values.team_a_name, bulk: values.team_a_players_bulk },
      { name: values.team_b_name, bulk: values.team_b_players_bulk },
    ];

    for (const tc of teamConfigs) {
      if (!tc.name?.trim()) continue;
      const { data: team } = await supabase
        .from("teams")
        .insert({
          tournament_id: tournament.id,
          name: tc.name.trim(),
          short_code: tc.name.trim().slice(0, 3).toUpperCase(),
        })
        .select("id")
        .single();

      if (team && tc.bulk?.trim()) {
        const names = tc.bulk
          .split(/\r?\n/)
          .map((n) => n.trim())
          .filter(Boolean);
        if (names.length > 0) {
          await supabase.from("players").insert(
            names.map((n) => ({
              team_id: team.id,
              name: n,
              role: "batter",
            }))
          );
        }
      }
    }

    setSaving(false);
    setMsg(isDraft ? "Draft saved!" : "Tournament created!");
    onCreated();
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Tournament Setup</h2>
        <div className="flex gap-1.5 text-xs">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-md px-2.5 py-1 ${
                step === idx
                  ? "bg-emerald-500 font-semibold text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="rounded-lg bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleSubmit((vals) => saveTournament(vals, false))}
        className="space-y-4"
      >
        {step === 0 && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-300">
                  Tournament Name *
                </label>
                <input
                  {...register("name")}
                  onBlur={autoSlug}
                  placeholder="CricSric Premier League"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Short Name *
                </label>
                <input
                  {...register("short_name")}
                  placeholder="CSPL"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Slug *</label>
              <input
                {...register("slug")}
                placeholder="cspl-2026"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <details className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <summary className="cursor-pointer text-xs font-medium text-slate-400">
                Optional basics &amp; organiser details
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <select
                  {...register("category")}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="open">Open</option>
                  <option value="corporate">Corporate</option>
                  <option value="school">School</option>
                  <option value="college">College</option>
                  <option value="club">Club</option>
                  <option value="gully">Gully</option>
                </select>
                <select
                  {...register("gender")}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="mixed">Mixed</option>
                </select>
                <input
                  {...register("organising_body")}
                  placeholder="Organising body"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
                <input
                  {...register("season")}
                  placeholder="Season / Year"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </details>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Start Date *
                </label>
                <input
                  type="date"
                  {...register("start_date")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  End Date *
                </label>
                <input
                  type="date"
                  {...register("end_date")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">City *</label>
                <input
                  {...register("city")}
                  placeholder="Bengaluru"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <details className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <summary className="cursor-pointer text-xs font-medium text-slate-400">
                Optional venue &amp; state
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  {...register("venue_name")}
                  placeholder="Primary Venue Name"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
                <input
                  {...register("state")}
                  placeholder="State"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </details>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Format *
                </label>
                <select
                  {...register("format_type")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="league">League</option>
                  <option value="knockout">Knockout</option>
                  <option value="league_plus_knockout">League + Knockout</option>
                  <option value="groups">Groups</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Team Count *
                </label>
                <input
                  type="number"
                  {...register("team_count")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Overs *
                </label>
                <input
                  type="number"
                  {...register("default_overs")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <details className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <summary className="cursor-pointer text-xs font-medium text-slate-400">
                Optional match rules (balls/over, players, extras)
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  {...register("balls_per_over")}
                  placeholder="Balls per over (6)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  {...register("players_per_side")}
                  placeholder="Players per side (11)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
                <select
                  {...register("ball_type")}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="leather">Leather</option>
                  <option value="tennis">Tennis</option>
                  <option value="tape">Tape</option>
                </select>
              </div>
            </details>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" {...register("terms_accepted")} />
              I accept the tournament terms *
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <input
                {...register("team_a_name")}
                placeholder="Team A Name"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
              <textarea
                {...register("team_a_players_bulk")}
                rows={5}
                placeholder="Paste Team A players (one name per line)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs"
              />
            </div>
            <div className="space-y-2">
              <input
                {...register("team_b_name")}
                placeholder="Team B Name"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              />
              <textarea
                {...register("team_b_players_bulk")}
                rows={5}
                placeholder="Paste Team B players (one name per line)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs hover:bg-slate-800"
              >
                Back
              </button>
            )}
            {step < STEPS.length - 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium hover:bg-slate-700"
              >
                Next
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit((vals) => saveTournament(vals, true))}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-800"
            >
              Save Draft
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Publish Tournament"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
