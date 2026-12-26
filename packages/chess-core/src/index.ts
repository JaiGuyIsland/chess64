import { Chess, type Square, type Move } from "chess.js";
import { Game960, loadPgn960, random960Fen, type ChessLike, type MoveLike } from "./game960";

export type Color = "white" | "black";
export type Dests = Map<string, string[]>;

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function toColor(turn: "w" | "b"): Color {
  return turn === "w" ? "white" : "black";
}

/** Legal destinations per square, in the shape Chessground expects. */
export function legalDests(game: ChessLike): Dests {
  const dests: Dests = new Map();
  for (const m of game.moves({ verbose: true })) {
    const list = dests.get(m.from) ?? [];
    list.push(m.to);
    dests.set(m.from, list);
  }
  return dests;
}

export type GameStatus =
  | { over: false }
  | { over: true; result: "1-0" | "0-1" | "1/2-1/2"; reason: "checkmate" | "stalemate" | "insufficient" | "threefold" | "fifty-move" };

export function gameStatus(game: ChessLike): GameStatus {
  if (!game.isGameOver()) return { over: false };
  if (game.isCheckmate()) return { over: true, result: game.turn() === "w" ? "0-1" : "1-0", reason: "checkmate" };
  if (game.isStalemate()) return { over: true, result: "1/2-1/2", reason: "stalemate" };
  if (game.isInsufficientMaterial()) return { over: true, result: "1/2-1/2", reason: "insufficient" };
  if (game.isThreefoldRepetition()) return { over: true, result: "1/2-1/2", reason: "threefold" };
  return { over: true, result: "1/2-1/2", reason: "fifty-move" };
}

/** Apply a move; promotes to queen by default. Returns null when illegal. */
export function tryMove(game: Chess, from: Square, to: Square, promotion: "q" | "r" | "b" | "n" = "q"): Move | null {
  try {
    return game.move({ from, to, promotion });
  } catch {
    return null;
  }
}

export function loadPgn(pgn: string): Chess | null {
  const g = new Chess();
  try {
    g.loadPgn(pgn);
    return g;
  } catch {
    return null;
  }
}

export { Chess };
export type { Square, Move };

export * from "./glicko2";
export * from "./analysis";
export * from "./puzzle";

/** True when moving from->to would be a pawn promotion. */
export function needsPromotion(game: ChessLike, from: string, to: string): boolean {
  return game.moves({ verbose: true }).some((m) => m.from === from && m.to === to && m.promotion);
}

export type PositionCheck = { ok: true; fen: string } | { ok: false; error: string };

/** Validate a position for play: legal FEN, playable, and the side NOT to move isn't in check. */
export function validatePosition(fen: string): PositionCheck {
  const placement = fen.trim().split(" ")[0] ?? "";
  const rows = placement.split("/");
  const count = (c: string) => [...placement].filter((x) => x === c).length;
  if (rows.length === 8) {
    if (count("K") !== 1 || count("k") !== 1) return { ok: false, error: "Each side needs exactly one king." };
    if (/[pP]/.test(rows[0]) || /[pP]/.test(rows[7])) return { ok: false, error: "Pawns can't stand on the first or last rank." };
  }
  let g: Chess;
  try {
    g = new Chess(fen.trim());
  } catch {
    return { ok: false, error: "That isn't a valid position (the FEN is malformed or the position is impossible)." };
  }
  const parts = g.fen().split(" ");
  parts[1] = parts[1] === "w" ? "b" : "w";
  parts[3] = "-";
  try {
    if (new Chess(parts.join(" ")).inCheck()) return { ok: false, error: "The side that isn't to move is in check, which can't happen." };
  } catch {
    /* flipped position invalid: ignore, the main FEN already loaded */
  }
  if (g.isGameOver()) return { ok: false, error: "That position is already over (checkmate, stalemate or a dead draw)." };
  return { ok: true, fen: g.fen() };
}

export type Variant = "standard" | "chess960";
export { Game960, loadPgn960, random960Fen };
export type { ChessLike, MoveLike };

/** Create a game for either variant. For Chess960, omit `fen` to get a random starting position. */
export function createGame(variant: Variant, fen?: string): ChessLike {
  return variant === "chess960" ? new Game960(fen) : (new Chess(fen) as unknown as ChessLike);
}

/** Replay a SAN list from a start position (or the default one). */
export function replayGame(variant: Variant, sans: string[], fen?: string): ChessLike {
  const g = createGame(variant, fen);
  for (const s of sans) g.move(s);
  return g;
}

/** Load a PGN of either variant. */
export function loadAnyPgn(pgn: string): { game: ChessLike; variant: Variant; startFen?: string } | null {
  if (/\[Variant "Chess960"\]/.test(pgn)) {
    const game = loadPgn960(pgn);
    return game ? { game, variant: "chess960", startFen: /\[FEN "([^"]+)"\]/.exec(pgn)?.[1] } : null;
  }
  const g = loadPgn(pgn);
  return g ? { game: g as unknown as ChessLike, variant: "standard", startFen: g.getHeaders().FEN ?? undefined } : null;
}
