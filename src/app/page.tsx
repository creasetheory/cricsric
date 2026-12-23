import { createClient } from "@/lib/supabase/server";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  let tournaments: Array<{
    id: string;
    slug: string;
    name: string;
    short_name: string;
    city: string | null;
    status: string;
    default_overs: number;
  }> = [];

  let matches: Array<{
    id: string;
    status: string;
    overs: number;
    state: {
      innings1?: { runs: number; wickets: number; legalBalls: number };
      innings2?: { runs: number; wickets: number; legalBalls: number } | null;
      currentInnings?: 1 | 2;
    } | null;
    team_a: { name: string; short_code: string } | null;
    team_b: { name: string; short_code: string } | null;
  }> = [];

  let players: Array<{
    id: string;
    name: string;
    role: string;
    team: { name: string; short_code: string } | null;
  }> = [];

  try {
    const supabase = await createClient();
    const [{ data: tData }, { data: mData }, { data: pData }] = await Promise.all([
      supabase
        .from("tournaments")
        .select("id, slug, name, short_name, city, status, default_overs")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("matches")
        .select(
          "id, status, overs, state, team_a:teams!matches_team_a_id_fkey(name, short_code), team_b:teams!matches_team_b_id_fkey(name, short_code)"
        )
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("players")
        .select("id, name, role, team:teams(name, short_code)")
        .limit(12),
    ]);
    tournaments = tData ?? [];
    matches = (mData as unknown as typeof matches) ?? [];
    players = (pData as unknown as typeof players) ?? [];
  } catch {
    // Supabase not configured
  }

  return (
    <HomeClient
      tournaments={tournaments}
      matches={matches}
      players={players}
    />
  );
}
