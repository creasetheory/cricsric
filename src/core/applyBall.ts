import type {
  BallRecord,
  BatterStats,
  BowlerStats,
  InningsState,
  MatchRules,
  MatchState,
  WicketType,
} from "./types";

const BOWLER_WICKET_TYPES: Set<WicketType> = new Set([
  "bowled",
  "caught",
  "lbw",
  "stumped",
  "hit_wicket",
]);

const WIDE_DISMISSALS: Set<WicketType> = new Set([
  "run_out",
  "stumped",
  "hit_wicket",
  "obstructing",
]);

const NO_BALL_DISMISSALS: Set<WicketType> = new Set([
  "run_out",
  "obstructing",
  "hit_twice",
]);

export function createInitialInningsState(
  inningsNumber: 1 | 2,
  battingTeamId: string,
  bowlingTeamId: string,
  strikerId: string,
  nonStrikerId: string,
  bowlerId: string,
  target?: number
): InningsState {
  return {
    inningsNumber,
    battingTeamId,
    bowlingTeamId,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      penalty: 0,
    },
    strikerId,
    nonStrikerId,
    bowlerId,
    freeHit: false,
    isCompleted: false,
    target,
    batters: {
      [strikerId]: emptyBatter(strikerId),
      [nonStrikerId]: emptyBatter(nonStrikerId),
    },
    bowlers: {
      [bowlerId]: emptyBowler(bowlerId),
    },
    currentOverBalls: [],
    recentBalls: [],
  };
}

function emptyBatter(playerId: string): BatterStats {
  return {
    playerId,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    isOut: false,
  };
}

function emptyBowler(playerId: string): BowlerStats {
  return {
    playerId,
    legalBalls: 0,
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
  };
}

function formatBallChip(ball: BallRecord): string {
  if (ball.isPenaltyOnly) return `${ball.penalty}P`;
  const parts: string[] = [];
  if (ball.wicket && ball.wicket.type !== "retired_hurt") {
    parts.push("W");
  }
  if (ball.wides > 0) {
    parts.push(ball.wides > 1 ? `${ball.wides}Wd` : "Wd");
  } else if (ball.noBalls > 0) {
    const extra = ball.runsBat + ball.byes + ball.legByes;
    parts.push(extra > 0 ? `${extra}Nb` : "Nb");
  } else if (ball.byes > 0) {
    parts.push(`${ball.byes}B`);
  } else if (ball.legByes > 0) {
    parts.push(`${ball.legByes}Lb`);
  } else if (parts.length === 0) {
    parts.push(String(ball.runsBat));
  } else if (ball.runsBat > 0) {
    parts.push(String(ball.runsBat));
  }
  return parts.join("+");
}

function isLegalDelivery(ball: BallRecord): boolean {
  if (ball.isPenaltyOnly) return false;
  if (ball.wides > 0 || ball.noBalls > 0) return false;
  return true;
}

function batterFacesDelivery(ball: BallRecord): boolean {
  if (ball.isPenaltyOnly) return false;
  if (ball.wides > 0) return false;
  return true;
}

function runsChargedToBowler(ball: BallRecord): number {
  if (ball.isPenaltyOnly) return 0;
  return ball.runsBat + ball.wides + ball.noBalls;
}

