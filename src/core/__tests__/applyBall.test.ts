import { describe, expect, it } from "vitest";
import {
  applyBall,
  createInitialInningsState,
  formatOvers,
  replay,
  type BallRecord,
  type MatchRules,
  type MatchState,
} from "../index";

const DEFAULT_RULES: MatchRules = {
  overs: 2,
  ballsPerOver: 6,
  playersPerSide: 11,
  wideRuns: 1,
  noBallRuns: 1,
  freeHit: true,
  lastManStands: false,
};

function makeMatch(overrides: Partial<MatchRules> = {}): MatchState {
  return {
    matchId: "m1",
    status: "live",
    rules: { ...DEFAULT_RULES, ...overrides },
    currentInnings: 1,
    innings1: createInitialInningsState(1, "t1", "t2", "p1", "p2", "b1"),
    innings2: null,
  };
}

function baseBall(overrides: Partial<BallRecord> = {}): BallRecord {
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
    strikerId: "p1",
    nonStrikerId: "p2",
    bowlerId: "b1",
    ...overrides,
  };
}

describe("applyBall & replay (docs/rules.md)", () => {
  it("1. wide plus 4", () => {
    const state = applyBall(makeMatch(), baseBall({ wides: 5 }));
    expect(state.innings1.runs).toBe(5);
    expect(state.innings1.extras.wides).toBe(5);
    expect(state.innings1.legalBalls).toBe(0);
    expect(state.innings1.bowlers["b1"].runsConceded).toBe(5);
  });

  it("2. no ball hit for six", () => {
    const state = applyBall(
      makeMatch(),
      baseBall({ noBalls: 1, runsBat: 6, boundary: 6 })
    );
    expect(state.innings1.runs).toBe(7);
    expect(state.innings1.legalBalls).toBe(0);
    expect(state.innings1.batters["p1"].runs).toBe(6);
    expect(state.innings1.batters["p1"].balls).toBe(1);
    expect(state.innings1.batters["p1"].sixes).toBe(1);
    expect(state.innings1.freeHit).toBe(true);
  });

  it("3. free hit after a no ball followed by a wide", () => {
    let state = applyBall(makeMatch(), baseBall({ noBalls: 1 }));
    expect(state.innings1.freeHit).toBe(true);
    state = applyBall(state, baseBall({ wides: 1 }));
    expect(state.innings1.freeHit).toBe(true);
    state = applyBall(state, baseBall({ runsBat: 1, ranRuns: 1 }));
    expect(state.innings1.freeHit).toBe(false);
  });

  it("4. odd leg byes on the last ball of an over", () => {
    let state = makeMatch();
    for (let i = 0; i < 5; i++) {
      state = applyBall(state, baseBall());
    }
    // 6th ball: 1 leg bye (odd) -> swaps once for odd run, swaps again for end of over -> p1 stays on strike
    state = applyBall(state, baseBall({ legByes: 1, ranRuns: 1 }));
    expect(formatOvers(state.innings1.legalBalls)).toBe("1.0");
    expect(state.innings1.strikerId).toBe("p1");
  });

  it("5. run out off a wide", () => {
    const state = applyBall(
      makeMatch(),
      baseBall({
        wides: 1,
        wicket: { type: "run_out", playerOutId: "p1" },
        nextBatterId: "p3",
      })
    );
    expect(state.innings1.wickets).toBe(1);
    expect(state.innings1.bowlers["b1"].wickets).toBe(0);
    expect(state.innings1.strikerId).toBe("p3");
  });

  it("6. caught mid-over", () => {
    const state = applyBall(
      makeMatch(),
      baseBall({
        wicket: { type: "caught", playerOutId: "p1", fielderId: "f1" },
        nextBatterId: "p3",
      })
    );
    expect(state.innings1.wickets).toBe(1);
    expect(state.innings1.bowlers["b1"].wickets).toBe(1);
    expect(state.innings1.strikerId).toBe("p3");
  });

  it("7. maiden with byes", () => {
    let state = makeMatch();
    for (let i = 0; i < 5; i++) {
      state = applyBall(state, baseBall());
    }
    state = applyBall(state, baseBall({ byes: 2, ranRuns: 2 }));
    expect(state.innings1.bowlers["b1"].maidens).toBe(1);
  });

  it("8. all out", () => {
    let state = makeMatch({ playersPerSide: 3 });
    state = applyBall(
      state,
      baseBall({
        wicket: { type: "bowled", playerOutId: "p1" },
        nextBatterId: "p3",
      })
    );
    expect(state.innings1.isCompleted).toBe(false);
    state = applyBall(
      state,
      baseBall({
        strikerId: "p3",
        nonStrikerId: "p2",
        wicket: { type: "bowled", playerOutId: "p3" },
      })
    );
    expect(state.innings1.isCompleted).toBe(true);
    expect(state.status).toBe("innings_break");
  });

  it("9. target reached off an extra", () => {
    const state: MatchState = {
      ...makeMatch(),
      currentInnings: 2,
      innings2: createInitialInningsState(2, "t2", "t1", "p1", "p2", "b1", 1),
    };
    const next = applyBall(state, baseBall({ innings: 2, wides: 1 }));
    expect(next.innings2?.isCompleted).toBe(true);
    expect(next.status).toBe("completed");
    expect(next.resultText).toContain("Chasing team won");
  });

  it("10. tie", () => {
    let state: MatchState = {
      ...makeMatch({ overs: 1 }),
      currentInnings: 2,
      innings1: {
        ...createInitialInningsState(1, "t1", "t2", "p1", "p2", "b1"),
        runs: 6,
        isCompleted: true,
      },
      innings2: createInitialInningsState(2, "t2", "t1", "p1", "p2", "b1", 7),
    };
    for (let i = 0; i < 6; i++) {
      state = applyBall(state, baseBall({ innings: 2, runsBat: 1, ranRuns: 1 }));
    }
    expect(state.status).toBe("completed");
    expect(state.resultText).toBe("Match tied");
  });

  it("11. undo by replay", () => {
    const balls = [
      baseBall({ runsBat: 4, boundary: 4 }),
      baseBall({ runsBat: 6, boundary: 6 }),
    ];
    const afterTwo = replay(balls, DEFAULT_RULES);
    expect(afterTwo.innings1.runs).toBe(10);

    const afterUndo = replay(balls.slice(0, 1), DEFAULT_RULES);
    expect(afterUndo.innings1.runs).toBe(4);
  });

  it("rejects illegal input with a clear error", () => {
    expect(() =>
      applyBall(makeMatch(), baseBall({ wides: 1, runsBat: 4 }))
    ).toThrow("Batter cannot score bat runs off a wide");

    expect(() =>
      applyBall(
        makeMatch(),
        baseBall({
          wides: 1,
          wicket: { type: "bowled", playerOutId: "p1" },
        })
      )
    ).toThrow("Dismissal 'bowled' is not possible off a wide");
  });
});
