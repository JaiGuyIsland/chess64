import { BOTS, type BotLevel } from "./bots";

export type Cup = "rookie" | "master";
export type Result = "win" | "draw" | "loss";
/** Player ids are "you" or "bot:<id>". */
export interface Match { a: string; b: string; winner?: string }
export interface Tournament {
  id: string;
  cup: Cup;
  tc: [string, number, number];
  rounds: Match[][];
  round: number;
  status: "active" | "won" | "out";
  draws: number;
}

export const ROUND_NAMES = ["Quarter-final", "Semi-final", "Final"];
export const CUPS: Record<Cup, { name: string; botIds: number[]; blurb: string }> = {
  rookie: { name: "Rookie Cup", botIds: [1, 2, 3, 4, 5, 6, 7], blurb: "Pip to Titan. A friendly field." },
  master: { name: "Master Cup", botIds: [2, 3, 4, 5, 6, 7, 8], blurb: "Maple to full-strength Stockfish. Good luck." },
};

export const botOf = (id: string): BotLevel | undefined => (id.startsWith("bot:") ? BOTS.find((b) => b.id === Number(id.slice(4))) : undefined);
export const nameOf = (id: string, you = "You") => (id === "you" ? you : botOf(id)?.name ?? id);
const ratingOf = (id: string, userRating: number) => (id === "you" ? userRating : botOf(id)?.elo ?? 1500);

type Rng = () => number;

function simulate(m: Match, userRating: number, rng: Rng): string {
  const ra = ratingOf(m.a, userRating);
  const rb = ratingOf(m.b, userRating);
  const p = 1 / (1 + 10 ** ((rb - ra) / 400));
  return rng() < p ? m.a : m.b;
}

export function createTournament(cup: Cup, tc: [string, number, number], userRating: number, rng: Rng = Math.random): Tournament {
  const ids = ["you", ...CUPS[cup].botIds.map((n) => "bot:" + n)];
  const seeds = ids.sort((x, y) => ratingOf(y, userRating) - ratingOf(x, userRating));
  // standard 8-player bracket: 1v8, 4v5, 2v7, 3v6
  const pairs: [number, number][] = [[0, 7], [3, 4], [1, 6], [2, 5]];
  return {
    id: String(Date.now()) + Math.floor(rng() * 1000),
    cup,
    tc,
    rounds: [pairs.map(([i, j]) => ({ a: seeds[i], b: seeds[j] }))],
    round: 0,
    status: "active",
    draws: 0,
  };
}

/** The match the player must play now, if any. */
export function userMatch(t: Tournament): Match | undefined {
  if (t.status !== "active") return undefined;
  return t.rounds[t.round].find((m) => !m.winner && (m.a === "you" || m.b === "you"));
}

export function opponentOf(t: Tournament): string | undefined {
  const m = userMatch(t);
  return m ? (m.a === "you" ? m.b : m.a) : undefined;
}

/** Player's color for the current game: alternates by round and after each drawn game. */
export function colorFor(t: Tournament): "white" | "black" {
  return (t.round + t.draws) % 2 === 0 ? "white" : "black";
}

function nextRound(prev: Match[]): Match[] {
  const out: Match[] = [];
  for (let i = 0; i < prev.length; i += 2) out.push({ a: prev[i].winner!, b: prev[i + 1].winner! });
  return out;
}

/** Record the player's result for the current game. Returns a new tournament (the input is not mutated). */
export function recordResult(t: Tournament, result: Result, userRating: number, rng: Rng = Math.random): Tournament {
  if (t.status !== "active") return t;
  if (result === "draw") return { ...t, draws: t.draws + 1 };
  const rounds = t.rounds.map((r) => r.map((m) => ({ ...m })));
  const cur = rounds[t.round];
  const mine = cur.find((m) => !m.winner && (m.a === "you" || m.b === "you"))!;
  const opp = mine.a === "you" ? mine.b : mine.a;
  mine.winner = result === "win" ? "you" : opp;
  for (const m of cur) if (!m.winner) m.winner = simulate(m, userRating, rng);

  const last = ROUND_NAMES.length - 1;
  if (result === "win") {
    if (t.round === last) return { ...t, rounds, status: "won", draws: 0 };
    rounds.push(nextRound(cur));
    return { ...t, rounds, round: t.round + 1, draws: 0 };
  }
  // eliminated: play out the rest of the bracket so the final result can be shown
  for (let r = t.round; r < last; r++) {
    const nxt = nextRound(rounds[r]);
    for (const m of nxt) m.winner = simulate(m, userRating, rng);
    rounds.push(nxt);
  }
  return { ...t, rounds, status: "out", draws: 0 };
}

/** Who won the whole thing (if decided). */
export function champion(t: Tournament): string | undefined {
  const final = t.rounds[ROUND_NAMES.length - 1];
  return final?.[0]?.winner;
}
