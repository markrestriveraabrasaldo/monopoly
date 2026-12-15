import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { applyCardEffect } from "../src/engine";
import { publicView } from "../src/views";
import type { Action, GameEvent } from "../src/types";
import { keepOrder, started, types } from "./helpers";

const START = C.startingCash;

describe("turn order and dice", () => {
  it("rolls on the server, moves the token and offers the purchase", () => {
    const g = started(3);
    const ev = g.roll(3, 4);
    expect(ev).toContainEqual({ type: "rolled", player: "p1", dice: [3, 4] });
    expect(g.p("p1").position).toBe(7);
    expect(g.state.turn!.pendingBuy).toBe(7);
  });

  it("refuses a roll out of turn", () => {
    const g = started(3);
    g.refuse("p2", { type: "roll" }, "not_your_turn");
  });

  it("refuses rolling twice", () => {
    const g = started(3);
    g.roll(3, 4);
    g.do("p1", { type: "decline" });
    g.refuse("p1", { type: "roll" }, "already_rolled");
  });

  it("ignores dice values sent by a client", () => {
    const g = started(3);
    g.do("p1", { type: "roll", dice: [6, 6] } as unknown as Action, () => 0.01);
    expect(g.state.turn!.lastDice).toEqual([1, 1]);
  });

  it("passes play to the next player and skips players who are out", () => {
    const g = started(3);
    g.roll(3, 4);
    g.do("p1", { type: "decline" });
    g.p("p2").inGame = false;
    g.do("p1", { type: "endTurn" });
    expect(g.turnPlayer).toBe("p3");
  });
});

describe("doubles and the start square", () => {
  it("grants another roll after doubles and refuses ending the turn while it is owed", () => {
    const g = started(3);
    g.roll(2, 2);
    g.do("p1", { type: "decline" });
    expect(g.state.turn!.rollOwed).toBe(true);
    g.refuse("p1", { type: "endTurn" }, "roll_owed");
    g.roll(2, 3);
    expect(g.p("p1").position).toBe(9);
  });

  it("sends the player to detention on the third doubles without moving or paying", () => {
    const g = started(3);
    g.roll(1, 1); // card square: first tsismis card pays 2000
    g.roll(2, 2); // transit
    g.do("p1", { type: "decline" });
    expect(publicView(g.state).turn!.doubles).toBe(2);
    const ev = g.roll(3, 3);
    expect(types(ev)).toContain("detained");
    expect(ev.find((e) => e.type === "detained")).toMatchObject({ reason: "threeDoubles" });
    expect(g.p("p1").position).toBe(9);
    expect(g.p("p1").detention).toBe(0);
    expect(g.p("p1").cash).toBe(START + 2000);
    expect(g.turnPlayer).toBe("p2");
  });

  it("pays the start amount when passing start", () => {
    const g = started(3);
    g.setPos("p1", 34);
    const ev = g.roll(1, 2);
    expect(types(ev)).toContain("passedStart");
    expect(g.p("p1").position).toBe(1);
    expect(g.p("p1").cash).toBe(START + C.startPay);
  });

  it("does not pay start when sent to detention from before the start square", () => {
    const g = started(3);
    g.setPos("p1", 24);
    g.roll(1, 2);
    expect(g.p("p1").position).toBe(9);
    expect(g.p("p1").cash).toBe(START);
  });
});

