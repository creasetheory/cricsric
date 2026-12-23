import commentaryData from "./commentary.json";
import { calcRequiredRunRate, formatOvers } from "./stats";
import type { BallRecord, InningsState, MatchState } from "./types";

type CategoryKey = keyof typeof commentaryData;

function pickRandomLine(
  category: CategoryKey,
  vars: Record<string, string | number>,
  previousLine?: string
): string {
  const pool = commentaryData[category] ?? commentaryData.dot;
  const filled = pool.map((tpl) => fillPlaceholders(tpl, vars));
  if (filled.length === 1) return filled[0];
  const filtered = previousLine
    ? filled.filter((line) => line !== previousLine)
    : filled;
  const choices = filtered.length > 0 ? filtered : filled;
  return choices[Math.floor(Math.random() * choices.length)];
}

function fillPlaceholders(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    const val = vars[key];
    return val !== undefined && val !== "" ? String(val) : "";
  });
}

function isHatTrick(inn: InningsState, bowlerId: string): boolean {
  const recent = inn.recentBalls.filter((b) => !b.isPenaltyOnly);
  if (recent.length < 3) return false;
  const lastThree = recent.slice(-3);
  return lastThree.every(
    (b) =>
      b.bowlerId === bowlerId &&
      b.wicket !== null &&
      b.wicket.type !== "run_out" &&
      b.wicket.type !== "retired_hurt" &&
      b.wicket.type !== "retired_out"
  );
}

function isHatTrickBall(inn: InningsState, bowlerId: string): boolean {
  const recent = inn.recentBalls.filter((b) => !b.isPenaltyOnly);
  if (recent.length < 2) return false;
  const lastTwo = recent.slice(-2);
  return lastTwo.every(
    (b) =>
      b.bowlerId === bowlerId &&
      b.wicket !== null &&
      b.wicket.type !== "run_out" &&
      b.wicket.type !== "retired_hurt" &&
      b.wicket.type !== "retired_out"
  );
}

function selectPrimaryCategory(ball: BallRecord, state: MatchState): CategoryKey {
  const inn =
    ball.innings === 2 && state.innings2 ? state.innings2 : state.innings1;

  if (state.status === "completed") {
    if (state.resultText === "Match tied") return "tie";
    return "win";
  }

  if (ball.wicket && ball.wicket.type !== "retired_hurt") {
    if (isHatTrick(inn, ball.bowlerId)) return "hatTrick";
    const wt = ball.wicket.type;
    if (wt === "run_out") return "runOut";
    if (wt === "hit_wicket") return "hitWicket";
    if (wt in commentaryData) return wt as CategoryKey;
    return "otherWicket";
  }

  const strikerRuns = inn.batters[ball.strikerId]?.runs ?? 0;
  const prevStrikerRuns = strikerRuns - ball.runsBat;
  if (strikerRuns >= 100 && prevStrikerRuns < 100) return "hundred";
  if (strikerRuns >= 50 && prevStrikerRuns < 50) return "fifty";

  const bowlerWickets = inn.bowlers[ball.bowlerId]?.wickets ?? 0;
  if (
    bowlerWickets >= 3 &&
    ball.wicket &&
    ball.wicket.type !== "run_out" &&
    ball.wicket.type !== "retired_hurt"
  ) {
    return "threeWickets";
  }

  if (isHatTrickBall(inn, ball.bowlerId)) return "hatTrickBall";

  if (ball.boundary === 6) return "six";
  if (ball.boundary === 4) return "four";
  if (ball.noBalls > 0) return "noBall";
  if (ball.wides > 0) return "wide";
  if (ball.byes > 0) return "bye";
  if (ball.legByes > 0) return "legBye";
  if (ball.runsBat === 3) return "three";
  if (ball.runsBat === 2) return "two";
  if (ball.runsBat === 1) return "one";
  return "dot";
}

export function pickCommentary(
  ball: BallRecord,
  state: MatchState,
  previousLine?: string
): string[] {
  const inn =
    ball.innings === 2 && state.innings2 ? state.innings2 : state.innings1;

  const ballsPerOver = state.rules.ballsPerOver;
  const totalBalls = state.rules.overs * ballsPerOver;
  const ballsLeft = Math.max(0, totalBalls - inn.legalBalls);
  const runsNeeded = inn.target ? Math.max(0, inn.target - inn.runs) : 0;
  const rrrStr = inn.target
    ? calcRequiredRunRate(
        inn.target,
        inn.runs,
        inn.legalBalls,
        state.rules.overs,
        ballsPerOver
      )
    : "0.00";
  const rrrNum = Number(rrrStr) || 0;

  const vars: Record<string, string | number> = {
    batter: ball.strikerId,
    striker: ball.strikerId,
    bowler: ball.bowlerId,
    fielder: ball.wicket?.fielderId ?? "fielder",
    newBatter: ball.nextBatterId ?? "new batter",
    runs:
      ball.runsBat ||
      ball.wides ||
      ball.noBalls ||
      ball.byes ||
      ball.legByes ||
      0,
    score: inn.runs,
    wickets: inn.wickets,
    over: Math.floor(inn.legalBalls / ballsPerOver),
    overBall: formatOvers(inn.legalBalls, ballsPerOver),
    target: state.innings1.runs + 1,
    runsNeeded,
    ballsLeft,
    rrr: rrrStr,
    team: inn.battingTeamId,
    margin: state.resultText ?? "a narrow margin",
    result: state.resultText ?? "Match completed",
  };

  const lines: string[] = [];
  const primaryCat = selectPrimaryCategory(ball, state);
  lines.push(pickRandomLine(primaryCat, vars, previousLine));

  const overEnded =
    inn.legalBalls > 0 &&
    inn.legalBalls % ballsPerOver === 0 &&
    ball.wides === 0 &&
    ball.noBalls === 0 &&
    !ball.isPenaltyOnly;

  if (overEnded) {
    const bowler = inn.bowlers[ball.bowlerId];
    const lastOver = inn.recentBalls.slice(-ballsPerOver);
    const conceded = lastOver.reduce(
      (s, b) => s + (b.isPenaltyOnly ? 0 : b.runsBat + b.wides + b.noBalls),
      0
    );
    if (bowler && conceded === 0) {
      lines.push(pickRandomLine("maiden", vars));
    }
    lines.push(pickRandomLine("overEnd", vars));
  }

  if (state.status === "innings_break" && ball.innings === 1) {
    lines.push(pickRandomLine("inningsBreak", vars));
  }

  if (ball.wicket && ball.nextBatterId) {
    lines.push(
      pickRandomLine("newBatter", { ...vars, batter: ball.nextBatterId })
    );
  }

  if (inn.freeHit) {
    lines.push(pickRandomLine("freeHit", vars));
  }

  if (
    inn.inningsNumber === 2 &&
    !inn.isCompleted &&
    ballsLeft > 0 &&
    ballsLeft <= 30 &&
    rrrNum >= 9
  ) {
    lines.push(pickRandomLine("tightChase", vars));
  }

  return lines;
}
