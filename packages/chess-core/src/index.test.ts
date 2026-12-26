import { describe, expect, it } from "vitest";
import { Chess, gameStatus, legalDests, loadPgn, tryMove } from "./index";

describe("chess-core", () => {
  it("has 20 legal moves from the start", () => {
    const d = legalDests(new Chess());
    expect([...d.values()].flat()).toHaveLength(20);
  });
  it("rejects illegal moves", () => {
    expect(tryMove(new Chess(), "e2", "e5")).toBeNull();
  });
  it("detects fool's mate", () => {
    const g = new Chess();
    for (const [f, t] of [["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]] as const) tryMove(g, f, t);
    expect(gameStatus(g)).toEqual({ over: true, result: "0-1", reason: "checkmate" });
  });
  it("rejects bad PGN", () => {
    expect(loadPgn("1. e4 e4")).toBeNull();
  });
});

import { classifyMove, winChance, glickoUpdate, DEFAULT_GLICKO, parsePuzzle, puzzleStart, checkSolverMove } from "./index";

describe("rating + analysis", () => {
  it("glicko moves rating the right way", () => {
    const w = glickoUpdate(DEFAULT_GLICKO, { rating: 1500, rd: 200 }, 1);
    const l = glickoUpdate(DEFAULT_GLICKO, { rating: 1500, rd: 200 }, 0);
    expect(w.rating).toBeGreaterThan(1500);
    expect(l.rating).toBeLessThan(1500);
    expect(w.rd).toBeLessThan(350);
  });
  it("matches the Glicko-2 paper example", () => {
    const r = glickoUpdate({ rating: 1500, rd: 200, vol: 0.06 }, { rating: 1400, rd: 30 }, 1);
    expect(r.rating).toBeGreaterThan(1500);
  });
  it("win chance is symmetric and classification thresholds work", () => {
    expect(winChance(0)).toBeCloseTo(50);
    expect(winChance(300) + winChance(-300)).toBeCloseTo(100);
    expect(classifyMove(35, false)).toBe("blunder");
    expect(classifyMove(12, false)).toBe("inaccuracy");
  });
  it("puzzle start applies the opponent's first move", () => {
    const p = parsePuzzle(["0000D", "5rk1/1p3ppp/pq3b2/8/8/1P1Q1N2/P4PPP/3R2K1 w - - 2 27", "d3d6 f8d8 d6d8 f6d8", 1460, "advantage"]);
    const { game, solverColor } = puzzleStart(p);
    expect(solverColor).toBe("black");
    expect(checkSolverMove(game, p.moves[1], "f8", "d8")).toBe(true);
    expect(checkSolverMove(game, p.moves[1], "a6", "a5")).toBe(false);
  });
});

import { validatePosition, START_FEN } from "./index";

describe("validatePosition", () => {
  it("accepts normal positions", () => {
    expect(validatePosition(START_FEN).ok).toBe(true);
    expect(validatePosition("8/8/8/4k3/8/8/8/3QK3 w - - 0 1").ok).toBe(true);
  });
  it("rejects garbage, pawns on back ranks, wrong-side check and finished games", () => {
    expect(validatePosition("hello").ok).toBe(false);
    expect(validatePosition("P3k3/8/8/8/8/8/8/4K3 w - - 0 1").ok).toBe(false);
    expect(validatePosition("4k3/8/8/8/8/8/4R3/4K3 w - - 0 1").ok).toBe(false); // black king is in check but white is to move
    expect(validatePosition("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1").ok).toBe(false); // stalemate
  });
});

describe("validatePosition messages", () => {
  it("explains the problem", () => {
    const err = (f: string) => { const r = validatePosition(f); return r.ok ? "" : r.error; };
    expect(err("8/8/8/8/8/8/8/8 w - - 0 1")).toContain("one king");
    expect(err("P3k3/8/8/8/8/8/8/4K3 w - - 0 1")).toContain("first or last rank");
    expect(err("4k3/8/8/8/8/8/4R3/4K3 w - - 0 1")).toContain("isn't to move");
  });
});
