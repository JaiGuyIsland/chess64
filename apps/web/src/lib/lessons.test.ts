import { describe, expect, it } from "vitest";
import { Chess } from "@chess64/chess-core";
import { LESSONS } from "./lessons";
import puzzles from "./puzzles.json";

describe("lessons", () => {
  for (const lesson of LESSONS) {
    for (const [i, step] of lesson.steps.entries()) {
      it(`${lesson.id} #${i + 1} "${step.title}" has legal solutions`, () => {
        for (const uci of step.solutions) {
          const g = new Chess(step.fen);
          expect(() => g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })).not.toThrow();
        }
      });
    }
  }
  it("mate lessons really are mate", () => {
    const mates = LESSONS.find((l) => l.id === "mates")!;
    for (const step of mates.steps) {
      const g = new Chess(step.fen);
      const uci = step.solutions[0];
      g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
      expect(g.isCheckmate(), step.title).toBe(true);
    }
  });
});

describe("puzzle data", () => {
  it("every puzzle's moves are legal", () => {
    for (const [id, fen, moves] of puzzles as [string, string, string][]) {
      const g = new Chess(fen);
      for (const m of moves.split(" ")) g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      expect(id).toBeTruthy();
    }
  });
});

import { dailyPuzzle, dailyStreak } from "./daily";
import { levelOf } from "./achievements";

describe("daily + progression", () => {
  it("daily puzzle is deterministic per date and differs across dates", () => {
    expect(dailyPuzzle("2026-12-26").id).toBe(dailyPuzzle("2026-12-26").id);
    const ids = new Set(Array.from({ length: 10 }, (_, i) => dailyPuzzle(`2026-12-${10 + i}`).id));
    expect(ids.size).toBeGreaterThan(5);
  });
  it("daily streak counts consecutive days", () => {
    const now = new Date(2026, 11, 26);
    expect(dailyStreak(["2026-12-26", "2026-12-25", "2026-12-24", "2026-12-20"], now)).toBe(3);
    expect(dailyStreak(["2026-12-25", "2026-12-24"], now)).toBe(2); // today not done yet, streak alive
    expect(dailyStreak(["2026-12-20"], now)).toBe(0);
  });
  it("levels increase with xp", () => {
    expect(levelOf(0).level).toBe(1);
    expect(levelOf(10000).level).toBeGreaterThan(levelOf(100).level);
  });
});

import { OPENINGS } from "./openingTrainer";

describe("new content", () => {
  it("every opening line is legal and notes point at real plies", () => {
    for (const o of OPENINGS) {
      const g = new Chess();
      for (const m of o.moves) expect(() => g.move(m), `${o.id}: ${m}`).not.toThrow();
      for (const k of Object.keys(o.notes)) expect(+k).toBeLessThan(o.moves.length);
    }
  });
  it("mate steps with mate:true are real mates; stalemate trap is a trap", () => {
    const endgames = LESSONS.find((l) => l.id === "endgames")!;
    const trap = endgames.steps[0];
    const g = new Chess(trap.fen);
    g.move({ from: "g1", to: "g6" });
    expect(g.isStalemate()).toBe(true);
    for (const step of endgames.steps.filter((s) => s.mate)) {
      const c = new Chess(step.fen);
      c.move({ from: step.solutions[0].slice(0, 2), to: step.solutions[0].slice(2, 4) });
      expect(c.isCheckmate(), step.title).toBe(true);
    }
  });
});

describe("lesson positions are sane", () => {
  it("each FEN loads and the side to move is not giving check to the other king", () => {
    for (const l of LESSONS) for (const s of l.steps) {
      const g = new Chess(s.fen); // throws on invalid FEN
      const flipped = new Chess(s.fen.replace(/ [wb] /, g.turn() === "w" ? " b " : " w ").replace(/ [-a-h1-8]+ \d+ \d+$/, " - 0 1"));
      expect(flipped.inCheck(), `${l.id}: ${s.title}`).toBe(false);
    }
  });
});
