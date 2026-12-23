import { describe, expect, it } from "vitest";
import {
  applyBall,
  createInitialInningsState,
  pickCommentary,
  replay,
  type BallRecord,
  type MatchRules,
  type MatchState,
} from "../index";

const RULES: MatchRules = {
  overs: 5,
  ballsPerOver: 6,
  playersPerSide: 11,
  wideRuns: 1,
  noBallRuns: 1,
  freeHit: true,
  lastManStands: false,
};

function makeState(): MatchState {
  return {
    matchId: "m1",
    status: "live",
    rules: RULES,
    currentInnings: 1,
    innings1: createInitialInningsState(1, "BLR", "MUM", "Aarav", "Rohan", "Bumrah"),
    innings2: null,
  };
}

function ball(overrides: Partial<BallRecord> = {}): BallRecord {
  return {
    innings: 1,
    runsBat: 0,
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    penalty: 0,
    ranRuns: 0,
    boundary: "none",
    wicket: null,
    strikerId: "Aarav",
    nonStrikerId: "Rohan",
    bowlerId: "Bumrah",
    ...overrides,
  };
}

describe("pickCommentary", () => {
  it("fills all placeholders and never leaves {placeholder}", () => {
    const b = ball({ runsBat: 4, boundary: 4 });
    const state = applyBall(makeState(), b);
    const lines = pickCommentary(b, state);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line).not.toMatch(/\{\w+\}/);
    }
  });

  it("never repeats the previous line when alternatives exist", () => {
    const b = ball({ runsBat: 6, boundary: 6 });
    const state = applyBall(makeState(), b);
    const first = pickCommentary(b, state)[0];
    for (let i = 0; i < 10; i++) {
      const next = pickCommentary(b, state, first)[0];
      expect(next).not.toBe(first);
    }
  });

  it("prioritizes hat-trick over individual wicket type", () => {
    let state = makeState();
    const b1 = ball({
      wicket: { type: "bowled", playerOutId: "Aarav" },
      nextBatterId: "Vikram",
    });
    state = applyBall(state, b1);

    const b2 = ball({
      strikerId: "Vikram",
      wicket: { type: "caught", playerOutId: "Vikram", fielderId: "Karan" },
      nextBatterId: "Karthik",
    });
    state = applyBall(state, b2);

    const b3 = ball({
      strikerId: "Karthik",
      wicket: { type: "lbw", playerOutId: "Karthik" },
      nextBatterId: "Arjun",
    });
    state = applyBall(state, b3);

    const lines = pickCommentary(b3, state);
    expect(lines[0].toLowerCase()).toMatch(/hat-trick|teen/);
  });

  it("adds maiden and overEnd lines after a maiden over", () => {
    let state = makeState();
    let lastBall = ball();
    for (let i = 0; i < 6; i++) {
      lastBall = ball();
      state = applyBall(state, lastBall);
    }
    const lines = pickCommentary(lastBall, state);
    expect(lines.some((l) => l.toLowerCase().includes("maiden"))).toBe(true);
    expect(lines.some((l) => l.toLowerCase().includes("over 1"))).toBe(true);
  });

  it("adds tightChase line in 2nd innings with <=30 balls left and RRR >= 9", () => {
    const state: MatchState = {
      ...makeState(),
      currentInnings: 2,
      innings1: {
        ...createInitialInningsState(1, "BLR", "MUM", "A", "B", "C"),
        runs: 60,
        isCompleted: true,
      },
      innings2: createInitialInningsState(2, "MUM", "BLR", "Karan", "Aditya", "Nikhil", 61),
    };
    const b = ball({ innings: 2, runsBat: 1, ranRuns: 1, strikerId: "Karan", bowlerId: "Nikhil" });
    const next = applyBall(state, b);
    const lines = pickCommentary(b, next);
    expect(lines.some((l) => l.includes("needed off") || l.includes("from"))).toBe(true);
  });

  it("supports undo by replay", () => {
    const balls = [
      ball({ runsBat: 4, boundary: 4 }),
      ball({ runsBat: 6, boundary: 6 }),
    ];
    const afterTwo = replay(balls, RULES);
    expect(afterTwo.innings1.runs).toBe(10);
    const afterUndo = replay(balls.slice(0, 1), RULES);
    expect(afterUndo.innings1.runs).toBe(4);
  });
});
