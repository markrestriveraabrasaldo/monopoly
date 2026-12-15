import { describe, expect, it } from "vitest";
import { playGame, summarise } from "../sim.ts";

const base = { players: 4, limit: 0, turnSeconds: 45, trade: 0.5 };

describe("balance simulator", () => {
  it("plays a game to the last player, and the same seed gives the same game", () => {
    const a = playGame({ ...base, seed: 5 });
    expect(a.reason).toBe("lastStanding");
    expect(a.winners).toHaveLength(1);
    expect(a.out).toBe(3);
    expect(playGame({ ...base, seed: 5 })).toEqual(a);
  });

  it("stops at the time limit", () => {
    const r = playGame({ ...base, seed: 6, limit: 30 });
    expect(["timeLimit", "lastStanding"]).toContain(r.reason);
    expect(r.turns).toBeLessThanOrEqual(41);
  });

  it("never gets stuck, with few or many players, and shares out exactly one win a game", () => {
    for (const players of [2, 3, 8]) {
      const reports = Array.from({ length: 10 }, (_, i) => playGame({ ...base, players, limit: 90, seed: 100 + i }));
      expect(reports.map((r) => r.reason)).not.toContain("cap");
      expect(summarise(reports).winsByOrder.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    }
  });
});
