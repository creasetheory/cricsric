export function formatOvers(legalBalls: number, ballsPerOver = 6): string {
  const overs = Math.floor(legalBalls / ballsPerOver);
  const balls = legalBalls % ballsPerOver;
  return `${overs}.${balls}`;
}

export function calcStrikeRate(runs: number, balls: number): string {
  if (balls <= 0) return "-";
  return ((runs * 100) / balls).toFixed(1);
}

export function calcEconomy(runsConceded: number, legalBalls: number, ballsPerOver = 6): string {
  if (legalBalls <= 0) return "-";
  return ((runsConceded * ballsPerOver) / legalBalls).toFixed(2);
}

export function calcRunRate(totalRuns: number, legalBalls: number, ballsPerOver = 6): string {
  if (legalBalls <= 0) return "-";
  return ((totalRuns * ballsPerOver) / legalBalls).toFixed(2);
}

export function calcRequiredRunRate(
  target: number,
  currentRuns: number,
  legalBalls: number,
  totalOvers: number,
  ballsPerOver = 6
): string {
  const runsNeeded = target - currentRuns;
  if (runsNeeded <= 0) return "0.00";
  const totalBalls = totalOvers * ballsPerOver;
  const ballsLeft = totalBalls - legalBalls;
  if (ballsLeft <= 0) return "-";
  return ((runsNeeded * ballsPerOver) / ballsLeft).toFixed(2);
}
