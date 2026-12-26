import { parsePuzzle, type Puzzle, type PuzzleTuple } from "@chess64/chess-core";
import raw from "./puzzles.json";

export const ALL_PUZZLES: Puzzle[] = (raw as PuzzleTuple[]).map(parsePuzzle);

/** Pick a puzzle near `rating` from the pool, avoiding `exclude` ids where possible. */
export function pickPuzzle(rating: number, opts: { theme?: string; exclude?: Set<string>; skip?: string } = {}): Puzzle {
  const { theme = "any", exclude = new Set<string>(), skip } = opts;
  const themed = ALL_PUZZLES.filter((p) => theme === "any" || p.themes.includes(theme));
  let pool = themed.filter((p) => !exclude.has(p.id) && p.id !== skip);
  if (pool.length === 0) pool = themed;
  const target = rating + (Math.random() * 200 - 100);
  return pool.reduce((a, b) => (Math.abs(b.rating - target) < Math.abs(a.rating - target) ? b : a));
}