function validateBall(ball: BallRecord, innings: InningsState): void {
  if (innings.isCompleted) {
    throw new Error("Innings is already completed");
  }
  if (
    ball.runsBat < 0 ||
    ball.wides < 0 ||
    ball.noBalls < 0 ||
    ball.byes < 0 ||
    ball.legByes < 0 ||
    ball.penalty < 0 ||
    ball.ranRuns < 0
  ) {
    throw new Error("Runs and extras cannot be negative");
  }
  if (ball.wides > 0 && ball.runsBat > 0) {
    throw new Error("Batter cannot score bat runs off a wide");
  }
  if (ball.byes > 0 && ball.legByes > 0) {
    throw new Error("Cannot record both byes and leg byes on the same ball");
  }
  if (ball.isPenaltyOnly && ball.wicket) {
    throw new Error("Wicket cannot occur on a 5-penalty-only event");
  }
  if (ball.wicket) {
    const wt = ball.wicket.type;
    if (ball.wides > 0 && !WIDE_DISMISSALS.has(wt)) {
      throw new Error(`Dismissal '${wt}' is not possible off a wide`);
    }
    if (ball.noBalls > 0 && !NO_BALL_DISMISSALS.has(wt)) {
      throw new Error(`Dismissal '${wt}' is not possible off a no-ball`);
    }
    if (innings.freeHit && !NO_BALL_DISMISSALS.has(wt)) {
      throw new Error(`Dismissal '${wt}' is not possible on a free hit`);
    }
  }
}

