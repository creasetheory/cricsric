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
  slug: string;
  city: string;
  status: string;
  default_overs: number;
  start_date: string;
  end_date: string;
  description: string | null;
}

const TABS = [
  "Home",
  "Matches",
  "Table",
  "Stats",
  "Squads",
  "News",
  "Venues",
  "Videos",
  "Photos",
] as const;

type TabName = (typeof TABS)[number];

export default function TournamentPage() {
  const { slug } = useParams<{ slug: string }>();
  const supabase = createClient();

  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [teams, setTeams] = useState<Array<{ id: string; name: string; short_code: string }>>([]);
  const [matches, setMatches] = useState<Array<{ id: string; status: string; overs: number; match_date: string }>>([]);
  const [venues, setVenues] = useState<Array<{ id: string; name: string; city: string | null }>>([]);
  const [news, setNews] = useState<Array<{ id: string; title: string; body: string | null }>>([]);
  const [activeTab, setActiveTab] = useState<TabName>("Home");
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
  }, [slug]);

  async function loadTournament() {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
    const { data: tData } = await supabase
      .from("tournaments")
      .select("id, owner_id, name, short_name, slug, city, status, default_overs, start_date, end_date, description")
      .eq(isUuid ? "id" : "slug", slug)
      .single();

    if (!tData) return;
    setTournament(tData);
    setName(tData.name);
    setCity(tData.city);
    setStatus(tData.status);

    const [{ data: tmData }, { data: mData }, { data: vData }, { data: nData }] =
      await Promise.all([
        supabase.from("teams").select("id, name, short_code").eq("tournament_id", tData.id),
        supabase.from("matches").select("id, status, overs, match_date").eq("tournament_id", tData.id),
        supabase.from("venues").select("id, name, city").eq("tournament_id", tData.id),
        supabase.from("news").select("id, title, body").eq("tournament_id", tData.id),
      ]);
    if (tmData) setTeams(tmData);
    if (mData) setMatches(mData);
    if (vData) setVenues(vData);
    if (nData) setNews(nData);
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
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-10 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  const isOwner = userId === tournament.owner_id;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
          >
            <span>&larr;</span>
            <span>Back to Home</span>
          </Link>
          <div className="flex gap-2">
            <button
              onClick={shareLink}
              className="rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              {copied ? "Link Copied!" : "Share"}
            </button>
            {isOwner && (
              <button
                onClick={() => setEditing((v) => !v)}
                className="rounded-full bg-[#10f473] px-4 py-2 text-xs font-bold text-neutral-950 transition hover:opacity-90"
              >
                {editing ? "Cancel" : "Edit"}
              </button>
            )}
          </div>
        </div>

        {/* Tournament Header */}
        <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-400">
              {tournament.short_name}
            </span>
            <span className="rounded-full border border-slate-700 px-3 py-1 text-xs capitalize text-slate-300">
              {tournament.status}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            {tournament.name}
          </h1>
          <p className="mt-2 text-xs text-slate-400 sm:text-sm">
            {matches.length} Matches • {tournament.default_overs} Overs • {tournament.start_date} – {tournament.end_date} • {tournament.city}
          </p>
        </div>

        {/* 9 Tabs */}
        <div className="flex gap-4 overflow-x-auto border-b border-slate-800 text-sm">
          {TABS.map((tab) => (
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

        {editing && isOwner && (
          <form
            onSubmit={saveEdits}
            className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5"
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

        {/* Tab Content */}
        {activeTab === "Home" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="text-xs text-slate-400">Teams</div>
              <div className="mt-1 font-mono text-2xl font-bold">{teams.length}</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="text-xs text-slate-400">Matches</div>
              <div className="mt-1 font-mono text-2xl font-bold">{matches.length}</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="text-xs text-slate-400">Format</div>
              <div className="mt-1 font-mono text-2xl font-bold">
                {tournament.default_overs} Overs
              </div>
            </div>
          </div>
        )}

        {activeTab === "Matches" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {matches.length === 0 ? (
              <p className="text-sm text-slate-400">No matches scheduled yet.</p>
            ) : (
              matches.map((m) => (
                <Link
                  key={m.id}
                  href={`/match/${m.id}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm hover:border-emerald-500/50"
                >
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>{m.match_date}</span>
                    <span className="uppercase text-emerald-400">{m.status}</span>
                  </div>
                  <div className="mt-2 font-semibold">{m.overs} Overs Match</div>
                </Link>
              ))
            )}
          </div>
        )}

        {activeTab === "Table" && (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">P</th>
                  <th className="px-4 py-3">W</th>
                  <th className="px-4 py-3">L</th>
                  <th className="px-4 py-3">Pts</th>
                  <th className="px-4 py-3">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {teams.map((tm) => (
                  <tr key={tm.id}>
                    <td className="px-4 py-3 font-medium">{tm.name}</td>
                    <td className="px-4 py-3 font-mono">0</td>
                    <td className="px-4 py-3 font-mono">0</td>
                    <td className="px-4 py-3 font-mono">0</td>
                    <td className="px-4 py-3 font-mono font-bold">0</td>
                    <td className="px-4 py-3 font-mono">0.000</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "Squads" && (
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
        )}

        {activeTab === "Venues" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {venues.length === 0 ? (
              <p className="text-sm text-slate-400">No venues added yet.</p>
            ) : (
              venues.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm"
                >
                  <div className="font-semibold">{v.name}</div>
                  {v.city && <div className="text-xs text-slate-400">{v.city}</div>}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "News" && (
          <div className="space-y-3">
            {news.length === 0 ? (
              <p className="text-sm text-slate-400">No news posted yet.</p>
            ) : (
              news.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                >
                  <div className="font-semibold">{n.title}</div>
                  {n.body && <p className="mt-1 text-xs text-slate-400">{n.body}</p>}
                </div>
              ))
            )}
          </div>
        )}

        {(activeTab === "Stats" || activeTab === "Videos" || activeTab === "Photos") && (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            {activeTab} will populate as matches are played.
          </div>
        )}
      </div>
    </div>
  );
}
