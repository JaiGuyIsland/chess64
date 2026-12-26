import { describe, expect, it } from "vitest";
import { groupBy, openingOf, outcomeOf, overall, streaks } from "./stats";
import type { SavedGame } from "./store";

const game = (over: Partial<SavedGame>): SavedGame => ({
  id: String(Math.random()), date: 0, pgn: "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6", result: "1-0", reason: "checkmate", userColor: "white",
  botName: "Nova", botElo: 1400, timeLabel: "10+0", rated: true, ...over,
});

describe("stats", () => {
  it("outcome is relative to the user's color", () => {
    expect(outcomeOf(game({ result: "1-0", userColor: "white" }))).toBe("win");
    expect(outcomeOf(game({ result: "1-0", userColor: "black" }))).toBe("loss");
    expect(outcomeOf(game({ result: "1/2-1/2" }))).toBe("draw");
  });
  it("tallies and groups", () => {
    const gs = [game({}), game({ result: "0-1" }), game({ botName: "Pip", botElo: 500 })];
    expect(overall(gs)).toEqual({ win: 2, draw: 0, loss: 1, total: 3 });
    expect(groupBy(gs, (g) => g.botName)[0][0]).toBe("Nova");
  });
  it("streaks are computed newest-first", () => {
    // newest first: W W L W  -> current 2, best 2
    const gs = [game({}), game({}), game({ result: "0-1" }), game({})];
    expect(streaks(gs)).toEqual({ current: 2, best: 2 });
  });
  it("names openings from the PGN", () => {
    expect(openingOf(game({}))).toContain("Ruy Lopez");
  });
});

import { PRESETS } from "./positions";
import { validatePosition } from "@chess64/chess-core";

describe("position presets", () => {
  it("are all valid, playable positions", () => {
    for (const p of PRESETS) expect(validatePosition(p.fen), p.name).toMatchObject({ ok: true });
  });
});
