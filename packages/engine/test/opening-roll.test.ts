import { describe, expect, it } from "vitest";
import { rollForOrder } from "../src/engine";
import { publicView } from "../src/views";
import { diceSeq, Game, keepOrder } from "./helpers";

describe("rolling for the first turn (add-first-player-roll)", () => {
  it("puts the highest total first, then the next highest", () => {
    const { order, rolls } = rollForOrder(["a", "b", "c"], diceSeq(1, 2, 6, 5, 3, 3));
    expect(order).toEqual(["b", "c", "a"]);
    expect(rolls).toEqual([
      { player: "a", dice: [1, 2], round: 1 },
      { player: "b", dice: [6, 5], round: 1 },
      { player: "c", dice: [3, 3], round: 1 },
    ]);
  });

  it("re-rolls only the tied players to settle their places", () => {
    // a and c tie on 7 below b's 11; c wins the re-roll.
    const { order, rolls } = rollForOrder(["a", "b", "c"], diceSeq(3, 4, 5, 6, 2, 5, 1, 1, 4, 4));
    expect(order).toEqual(["b", "c", "a"]);
    expect(rolls.filter((r) => r.round === 2).map((r) => r.player)).toEqual(["a", "c"]);
  });

  it("keeps join order if a tie never breaks", () => {
    expect(rollForOrder(["a", "b", "c"], keepOrder).order).toEqual(["a", "b", "c"]);
  });

  it("starting the game records the rolls in the event and the public view", () => {
    const g = new Game();
    for (const [i, n] of ["Ana", "Ben"].entries()) g.do(null, { type: "join", seat: `p${i + 1}`, nickname: n, token: ["jeepney", "tricycle"][i]! });
    const ev = g.do("p1", { type: "start" }, diceSeq(1, 1, 4, 4));
    expect(g.state.order).toEqual(["p2", "p1"]);
    expect(ev.find((e) => e.type === "started")).toMatchObject({ order: ["p2", "p1"], rolls: [{ player: "p1", dice: [1, 1] }, { player: "p2", dice: [4, 4] }] });
    expect(publicView(g.state).openingRolls).toHaveLength(2);
    expect(g.state.turn!.player).toBe("p2");
  });
});
