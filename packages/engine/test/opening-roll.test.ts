import { describe, expect, it } from "vitest";
import { rollForOrder } from "../src/engine";
import { publicView } from "../src/views";
import { diceSeq, keepOrder, lobby, types } from "./helpers";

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

  it("everyone rolls from their phone; highest goes first", () => {
    const g = lobby(3);
    expect(types(g.do("p1", { type: "start" }))).toEqual(["openingBegan"]);
    expect(g.state.turn).toBeNull();
    expect(publicView(g.state).opening).toMatchObject({ round: 1, waiting: ["p1", "p2", "p3"] });
    g.refuse("p1", { type: "buy", confirmed: true }, "wrong_phase");
    expect(g.do("p2", { type: "roll" }, diceSeq(6, 5))).toEqual([{ type: "openingRolled", player: "p2", dice: [6, 5], round: 1, auto: false }]);
    g.refuse("p2", { type: "roll" }, "already_rolled");
    g.do("p1", { type: "roll" }, diceSeq(1, 1));
    const ev = g.do("p3", { type: "roll" }, diceSeq(3, 3));
    expect(g.state.order).toEqual(["p2", "p3", "p1"]);
    expect(ev.find((e) => e.type === "started")).toMatchObject({ order: ["p2", "p3", "p1"] });
    expect(g.state.turn!.player).toBe("p2");
    expect(g.state.opening).toBeNull();
    expect(publicView(g.state).openingRolls).toHaveLength(3);
  });

  it("only tied players roll again", () => {
    const g = lobby(3);
    g.do("p1", { type: "start" });
    g.do("p1", { type: "roll" }, diceSeq(4, 4));
    g.do("p2", { type: "roll" }, diceSeq(1, 2));
    const ev = g.do("p3", { type: "roll" }, diceSeq(5, 3));
    expect(ev).toContainEqual({ type: "openingTied", players: ["p1", "p3"], round: 2 });
    expect(publicView(g.state).opening).toMatchObject({ round: 2, waiting: ["p1", "p3"], groups: [["p1", "p3"], ["p2"]] });
    g.refuse("p2", { type: "roll" }, "not_your_turn");
    g.do("p3", { type: "roll" }, diceSeq(6, 6));
    g.do("p1", { type: "roll" }, diceSeq(2, 2));
    expect(g.state.order).toEqual(["p3", "p1", "p2"]);
  });

  it("never rolls for anyone on its own, and the game clock waits", () => {
    const g = lobby(3);
    g.do("p1", { type: "setSettings", timeLimitMinutes: 60 });
    g.do("p1", { type: "start" });
    g.do("p1", { type: "roll" }, diceSeq(6, 6));
    g.tick(10 * 60_000);
    expect(publicView(g.state).opening).toMatchObject({ waiting: ["p2", "p3"] });
    expect(g.state.clocks.gameRemainingMs).toBe(60 * 60_000);
  });

  it("the host can roll for everyone left; others cannot", () => {
    const g = lobby(3);
    g.do("p1", { type: "start" });
    g.refuse("p2", { type: "rollForRest", confirmed: true }, "not_host");
    g.refuse("p1", { type: "rollForRest" }, "needs_confirmation");
    g.do("p1", { type: "rollForRest", confirmed: true }, diceSeq(1, 1, 2, 2, 3, 3));
    expect(g.state.order).toEqual(["p3", "p2", "p1"]);
  });

  it("a player who leaves during the opening roll is left out and play still starts", () => {
    const g = lobby(3);
    g.do("p1", { type: "start" });
    g.do("p1", { type: "roll" }, diceSeq(2, 2));
    g.do("p2", { type: "roll" }, diceSeq(5, 5));
    g.do("p3", { type: "leave", confirmed: true });
    expect(g.state.opening).toBeNull();
    expect(g.state.order.slice(0, 2)).toEqual(["p2", "p1"]);
    expect(g.state.turn!.player).toBe("p2");
  });
});

describe("closing a game for a new one", () => {
  it("the host can close the game for a new one, with confirmation; others cannot", () => {
    const g = lobby(3);
    g.do("p1", { type: "start" });
    g.refuse("p2", { type: "newGame", confirmed: true }, "not_host");
    g.refuse("p1", { type: "newGame" }, "needs_confirmation");
    const ev = g.do("p1", { type: "newGame", confirmed: true });
    expect(ev).toContainEqual({ type: "ended", winners: [], reason: "newGame", by: "p1" });
    expect(publicView(g.state)).toMatchObject({ phase: "ended", endReason: "newGame", closedBy: "p1", opening: null });
    g.refuse("p2", { type: "roll" }, "game_over");
  });

  it("the board can close the game too, even while paused", () => {
    const g = lobby(2);
    g.do("p1", { type: "start" });
    g.finishOpening();
    g.do("p1", { type: "pause" });
    g.do(null, { type: "newGame" });
    expect(g.state.closedBy).toBe("board");
  });

  it("cannot close a game still in the lobby", () => {
    lobby(2).refuse("p1", { type: "newGame", confirmed: true }, "wrong_phase");
  });
});
