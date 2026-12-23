import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z
    .string()
    .min(7, "Valid phone number is required")
    .max(20, "Phone number is too long"),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const tournamentSchema = z.object({
  // Step 1: Basics
  name: z.string().min(2, "Tournament name is required"),
  short_name: z.string().min(2, "Short name is required").max(10),
  slug: z.string().min(2, "Slug is required"),
  category: z.enum(["open", "corporate", "school", "college", "club", "gully"]),
  gender: z.enum(["men", "women", "mixed"]),
  visibility: z.enum(["public", "unlisted"]),
  status: z.enum(["draft", "upcoming", "live", "completed"]),
  description: z.string().optional(),
  season: z.string().optional(),

  // Step 2: Manager & Organiser
  organising_body: z.string().optional(),
  co_organiser: z.string().optional(),

  // Step 3: Schedule & Place
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().min(1, "End date is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().optional(),
  venue_name: z.string().optional(),

  // Step 4: Format & Rules
  format_type: z.enum(["league", "knockout", "league_plus_knockout", "groups"]),
  team_count: z.coerce.number().int().min(2),
  default_overs: z.coerce.number().int().min(1).max(50),
  balls_per_over: z.coerce.number().int().min(4).max(8),
  players_per_side: z.coerce.number().int().min(2).max(15),
  wide_runs: z.coerce.number().int().min(0),
  no_ball_runs: z.coerce.number().int().min(0),
  free_hit: z.boolean(),
  last_man_stands: z.boolean(),
  ball_type: z.enum(["leather", "tennis", "tape"]),
  terms_accepted: z.boolean().refine((v) => v === true, {
    message: "You must accept the terms",
  }),

  // Step 5: Quick Teams & Bulk Players
  team_a_name: z.string().optional(),
  team_a_players_bulk: z.string().optional(),
  team_b_name: z.string().optional(),
  team_b_players_bulk: z.string().optional(),
});

export type TournamentFormValues = z.infer<typeof tournamentSchema>;

export const matchSchema = z
  .object({
    tournament_id: z.string().min(1, "Tournament is required"),
    match_number: z.coerce.number().int().min(1).optional(),
    stage: z.enum([
      "league",
      "quarter_final",
      "semi_final",
      "qualifier",
      "eliminator",
      "final",
    ]),
    team_a_id: z.string().min(1, "Team A is required"),
    team_b_id: z.string().min(1, "Team B is required"),
    match_date: z.string().min(1, "Date is required"),
    start_time: z.string().optional(),
    overs: z.coerce.number().int().min(1).max(50),
    balls_per_over: z.coerce.number().int().min(4).max(8),
    players_per_side: z.coerce.number().int().min(2).max(15),
    team_a_xi: z.array(z.string()),
    team_b_xi: z.array(z.string()),
    toss_winner_id: z.string().optional(),
    toss_decision: z.enum(["bat", "bowl"]).optional(),
    youtube_url: z.string().optional(),
  })
  .refine((d) => d.team_a_id !== d.team_b_id, {
    message: "Team A and Team B cannot be the same",
    path: ["team_b_id"],
  })
  .refine(
    (d) => {
      if (d.team_a_xi.length === 0 && d.team_b_xi.length === 0) return true;
      return (
        d.team_a_xi.length >= d.players_per_side &&
        d.team_b_xi.length >= d.players_per_side
      );
    },
    {
      message: "Playing XI is short of required players per side",
      path: ["team_a_xi"],
    }
  )
  .refine(
    (d) => {
      const setA = new Set(d.team_a_xi);
      return !d.team_b_xi.some((id) => setA.has(id));
    },
    {
      message: "A player cannot be in both playing XIs",
      path: ["team_b_xi"],
    }
  );

export type MatchFormValues = z.infer<typeof matchSchema>;
