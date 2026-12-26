/** Centipawn score (from the mover's point of view) -> win chance 0..100 (Lichess formula). */
export function winChance(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

export type MoveClass = "best" | "excellent" | "good" | "inaccuracy" | "mistake" | "blunder";

/** winLoss = win chance lost by the mover (0..100). */
export function classifyMove(winLoss: number, isEngineBest: boolean): MoveClass {
  if (isEngineBest || winLoss < 1) return "best";
  if (winLoss < 5) return "excellent";
  if (winLoss < 10) return "good";
  if (winLoss < 20) return "inaccuracy";
  if (winLoss < 30) return "mistake";
  return "blunder";
}

/** Per-move accuracy (Lichess formula). */
export function moveAccuracy(winLoss: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * winLoss) - 3.1669));
}

/** Convert an engine score (cp or mate, side-to-move POV) to a clamped cp value. */
export function scoreToCp(score: { cp?: number; mate?: number }): number {
  if (score.mate !== undefined) return score.mate > 0 ? 10000 - score.mate : -10000 - score.mate;
  return score.cp ?? 0;
}
