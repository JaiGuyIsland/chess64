import { describe, expect, it } from "vitest";
import { Game960, createGame, gameStatus, legalDests, loadAnyPgn, loadPgn960, needsPromotion, random960Fen, replayGame } from "./index";

describe("random960Fen", () => {
  it("always produces a legal Chess960 back rank", () => {
    for (let i = 0; i < 300; i++) {
      const fen = random960Fen();
      const back = fen.split("/")[0];
      expect([...back].sort().join("")).toBe("bbknnqrr".split("").sort().join(""));
      const bishops = [...back].map((c, i) => (c === "b" ? i : -1)).filter((i) => i >= 0);
      expect(bishops[0] % 2).not.toBe(bishops[1] % 2); // opposite colors
      expect(back.indexOf("r")).toBeLessThan(back.indexOf("k"));
      expect(back.lastIndexOf("r")).toBeGreaterThan(back.indexOf("k"));
      const g = new Game960(fen);
      const n = g.moves({ verbose: true }).length;
      expect(n).toBeGreaterThanOrEqual(16);
      expect(n).toBeLessThanOrEqual(24);
    }
  });
});

describe("Game960", () => {
  it("plays moves and reports status", () => {
    const g = new Game960("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    for (const m of ["f3", "e5", "g4", "Qh4#"]) g.move(m);
    expect(g.isCheckmate()).toBe(true);
    expect(gameStatus(g)).toEqual({ over: true, result: "0-1", reason: "checkmate" });
  });
  it("castles king-takes-rook in a standard-like setup", () => {
    const g = new Game960("1k6/8/8/8/8/8/8/R3K2R w KQ - 0 1");
    const dests = legalDests(g);
    expect(dests.get("e1")).toContain("h1");
    expect(dests.get("e1")).toContain("a1");
    g.move({ from: "e1", to: "h1" });
    expect(g.fen().split(" ")[0]).toBe("1k6/8/8/8/8/8/8/R4RK1");
  });
  it("castles correctly from a non-standard setup", () => {
    const g = new Game960("4k3/8/8/8/8/8/8/RK4R1 w KQ - 0 1");
    const m = g.move("O-O-O"); // king b1 -> c1, rook a1 -> d1
    expect(m.san).toBe("O-O-O");
    expect(g.fen().split(" ")[0]).toBe("4k3/8/8/8/8/8/8/2KR2R1");
  });
  it("handles promotion choice", () => {
    const g = new Game960("7k/4P3/8/8/8/8/8/K7 w - - 0 1");
    expect(needsPromotion(g, "e7", "e8")).toBe(true);
    expect(g.move({ from: "e7", to: "e8", promotion: "n" }).san).toContain("=N");
  });
  it("rejects illegal moves", () => {
    expect(() => new Game960().move({ from: "e2", to: "e5" })).toThrow();
  });
  it("detects threefold repetition", () => {
    const g = new Game960("4k3/8/8/8/8/8/8/4K1R1 w - - 0 1");
    for (const m of ["Rg2", "Kd8", "Rg1", "Ke8", "Rg2", "Kd8", "Rg1", "Ke8"]) g.move(m);
    expect(g.isThreefoldRepetition()).toBe(true);
    expect(gameStatus(g)).toMatchObject({ over: true, reason: "threefold" });
  });
  it("round-trips through PGN", () => {
    const fen = random960Fen();
    const g = new Game960(fen);
    for (let i = 0; i < 12 && !g.isGameOver(); i++) g.move(g.moves({ verbose: true })[0].san);
    g.setHeader("Result", "*");
    const loaded = loadPgn960(g.pgn())!;
    expect(loaded.fen()).toBe(g.fen());
    expect(loaded.history()).toEqual(g.history());
    const any = loadAnyPgn(g.pgn())!;
    expect(any.variant).toBe("chess960");
  });
  it("factory works for both variants", () => {
    expect(createGame("standard").moves({ verbose: true })).toHaveLength(20);
    expect(replayGame("standard", ["e4", "e5"]).history()).toEqual(["e4", "e5"]);
    expect(loadAnyPgn("1. e4 e5 2. Nf3")!.variant).toBe("standard");
  });
});
