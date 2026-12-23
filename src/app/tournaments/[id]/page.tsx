"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

interface TournamentDetail {
  id: string;
  owner_id: string;
  name: string;
  short_name: string;
  city: string;
  status: string;
  default_overs: number;
  description: string | null;
}

export default function TournamentPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();

  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [teams, setTeams] = useState<Array<{ id: string; name: string; short_code: string }>>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("upcoming");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user?.id ?? null);
    });
    loadTournament();
  }, [id]);

  async function loadTournament() {
    const [{ data: tData }, { data: tmData }] = await Promise.all([
      supabase
        .from("tournaments")
        .select("id, owner_id, name, short_name, city, status, default_overs, description")
        .eq("id", id)
        .single(),
      supabase.from("teams").select("id, name, short_code").eq("tournament_id", id),
    ]);
    if (tData) {
      setTournament(tData);
      setName(tData.name);
      setCity(tData.city);
      setStatus(tData.status);
    }
    if (tmData) setTeams(tmData);
  }

  async function saveEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!tournament) return;
    await supabase
      .from("tournaments")
      .update({ name, city, status })
      .eq("id", tournament.id);
    setEditing(false);
    loadTournament();
  }

  function shareLink() {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!tournament) {
    return <div className="p-8 text-sm text-slate-400">Loading tournament...</div>;
  }

  const isOwner = userId === tournament.owner_id;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <Link href="/admin" className="text-xs text-emerald-400 hover:underline">
          &larr; Manager Console
        </Link>
        <div className="flex gap-2">
          <button
            onClick={shareLink}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-800"
          >
            {copied ? "Link Copied!" : "Share Tournament"}
          </button>
          {isOwner && (
            <button
              onClick={() => setEditing((v) => !v)}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
            >
              {editing ? "Cancel" : "Edit"}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{tournament.name}</h1>
          <span className="rounded bg-slate-800 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            {tournament.short_name}
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-400">
          {tournament.city} • {tournament.default_overs} overs • {tournament.status}
        </p>
      </div>

      {editing && isOwner && (
        <form
          onSubmit={saveEdits}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-5"
        >
          <h2 className="text-sm font-semibold">Edit Tournament</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="draft">Draft</option>
              <option value="upcoming">Upcoming</option>
              <option value="live">Live</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            Save Changes
          </button>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Teams ({teams.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {teams.map((tm) => (
            <div
              key={tm.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm"
            >
              <span className="font-medium">{tm.name}</span>
              <span className="font-mono text-xs text-slate-400">{tm.short_code}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
