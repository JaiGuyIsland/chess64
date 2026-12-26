import { Chess, type Square } from "chess.js";

export type PuzzleTuple = [id: string, fen: string, moves: string, rating: number, themes: string];
export interface Puzzle { id: string; fen: string; moves: string[]; rating: number; themes: string[] }

export function parsePuzzle(t: PuzzleTuple): Puzzle {
  return { id: t[0], fen: t[1], moves: t[2].split(" "), rating: t[3], themes: t[4].split(" ") };
}

export function uciToMove(uci: string) {
  return { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci.length > 4 ? uci[4] : undefined };
}

/** Lichess puzzles: moves[0] is the opponent's move, then the solver and opponent alternate. */
export function puzzleStart(p: Puzzle): { game: Chess; solverColor: "white" | "black" } {
  const game = new Chess(p.fen);
  game.move(uciToMove(p.moves[0]));
  return { game, solverColor: game.turn() === "w" ? "white" : "black" };
}

/** Accept the expected move, or any move that checkmates (alternate mates are valid solutions). */
export function checkSolverMove(game: Chess, expectedUci: string, from: string, to: string, promotion?: string): boolean {
  const e = uciToMove(expectedUci);
  if (e.from === from && e.to === to && (e.promotion ?? "") === (promotion ?? e.promotion ?? "")) return true;
  const probe = new Chess(game.fen());
  try {
    probe.move({ from: from as Square, to: to as Square, promotion });
    return probe.isCheckmate();
  } catch {
    return false;
  }
}
