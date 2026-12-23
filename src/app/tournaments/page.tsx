"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

interface TournamentRow {
  id: string;
  name: string;
  short_name: string;
  city: string;
  status: string;
  category: string;
  default_overs: number;
}

export default function TournamentsPage() {
  const supabase = createClient();
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    supabase
      .from("tournaments")
      .select("id, name, short_name, city, status, category, default_overs")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setTournaments((data as TournamentRow[]) ?? []);
        setLoading(false);
      });
  }, [supabase]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournaments.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.short_name.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q)
      );
    });
  }, [tournaments, search, statusFilter]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs text-emerald-400 hover:underline">
            &larr; Home
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Tournaments</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or city..."
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="all">All Status</option>
            <option value="live">Live</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-900" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          No tournaments found.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <Link
              key={t.id}
              href={`/tournaments/${t.id}`}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-emerald-500/50"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{t.name}</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-emerald-400">
                  {t.short_name}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {t.city} • {t.default_overs} overs • {t.category} • {t.status}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
