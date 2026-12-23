"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { MatchWizard } from "@/components/admin/MatchWizard";

export default function NewMatchPage() {
  const supabase = createClient();
  const router = useRouter();
  const [tournaments, setTournaments] = useState<
    Array<{
      id: string;
      name: string;
      default_overs?: number;
      balls_per_over?: number;
      players_per_side?: number;
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session?.user) {
        router.replace("/admin");
        return;
      }
      supabase
        .from("tournaments")
        .select("id, name, default_overs, balls_per_over, players_per_side")
        .order("created_at", { ascending: false })
        .then(({ data: tData }) => {
          setTournaments(tData ?? []);
          setLoading(false);
        });
    });
  }, [router, supabase]);

  if (loading) {
    return <div className="p-8 text-sm text-slate-400">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#090d16] px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          <span>&larr;</span>
          <span>Back to Manager Console</span>
        </Link>
        {tournaments.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
            Create a tournament first before creating a match.
          </div>
        ) : (
          <MatchWizard
            tournaments={tournaments}
            onCreated={() => router.push("/admin")}
          />
        )}
      </div>
    </div>
  );
}
