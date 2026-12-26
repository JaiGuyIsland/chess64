import type { Puzzle } from "@chess64/chess-core";
import { ALL_PUZZLES } from "./puzzleData";
export { dailyStreak, todayKey } from "./dates";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Same puzzle for everyone on a given day (moderate difficulty). */
export function dailyPuzzle(key: string): Puzzle {
  const pool = ALL_PUZZLES.filter((p) => p.rating >= 900 && p.rating <= 1900);
  return pool[hash("chess64:" + key) % pool.length];
}
