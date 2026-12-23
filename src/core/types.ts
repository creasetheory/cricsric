export type BoundaryType = 4 | 6 | "none";

export type WicketType =
  | "bowled"
  | "caught"
  | "lbw"
  | "stumped"
  | "hit_wicket"
  | "run_out"
  | "obstructing"
  | "hit_twice"
  | "timed_out"
  | "retired_out"
  | "retired_hurt";

export interface WicketInfo {
  type: WicketType;
  playerOutId: string;
  fielderId?: string;
}

export interface BallRecord {
  id?: string;
  innings: 1 | 2;
  runsBat: number;
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalty: number;
  ranRuns: number;
  boundary: BoundaryType;
  wicket: WicketInfo | null;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  isPenaltyOnly?: boolean;
  nextBatterId?: string;
  nextStrikerId?: string;
  commentary?: string;
}

export interface MatchRules {
  overs: number;
  ballsPerOver: number;
  playersPerSide: number;
  wideRuns: number;
  noBallRuns: number;
  freeHit: boolean;
  lastManStands: boolean;
}

export interface BatterStats {
  playerId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText?: string;
}

export interface BowlerStats {
  playerId: string;
  legalBalls: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
}

export interface InningsState {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalty: number;
  };
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  freeHit: boolean;
  isCompleted: boolean;
  target?: number;
  batters: Record<string, BatterStats>;
  bowlers: Record<string, BowlerStats>;
  currentOverBalls: string[];
  recentBalls: BallRecord[];
}

export type MatchStatus =
  | "scheduled"
  | "live"
  | "innings_break"
  | "delayed"
  | "stopped"
  | "completed"
  | "abandoned";

export interface MatchState {
  matchId: string;
  status: MatchStatus;
  rules: MatchRules;
  currentInnings: 1 | 2;
  innings1: InningsState;
  innings2: InningsState | null;
  resultText?: string;
  lastEvent?: {
    type: "four" | "six" | "wicket" | "new_batter" | "ball";
    label: string;
    timestamp: number;
  };
}