describe("buying", () => {
  it("buys after confirmation", () => {
    const g = started(3);
    g.roll(3, 4);
    g.refuse("p1", { type: "buy" }, "needs_confirmation");
    const ev = g.do("p1", { type: "buy", confirmed: true });
    expect(ev).toContainEqual({ type: "bought", player: "p1", square: 7, price: 1000 });
    expect(g.prop(7).owner).toBe("p1");
    expect(g.p("p1").cash).toBe(START - 1000);
  });

  it("leaves the property unowned when declined", () => {
    const g = started(3);
    g.roll(3, 4);
    g.do("p1", { type: "decline" });
    expect(g.prop(7).owner).toBeNull();
    expect(g.p("p1").cash).toBe(START);
  });

  it("refuses a purchase without enough cash", () => {
    const g = started(3);
    g.roll(3, 4);
    g.p("p1").cash = 999;
    g.refuse("p1", { type: "buy", confirmed: true }, "not_enough_cash");
  });

  it("refuses buying when not on an unowned property", () => {
    const g = started(3);
    g.refuse("p1", { type: "buy", confirmed: true }, "nothing_to_buy");
    g.roll(2, 3); // tax square
    g.refuse("p1", { type: "buy", confirmed: true }, "nothing_to_buy");
  });
});

describe("rent", () => {
  it("charges base rent, double for a full set and building rent", () => {
    const g = started(3);
    g.give("p2", 7);
    g.roll(3, 4);
    expect(g.p("p1").cash).toBe(START - 70);
    expect(g.p("p2").cash).toBe(START + 70);

    const h = started(3);
    h.give("p2", 7, 8, 10);
    h.roll(3, 4);
    expect(h.p("p2").cash).toBe(START + 140);

    const k = started(3);
    k.give("p2", 7, 8, 10);
    k.prop(7).level = 2;
    k.roll(3, 4);
    expect(k.p("p2").cash).toBe(START + 980);
  });

  it("charges transit rent by stations owned and utility rent by dice", () => {
    const g = started(3);
    g.give("p2", 6, 23);
    g.roll(2, 4);
    expect(g.p("p2").cash).toBe(START + 500);

    const u = started(3);
    u.give("p2", 11);
    u.setPos("p1", 6);
    u.roll(2, 3);
    expect(u.p("p2").cash).toBe(START + 5 * 40);
  });

  it("charges nothing on a mortgaged or own property", () => {
    const g = started(3);
    g.give("p2", 7);
    g.prop(7).mortgaged = true;
    g.roll(3, 4);
    expect(g.p("p1").cash).toBe(START);

    const h = started(3);
    h.give("p1", 7);
    h.roll(3, 4);
    expect(h.p("p1").cash).toBe(START);
    expect(h.state.turn!.pendingBuy).toBeNull();
  });

  it("puts the player into debt settlement when rent exceeds cash", () => {
    const g = started(3);
    g.give("p2", 7, 8, 10);
    g.prop(7).level = 5;
    g.p("p1").cash = 1000;
    const ev = g.roll(3, 4);
    expect(ev).toContainEqual({ type: "inDebt", player: "p1", creditor: "p2", amount: 4340, for: "rent", square: 7 });
    expect(g.p("p1").cash).toBe(1000);
    g.refuse("p1", { type: "endTurn" }, "in_debt");
  });
});

describe("tax and cards", () => {
  it("charges tax to the bank", () => {
    const g = started(3);
    g.roll(2, 3);
    expect(g.p("p1").cash).toBe(START - 2000);
  });

  it("puts the player into debt when tax exceeds cash", () => {
    const g = started(3);
    g.p("p1").cash = 100;
    const ev = g.roll(2, 3);
    expect(ev).toContainEqual({ type: "inDebt", player: "p1", creditor: "bank", amount: 2000, for: "tax", square: 5 });
  });

  it("draws the top card, applies it and puts it at the bottom", () => {
    const g = started(3);
    const top = g.state.decks.tsismis[0]!;
    const ev = g.roll(1, 1);
    expect(ev.find((e) => e.type === "cardDrawn")).toMatchObject({ card: top, deck: "tsismis" });
    expect(g.state.decks.tsismis.at(-1)).toBe(top);
    expect(g.p("p1").cash).toBe(START + 2000);
  });

  it("ignores a card chosen by the client", () => {
    const g = started(3);
    const top = g.state.decks.tsismis[0]!;
    const ev = g.do("p1", { type: "roll", card: "t5" } as unknown as Action, () => 0.01);
    expect(ev.find((e) => e.type === "cardDrawn")).toMatchObject({ card: top });
  });
});

