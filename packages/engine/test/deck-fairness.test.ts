import { describe, expect, it } from "vitest";
import { lobby } from "./helpers";

// The server shuffles with a secure random source; Math.random stands in for it here.
const secure = Math.random;

describe("card decks are shuffled fairly", () => {
  it("puts every Suerte and Tsismis card in every place about equally often", () => {
    const games = 3000;
    for (const deck of ["suerte", "tsismis"] as const) {
      let counts: number[][] | null = null;
      for (let n = 0; n < games; n++) {
        const g = lobby(3);
        g.do("p1", { type: "start" }, secure);
        const pile = g.state.decks[deck];
        counts ??= pile.map(() => pile.map(() => 0));
        const ids = [...pile].sort();
        pile.forEach((id, place) => counts![ids.indexOf(id)]![place]!++);
      }
      const each = games / counts!.length;
      for (const row of counts!) for (const c of row) expect(Math.abs(c - each) / each).toBeLessThan(0.4);
    }
  });

  it("gives a new order to each game", () => {
    const orders = new Set<string>();
    for (let n = 0; n < 50; n++) {
      const g = lobby(3);
      g.do("p1", { type: "start" }, secure);
      orders.add(g.state.decks.suerte.join());
    }
    expect(orders.size).toBe(50);
  });
});
