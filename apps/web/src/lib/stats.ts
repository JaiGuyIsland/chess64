import { loadPgn } from "@chess64/chess-core";
import { openingName } from "./openings";
import type { SavedGame } from "./store";

export type Outcome = "win" | "draw" | "loss";

export function outcomeOf(g: SavedGame): Outcome {
  if (g.result === "1/2-1/2") return "draw";
  return (g.result === "1-0") === (g.userColor === "white") ? "win" : "loss";
}

export interface Tally { win: number; draw: number; loss: number; total: number }
const empty = (): Tally => ({ win: 0, draw: 0, loss: 0, total: 0 });
function add(t: Tally, o: Outcome) {
  t[o]++;
  t.total++;
}

export function groupBy(games: SavedGame[], key: (g: SavedGame) => string | null): [string, Tally][] {
  const map = new Map<string, Tally>();
  for (const g of games) {
    const k = key(g);
    if (!k) continue;
    if (!map.has(k)) map.set(k, empty());
    add(map.get(k)!, outcomeOf(g));
  }
  return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
}

export function overall(games: SavedGame[]): Tally {
  const t = empty();
  for (const g of games) add(t, outcomeOf(g));
  return t;
}

/** Games are stored newest-first. Returns the current win streak and the best one ever. */
export function streaks(games: SavedGame[]): { current: number; best: number } {
  let current = 0;
  let best = 0;
  let run = 0;
  for (const g of [...games].reverse()) {
    run = outcomeOf(g) === "win" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  for (const g of games) {
    if (outcomeOf(g) === "win") current++;
    else break;
  }
  return { current, best };
}

/** Opening name from the first moves of the saved PGN. */
export function openingOf(g: SavedGame): string | null {
  if (g.variant === "chess960") return null;
  const parsed = loadPgn(g.pgn);
  return parsed ? openingName(parsed.history()) : null;
}

export const pct = (t: Tally, k: Outcome) => (t.total ? Math.round((t[k] / t.total) * 100) : 0);