describe("detention", () => {
  function detainedP1() {
    const g = started(3);
    g.setPos("p1", 24);
    g.roll(1, 2);
    for (const id of ["p2", "p3"]) {
      g.do(id, { type: "roll" }, () => 0.5);
      if (g.state.turn!.pendingBuy !== null) g.do(id, { type: "decline" });
      if (g.p(id).debt) g.p(id).debt = null;
      while (g.turnPlayer === id) {
        if (g.state.turn!.pendingBuy !== null) g.do(id, { type: "decline" });
        if (g.state.turn!.rollOwed) g.do(id, { type: "roll" }, () => 0.3);
        else g.do(id, { type: "endTurn" });
      }
    }
    expect(g.turnPlayer).toBe("p1");
    return g;
  }

  it("lands on the send square and ends the turn", () => {
    const g = started(3);
    g.setPos("p1", 24);
    g.roll(1, 2);
    expect(g.p("p1").detention).toBe(0);
    expect(g.turnPlayer).toBe("p2");
  });

  it("releases on doubles and moves without another roll", () => {
    const g = detainedP1();
    g.roll(2, 2);
    expect(g.p("p1").detention).toBeNull();
    expect(g.p("p1").position).toBe(13);
    expect(g.state.turn!.rollOwed).toBe(false);
  });

  it("keeps the player detained after a failed attempt", () => {
    const g = detainedP1();
    expect(publicView(g.state).players.find((p) => p.id === "p1")!.detentionTries).toBe(0);
    const ev = g.roll(1, 2);
    expect(types(ev)).toContain("stayedDetained");
    expect(ev.find((e) => e.type === "stayedDetained")).toMatchObject({ tries: 1 });
    expect(g.p("p1").detention).toBe(1);
    expect(publicView(g.state).players.find((p) => p.id === "p1")!.detentionTries).toBe(1);
    expect(g.turnPlayer).toBe("p2");
  });

  it("forces the fee on the third failed attempt and moves", () => {
    const g = detainedP1();
    g.p("p1").detention = 2;
    g.roll(1, 2);
    expect(g.p("p1").detention).toBeNull();
    expect(g.p("p1").position).toBe(12);
    expect(g.p("p1").cash).toBe(START - C.releaseFee);
  });

  it("refuses paying the fee without enough cash, and using a card not held", () => {
    const g = detainedP1();
    g.p("p1").cash = 100;
    g.refuse("p1", { type: "payRelease" }, "not_enough_cash");
    g.refuse("p1", { type: "useReleaseCard" }, "no_release_card");
  });

  it("releases by paying the fee or using a held card", () => {
    const g = detainedP1();
    g.do("p1", { type: "payRelease" });
    expect(g.p("p1").detention).toBeNull();
    expect(g.p("p1").cash).toBe(START - C.releaseFee);

    const h = detainedP1();
    h.p("p1").releaseCards = ["t6"];
    h.state.decks.tsismis = h.state.decks.tsismis.filter((c) => c !== "t6");
    h.do("p1", { type: "useReleaseCard" });
    expect(h.p("p1").detention).toBeNull();
    expect(h.state.decks.tsismis.at(-1)).toBe("t6");
  });
});