export function applyBall(
  prevState: MatchState,
  ball: BallRecord
): MatchState {
  const state: MatchState = structuredClone(prevState);
  const rules: MatchRules = state.rules;
  const inningsKey = ball.innings === 1 ? "innings1" : "innings2";
  const innings = state[inningsKey];

  if (!innings) {
    throw new Error(`Innings ${ball.innings} has not started`);
  }

  validateBall(ball, innings);

  if (!innings.batters[ball.strikerId]) {
    innings.batters[ball.strikerId] = emptyBatter(ball.strikerId);
  }
  if (!innings.batters[ball.nonStrikerId]) {
    innings.batters[ball.nonStrikerId] = emptyBatter(ball.nonStrikerId);
  }
  if (!innings.bowlers[ball.bowlerId]) {
    innings.bowlers[ball.bowlerId] = emptyBowler(ball.bowlerId);
  }

  const totalBallRuns =
    ball.runsBat +
    ball.wides +
    ball.noBalls +
    ball.byes +
    ball.legByes +
    ball.penalty;

  innings.runs += totalBallRuns;
  innings.extras.wides += ball.wides;
  innings.extras.noBalls += ball.noBalls;
  innings.extras.byes += ball.byes;
  innings.extras.legByes += ball.legByes;
  innings.extras.penalty += ball.penalty;

  const striker = innings.batters[ball.strikerId];
  const bowler = innings.bowlers[ball.bowlerId];

  if (batterFacesDelivery(ball)) {
    striker.balls += 1;
    striker.runs += ball.runsBat;
    if (ball.boundary === 4) striker.fours += 1;
    if (ball.boundary === 6) striker.sixes += 1;
  }

  const legal = isLegalDelivery(ball);
  if (legal) {
    innings.legalBalls += 1;
    bowler.legalBalls += 1;
  }

  bowler.runsConceded += runsChargedToBowler(ball);

  let isWicket = false;
  if (ball.wicket) {
    const { type, playerOutId } = ball.wicket;
    if (type !== "retired_hurt") {
      isWicket = true;
      innings.wickets += 1;
      if (BOWLER_WICKET_TYPES.has(type)) {
        bowler.wickets += 1;
      }
    }
    if (innings.batters[playerOutId]) {
      innings.batters[playerOutId].isOut = type !== "retired_hurt";
      innings.batters[playerOutId].dismissalText = type.replace("_", " ");
    }
  }

  innings.currentOverBalls.push(formatBallChip(ball));
  innings.recentBalls = [...innings.recentBalls.slice(-29), ball];

  const overEnded =
    legal && innings.legalBalls > 0 && innings.legalBalls % rules.ballsPerOver === 0;

  if (overEnded) {
    const overBalls = innings.recentBalls.slice(-rules.ballsPerOver);
    const bowlerRunsInOver = overBalls.reduce(
      (sum, b) => sum + runsChargedToBowler(b),
      0
    );
    if (bowlerRunsInOver === 0 && overBalls.every((b) => isLegalDelivery(b))) {
      bowler.maidens += 1;
    }
    innings.currentOverBalls = [];
  }

  if (rules.freeHit) {
    if (ball.noBalls > 0) {
      innings.freeHit = true;
    } else if (innings.freeHit && ball.wides > 0) {
      innings.freeHit = true;
    } else if (legal) {
      innings.freeHit = false;
    }
  }

  let nextStriker = ball.strikerId;
  let nextNonStriker = ball.nonStrikerId;

  if (ball.ranRuns % 2 === 1) {
    [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
  }

  if (ball.wicket && ball.nextBatterId) {
    if (!innings.batters[ball.nextBatterId]) {
      innings.batters[ball.nextBatterId] = emptyBatter(ball.nextBatterId);
    }
    if (ball.nextStrikerId) {
      nextStriker = ball.nextStrikerId;
      nextNonStriker =
        ball.nextStrikerId === ball.nextBatterId
          ? ball.wicket.playerOutId === ball.strikerId
            ? ball.nonStrikerId
            : ball.strikerId
          : ball.nextBatterId;
    } else if (ball.wicket.playerOutId === nextStriker) {
      nextStriker = ball.nextBatterId;
    } else {
      nextNonStriker = ball.nextBatterId;
    }
  }

  if (overEnded) {
    [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
  }

  innings.strikerId = nextStriker;
  innings.nonStrikerId = nextNonStriker;
  innings.bowlerId = ball.bowlerId;

  const maxWickets = rules.lastManStands
    ? rules.playersPerSide
    : rules.playersPerSide - 1;
  const maxBalls = rules.overs * rules.ballsPerOver;
  const targetReached =
    innings.inningsNumber === 2 &&
    innings.target !== undefined &&
    innings.runs >= innings.target;

  if (
    innings.wickets >= maxWickets ||
    innings.legalBalls >= maxBalls ||
    targetReached
  ) {
    innings.isCompleted = true;
    if (innings.inningsNumber === 1) {
      state.status = "innings_break";
    } else {
      state.status = "completed";
      const target = innings.target ?? state.innings1.runs + 1;
      if (innings.runs >= target) {
        const wicketsLeft = maxWickets - innings.wickets;
        state.resultText = `Chasing team won by ${wicketsLeft} wicket${wicketsLeft === 1 ? "" : "s"}`;
      } else if (innings.runs === state.innings1.runs) {
        state.resultText = "Match tied";
      } else {
        const runMargin = state.innings1.runs - innings.runs;
        state.resultText = `Defending team won by ${runMargin} run${runMargin === 1 ? "" : "s"}`;
      }
    }
  } else {
    state.status = "live";
  }

  if (isWicket) {
    state.lastEvent = {
      type: "wicket",
      label: "WICKET!",
      timestamp: Date.now(),
    };
  } else if (ball.boundary === 6) {
    state.lastEvent = {
      type: "six",
      label: "SIX!",
      timestamp: Date.now(),
    };
  } else if (ball.boundary === 4) {
    state.lastEvent = {
      type: "four",
      label: "FOUR!",
      timestamp: Date.now(),
    };
  } else {
    state.lastEvent = {
      type: "ball",
      label: formatBallChip(ball),
      timestamp: Date.now(),
    };
  }

  return state;
}

export function replayBalls(
  initialState: MatchState,
  balls: BallRecord[]
): MatchState {
  return balls.reduce((acc, b) => applyBall(acc, b), initialState);
}

export function replay(
  balls: BallRecord[],
  rules: MatchRules,
  initialState?: MatchState
): MatchState {
  const base: MatchState = initialState ?? {
    matchId: "replay",
    status: "live",
    rules,
    currentInnings: 1,
    innings1: createInitialInningsState(
      1,
      "teamA",
      "teamB",
      balls[0]?.strikerId ?? "p1",
      balls[0]?.nonStrikerId ?? "p2",
      balls[0]?.bowlerId ?? "b1"
    ),
    innings2: null,
  };
  return replayBalls(base, balls);
}
