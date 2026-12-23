"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MoreVertical } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatOvers } from "@/core";
import { MobileBottomNav } from "@/components/AppNav";

interface MatchRow {
  id: string;
  tournament_id: string;
  match_number: number | null;
  stage: string;
  match_date: string;
  overs: number;
  status: string;
  result_text: string | null;
  state: {
    innings1?: { runs: number; wickets: number; legalBalls: number };
    innings2?: { runs: number; wickets: number; legalBalls: number } | null;
    currentInnings?: 1 | 2;
  } | null;
  tournament: { id: string; name: string; short_name: string } | null;
  team_a: { name: string; short_code: string } | null;
  team_b: { name: string; short_code: string } | null;
}

function MatchesContent() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<"live" | "upcoming" | "recent">(
    (searchParams.get("tab") as "live" | "upcoming" | "recent") || "live"
  );

  function switchTab(tab: "live" | "upcoming" | "recent") {
    setActiveTab(tab);
    window.history.replaceState(null, "", `/matches?tab=${tab}`);
  }

  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState("");

  function copyShareUrl(path: string) {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(url);
    setCopiedMsg(`Copied ${path}`);
    setOpenMenuId(null);
    setTimeout(() => setCopiedMsg(""), 2000);
  }

  useEffect(() => {
    supabase
      .from("matches")
      .select(
        "id, tournament_id, match_number, stage, match_date, overs, status, result_text, state, tournament:tournaments(id, name, short_name), team_a:teams!matches_team_a_id_fkey(name, short_code), team_b:teams!matches_team_b_id_fkey(name, short_code)"
      )
      .order("match_date", { ascending: false })
      .then(({ data }) => {
        setMatches((data as unknown as MatchRow[]) ?? []);
        setLoading(false);
      });
  }, [supabase]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((m) => {
      const tabMatch =
        activeTab === "live"
          ? ["live", "innings_break", "delayed", "stopped"].includes(m.status)
          : activeTab === "upcoming"
            ? m.status === "scheduled"
            : ["completed", "abandoned"].includes(m.status);
      if (!tabMatch) return false;
      if (!q) return true;
      return (
        (m.tournament?.name ?? "").toLowerCase().includes(q) ||
        (m.team_a?.name ?? "").toLowerCase().includes(q) ||
        (m.team_b?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [matches, activeTab, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; id: string; items: MatchRow[] }>();
    for (const m of filtered) {
      const tId = m.tournament?.id ?? m.tournament_id;
      const tName = m.tournament?.name ?? "Tournament";
      if (!map.has(tId)) map.set(tId, { id: tId, name: tName, items: [] });
      map.get(tId)!.items.push(m);
    }
    return Array.from(map.values());
  }, [filtered]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs text-emerald-400 hover:underline">
            &larr; Home
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Matches</h1>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by team or tournament..."
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm sm:w-64"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-3 text-sm">
        {(["live", "upcoming", "recent"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => switchTab(tab)}
            className={`rounded-lg px-4 py-1.5 capitalize ${
              activeTab === tab
                ? "bg-emerald-500 font-semibold text-slate-950"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-xl bg-slate-900" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          No {activeTab} matches found.
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map((group) => (
            <section key={group.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <Link
                  href={`/tournaments/${group.id}`}
                  className="text-sm font-semibold text-emerald-400 hover:underline"
                >
                  {group.name}
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.items.map((m) => {
                  const inn =
                    m.state?.currentInnings === 2 && m.state?.innings2
                      ? m.state.innings2
                      : m.state?.innings1;
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                    >
                      <div className="relative flex items-center justify-between text-xs text-slate-400">
                        <span>
                          {m.match_number ? `Match ${m.match_number} • ` : ""}
                          {m.stage.replace("_", " ")} • {m.overs} ov
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="uppercase text-emerald-400">
                            {m.status.replace("_", " ")}
                          </span>
                          <button
                            onClick={() =>
                              setOpenMenuId(openMenuId === m.id ? null : m.id)
                            }
                            aria-label="Match actions"
                            className="rounded-full p-1 hover:bg-slate-800"
                          >
                            <MoreVertical className="h-4 w-4 text-slate-300" />
                          </button>
                        </div>

                        {openMenuId === m.id && (
                          <div className="absolute right-0 top-7 z-30 w-48 rounded-xl border border-slate-700 bg-slate-950 p-1.5 text-xs shadow-2xl">
                            <Link
                              href={`/score/${m.id}`}
                              className="block rounded-lg px-3 py-2 font-semibold text-[#10f473] hover:bg-slate-900"
                            >
                              Start Scoring
                            </Link>
                            <button
                              onClick={() => copyShareUrl(`/match/${m.id}`)}
                              className="block w-full rounded-lg px-3 py-2 text-left text-slate-200 hover:bg-slate-900"
                            >
                              Copy Match Link
                            </button>
                            <button
                              onClick={() => copyShareUrl(`/commentary/${m.id}`)}
                              className="block w-full rounded-lg px-3 py-2 text-left text-slate-200 hover:bg-slate-900"
                            >
                              Copy Commentary Link
                            </button>
                            <button
                              onClick={() => copyShareUrl(`/overlay/${m.id}`)}
                              className="block w-full rounded-lg px-3 py-2 text-left text-slate-200 hover:bg-slate-900"
                            >
                              Copy OBS Overlay Link
                            </button>
                            <button
                              onClick={() => copyShareUrl(`/stadium/${m.id}`)}
                              className="block w-full rounded-lg px-3 py-2 text-left text-slate-200 hover:bg-slate-900"
                            >
                              Copy Stadium Link
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between font-semibold">
                        <span>{m.team_a?.name ?? "Team A"}</span>
                        <span className="text-xs text-slate-500">vs</span>
                        <span>{m.team_b?.name ?? "Team B"}</span>
                      </div>

                      {inn && (
                        <div className="mt-2 font-mono text-lg font-bold">
                          {inn.runs}/{inn.wickets}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            ({formatOvers(inn.legalBalls)})
                          </span>
                        </div>
                      )}

                      {m.result_text && (
                        <p className="mt-2 text-xs text-amber-400">{m.result_text}</p>
                      )}

                      <div className="mt-4 flex gap-2 text-xs">
                        <Link
                          href={`/match/${m.id}?tab=live`}
                          className="rounded bg-slate-800 px-2.5 py-1 hover:bg-slate-700"
                        >
                          Live
                        </Link>
                        <Link
                          href={`/match/${m.id}?tab=scorecard`}
                          className="rounded bg-slate-800 px-2.5 py-1 hover:bg-slate-700"
                        >
                          Scorecard
                        </Link>
                        <Link
                          href={`/match/${m.id}?tab=commentary`}
                          className="rounded bg-slate-800 px-2.5 py-1 hover:bg-slate-700"
                        >
                          Commentary
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
      {copiedMsg && (
        <div className="fixed bottom-16 right-4 z-50 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950">
          {copiedMsg}
        </div>
      )}
      <MobileBottomNav />
    </div>
  );
}

export default function MatchesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-400">Loading...</div>}>
      <MatchesContent />
    </Suspense>
  );
}