describe("turn timer", () => {
  it("rolls, declines and ends the turn when it expires before rolling", () => {
    const g = started(3);
    g.tick(80_000);
    expect(g.turnPlayer).toBe("p1");
    g.tick(10_000);
    expect(g.turnPlayer).not.toBe("p1");
    expect(g.p("p1").autoPlayedTurns).toBe(1);
    expect(Object.values(g.state.properties).some((x) => x.owner === "p1")).toBe(false);
  });

  it("declines the purchase when it expires on a decision", () => {
    const g = started(3);
    g.roll(3, 4);
    g.tick(90_000);
    expect(g.prop(7).owner).toBeNull();
    expect(g.turnPlayer).toBe("p2");
  });

  it("never expires when switched off", () => {
    const g = started(3, { turnSeconds: 0 });
    g.tick(600_000);
    expect(g.turnPlayer).toBe("p1");
    expect(g.state.clocks.turnRemainingMs).toBeNull();
  });

  it("restarts when the player earns another roll", () => {
    const g = started(3);
    g.tick(60_000);
    g.roll(2, 2);
    expect(g.state.clocks.turnRemainingMs).toBe(90_000);
  });

  it("cannot be extended by a client", () => {
    const g = started(3);
    g.tick(30_000);
    g.refuse("p1", { type: "tick" }, "not_allowed");
    g.refuse("p1", { type: "extendTimer" } as unknown as Action, "unknown_action");
    expect(g.state.clocks.turnRemainingMs).toBe(60_000);
  });
});

describe("host pause", () => {
  it("stops timers and refuses actions while paused", () => {
    const g = started(3);
    g.tick(30_000);
    g.do("p1", { type: "pause" });
    g.tick(120_000);
    expect(g.state.clocks.turnRemainingMs).toBe(60_000);
    expect(g.state.clocks.gameRemainingMs).toBe(90 * 60_000 - 30_000);
    g.refuse("p1", { type: "roll" }, "paused");
    g.do("p1", { type: "resume" });
    g.tick(10_000);
    expect(g.state.clocks.turnRemainingMs).toBe(50_000);
  });

  it("refuses pause and resume from a non-host", () => {
    const g = started(3);
    g.refuse("p2", { type: "pause" }, "not_host");
    g.do("p1", { type: "pause" });
    g.refuse("p2", { type: "resume" }, "not_host");
  });
});

describe("movement events carry their steps (add-jeepney-look-and-feel 4.1, 4.2)", () => {
  it("reports a forward roll with a positive step count", () => {
    const g = started(3);
    const ev = g.roll(3, 4);
    expect(ev).toContainEqual({ type: "moved", player: "p1", to: 7, steps: 7 });
  });

  it("reports a go-back card with a negative step count", () => {
    const g = started(2);
    const p = g.p("p1");
    p.position = 2;
    const events: GameEvent[] = [];
    applyCardEffect(g.state, p, { type: "moveBy", steps: -3 }, events, keepOrder);
    expect(events).toContainEqual({ type: "moved", player: "p1", to: 35, steps: -3 });
    expect(types(events)).not.toContain("passedStart");
  });

  it("reports a move past Kilometer Zero with the payout first and the full step count", () => {
    const g = started(3);
    g.setPos("p1", 33);
    const ev = g.roll(2, 3);
    const moved = ev.findIndex((e) => e.type === "moved");
    const paid = ev.findIndex((e) => e.type === "passedStart");
    expect(ev[moved]).toEqual({ type: "moved", player: "p1", to: 2, steps: 5 });
    expect(paid).toBeGreaterThanOrEqual(0);
    expect(paid).toBeLessThan(moved);
  });

  it("sends a player to Presinto with a detained event, no movement and no start payout", () => {
    const g = started(3);
    g.setPos("p1", 20);
    const ev = g.roll(3, 4);
    expect(g.p("p1").position).toBe(9);
    expect(types(ev)).toContain("detained");
    expect(ev.find((e) => e.type === "detained")).toMatchObject({ reason: "square" });
    expect(types(ev)).not.toContain("passedStart");
    expect(ev.filter((e) => e.type === "moved")).toEqual([{ type: "moved", player: "p1", to: 27, steps: 7 }]);
    expect(g.p("p1").cash).toBe(START);
  });

  it("puts nothing private in a movement event", () => {
    const g = started(3);
    g.p("p1").cash = 4321;
    const moved = g.roll(3, 4).find((e) => e.type === "moved")!;
    expect(Object.keys(moved).sort()).toEqual(["player", "steps", "to", "type"]);
    expect(JSON.stringify(moved)).not.toContain("4321");
  });
});
