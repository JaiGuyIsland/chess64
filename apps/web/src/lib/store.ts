import { useSyncExternalStore } from "react";
import { newlyUnlocked } from "./achievements";
import type { Cup, Tournament } from "./tournament";
import { DEFAULT_GLICKO, glickoUpdate, type Glicko } from "@chess64/chess-core";

export type RatingKey = "bullet" | "blitz" | "rapid" | "puzzle";

export interface SavedGame {
  id: string;
  date: number;
  pgn: string;
  result: "1-0" | "0-1" | "1/2-1/2";
  reason: string;
  userColor: "white" | "black";
  botName: string;
  botElo: number;
  timeLabel: string;
  rated: boolean;
  ratingKey?: RatingKey;
  ratingDelta?: number;
  variant?: "chess960";
}

export interface Data {
  name: string;
  ratings: Record<RatingKey, Glicko>;
  games: SavedGame[];
  solvedPuzzles: string[];
  puzzleStreakBest: number;
  settings: { sound: boolean; board: BoardTheme };
  lessonsDone: string[];
  achievements: Record<string, number>;
  dailyDone: string[];
  rushBest: number;
  analyses: number;
  openingsDone: string[];
  ratingHistory: { t: number; key: RatingKey; rating: number }[];
  tournament: Tournament | null;
  trophies: Cup[];
}

export type BoardTheme = "brown" | "blue" | "green" | "gray" | "purple";
export interface Toast { id: string; icon: string; title: string; text: string }

const KEY = "chess64:v1";
// New players start with a moderately uncertain rating (RD 200) so a single game can't swing it wildly.
const START: Glicko = { ...DEFAULT_GLICKO, rd: 200 };
const MAX_SWING = 100;

function fresh(): Data {
  return {
    name: "Player",
    ratings: { bullet: { ...START }, blitz: { ...START }, rapid: { ...START }, puzzle: { ...START, rating: 1000 } },
    games: [],
    solvedPuzzles: [],
    puzzleStreakBest: 0,
    settings: { sound: true, board: "brown" },
    lessonsDone: [],
    achievements: {},
    dailyDone: [],
    rushBest: 0,
    analyses: 0,
    openingsDone: [],
    ratingHistory: [],
    tournament: null,
    trophies: [],
  };
}

/** Fill in anything missing from older or partial saves, including nested defaults. */
function normalize(parsed: Partial<Data>): Data {
  const f = fresh();
  return {
    ...f,
    ...parsed,
    ratings: { ...f.ratings, ...(parsed.ratings ?? {}) },
    settings: { ...f.settings, ...(parsed.settings ?? {}) },
  };
}

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch {
    /* corrupted storage: start fresh */
  }
  return fresh();
}

let data: Data = load();
const subs = new Set<() => void>();

let toasts: Toast[] = [];
const toastSubs = new Set<() => void>();
export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (cb) => (toastSubs.add(cb), () => toastSubs.delete(cb)),
    () => toasts,
  );
}
export function dismissToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  toastSubs.forEach((f) => f());
}

function commit(next: Data) {
  const unlocked = newlyUnlocked(next);
  if (unlocked.length) {
    const now = Date.now();
    next = { ...next, achievements: { ...next.achievements, ...Object.fromEntries(unlocked.map((a) => [a.id, now])) } };
    toasts = [...toasts, ...unlocked.map((a) => ({ id: a.id + now, icon: a.icon, title: a.title, text: a.desc }))];
    toastSubs.forEach((f) => f());
  }
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or disabled */
  }
  subs.forEach((f) => f());
}

export function useData(): Data {
  return useSyncExternalStore(
    (cb) => (subs.add(cb), () => subs.delete(cb)),
    () => data,
  );
}

export const getData = () => data;
export const update = (fn: (d: Data) => Data) => commit(fn(data));

/** Rate a game or puzzle against an opponent with a fixed rating. Returns the rating change. */
export function applyRating(key: RatingKey, oppRating: number, score: number): number {
  const before = data.ratings[key];
  const raw = glickoUpdate(before, { rating: oppRating, rd: 50 }, score);
  const capped = Math.max(before.rating - MAX_SWING, Math.min(before.rating + MAX_SWING, raw.rating));
  const after = { ...raw, rating: capped };
  commit({
    ...data,
    ratings: { ...data.ratings, [key]: after },
    ratingHistory: [...data.ratingHistory, { t: Date.now(), key, rating: after.rating }].slice(-600),
  });
  return Math.round(after.rating) - Math.round(before.rating);
}

export function saveGame(g: SavedGame) {
  commit({ ...data, games: [g, ...data.games].slice(0, 200) });
}

export function exportBackup(): string {
  return JSON.stringify(data, null, 2);
}

export function importBackup(text: string): boolean {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !parsed.ratings) return false;
    commit(normalize(parsed));
    return true;
  } catch {
    return false;
  }
}

export function resetAll() {
  commit(fresh());
}

export function ratingKeyForTime(minutes: number, inc: number): RatingKey {
  const est = minutes + (inc * 40) / 60; // chess.com/lichess style estimate
  return est < 3 ? "bullet" : est < 10 ? "blitz" : "rapid";
}
