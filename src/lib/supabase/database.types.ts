export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          phone: string | null;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          phone?: string | null;
          email?: string | null;
        };
        Update: {
          name?: string;
          phone?: string | null;
          email?: string | null;
        };
      };
      tournaments: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          short_name: string;
          slug: string;
          logo_url: string | null;
          banner_url: string | null;
          description: string | null;
          season: string | null;
          category: "open" | "corporate" | "school" | "college" | "club" | "gully";
          gender: "men" | "women" | "mixed";
          visibility: "public" | "unlisted";
          status: "draft" | "upcoming" | "live" | "completed";
          start_date: string;
          end_date: string;
          city: string;
          default_overs: number;
          balls_per_over: number;
          players_per_side: number;
          created_at: string;
        };
      };
      venues: {
        Row: {
          id: string;
          tournament_id: string;
          name: string;
          city: string | null;
          floodlights: boolean;
          created_at: string;
        };
      };
      teams: {
        Row: {
          id: string;
          tournament_id: string;
          name: string;
          short_code: string;
          primary_color: string;
          secondary_color: string;
          created_at: string;
        };
      };
      players: {
        Row: {
          id: string;
          team_id: string;
          name: string;
          jersey_number: number | null;
          role: "batter" | "bowler" | "all-rounder" | "wicketkeeper";
          is_captain: boolean;
          is_keeper: boolean;
          created_at: string;
        };
      };
      officials: {
        Row: {
          id: string;
          tournament_id: string;
          name: string;
          role: "umpire" | "third_umpire" | "referee" | "scorer" | "commentator";
          created_at: string;
        };
      };
      sponsors: {
        Row: {
          id: string;
          tournament_id: string;
          name: string;
          logo_url: string;
          tier: "title" | "co-sponsor" | "associate" | "partner";
          rotation_seconds: number;
          created_at: string;
        };
      };
      matches: {
        Row: {
          id: string;
          tournament_id: string;
          team_a_id: string;
          team_b_id: string;
          venue_id: string | null;
          overs: number;
          status:
            | "scheduled"
            | "live"
            | "innings_break"
            | "delayed"
            | "stopped"
            | "completed"
            | "abandoned";
          youtube_url: string | null;
          state: Json | null;
          created_at: string;
        };
      };
      match_squads: {
        Row: {
          id: string;
          match_id: string;
          team_id: string;
          player_id: string;
          is_playing_xi: boolean;
          is_captain: boolean;
          is_keeper: boolean;
        };
      };
      innings: {
        Row: {
          id: string;
          match_id: string;
          innings_number: 1 | 2;
          batting_team_id: string;
          bowling_team_id: string;
          runs: number;
          wickets: number;
          legal_balls: number;
          target: number | null;
          is_completed: boolean;
        };
      };
      balls: {
        Row: {
          id: string;
          match_id: string;
          innings_id: string | null;
          innings: 1 | 2;
          ball_order: number;
          payload: Json;
          commentary: string | null;
          created_at: string;
        };
      };
    };
  };
}
