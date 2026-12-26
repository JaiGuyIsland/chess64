import { describe, expect, it } from "vitest";
import { champion, colorFor, createTournament, opponentOf, recordResult, userMatch, CUPS, ROUND_NAMES } from "./tournament";

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const TC: [string, number, number] = ["5+0", 5, 0];

describe("tournament", () => {
  it("seeds 8 distinct players into 4 quarter-finals", () => {
    const t = createTournament("rookie", TC, 1500, seeded());
    const players = t.rounds[0].flatMap((m) => [m.a, m.b]);
    expect(new Set(players).size).toBe(8);
    expect(players).toContain("you");
    expect(userMatch(t)).toBeDefined();
    expect(opponentOf(t)).toMatch(/^bot:/);
  });
  it("the top seed meets the bottom seed", () => {
    const t = createTournament("master", TC, 500, seeded()); // you are the weakest -> seed 8
    expect(t.rounds[0][0]).toMatchObject({ a: "bot:8", b: "you" });
  });
  it("winning every round makes you champion", () => {
    let t = createTournament("rookie", TC, 1500, seeded(3));
    for (let r = 0; r < ROUND_NAMES.length; r++) {
      expect(t.round).toBe(r);
      t = recordResult(t, "win", 1500, seeded(r + 5));
    }
    expect(t.status).toBe("won");
    expect(champion(t)).toBe("you");
    expect(t.rounds.map((r) => r.length)).toEqual([4, 2, 1]);
  });
  it("a loss eliminates you and the bracket is completed", () => {
    let t = createTournament("rookie", TC, 1500, seeded(2));
    t = recordResult(t, "win", 1500, seeded(9));
    t = recordResult(t, "loss", 1500, seeded(10));
    expect(t.status).toBe("out");
    expect(champion(t)).toBeDefined();
    expect(champion(t)).not.toBe("you");
    expect(t.rounds[2][0].winner).toBeDefined();
    expect(userMatch(t)).toBeUndefined();
  });
  it("a draw replays the game with the colors swapped", () => {
    let t = createTournament("rookie", TC, 1500, seeded());
    const c0 = colorFor(t);
    t = recordResult(t, "draw", 1500);
    expect(t.status).toBe("active");
    expect(t.round).toBe(0);
    expect(colorFor(t)).not.toBe(c0);
    expect(userMatch(t)).toBeDefined();
  });
  it("does not mutate the previous state", () => {
    const t = createTournament("rookie", TC, 1500, seeded());
    const snapshot = JSON.stringify(t);
    recordResult(t, "win", 1500, seeded(4));
    expect(JSON.stringify(t)).toBe(snapshot);
  });
  it("cups contain 7 bots each", () => {
    expect(CUPS.rookie.botIds).toHaveLength(7);
    expect(CUPS.master.botIds).toHaveLength(7);
  });
});
