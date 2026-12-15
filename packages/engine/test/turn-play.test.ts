import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { applyCardEffect } from "../src/engine";
import { publicView } from "../src/views";
import type { Action, GameEvent } from "../src/types";
import { diceSeq, keepOrder, place, started, types } from "./helpers";

const START = C.startingCash;

describe("turn order and dice", () => {
  it("rolls on the server, moves the token and offers the purchase", () => {
    const g = started(3);
    const ev = g.rollTo(place("Sampaloc"));
    expect(ev).toContainEqual({ type: "rolled", player: "p1", dice: [3, 4] });
    expect(g.p("p1").position).toBe(place("Sampaloc"));
    expect(g.state.turn!.pendingBuy).toBe(place("Sampaloc"));
  });

  it("refuses a roll out of turn", () => {
    const g = started(3);
    g.refuse("p2", { type: "roll" }, "not_your_turn");
  });

  it("refuses rolling twice", () => {
    const g = started(3);
    g.rollTo(place("Sampaloc"));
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
    g.rollTo(place("Sampaloc"));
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
    g.roll(1, 2);
    expect(g.p("p1").position).toBe(place("Baclaran"));
  });

  it("sends the player to detention on the third doubles without moving or paying", () => {
    const g = started(3);
    g.rollTo(place("Tsismis"), 1, 1); // card square: first tsismis card pays 2000
    g.rollTo(place("LRT-1 Carriedo"), 2, 2);
    g.do("p1", { type: "decline" });
    expect(publicView(g.state).turn!.doubles).toBe(2);
    const ev = g.roll(3, 3);
    expect(types(ev)).toContain("detained");
    expect(ev.find((e) => e.type === "detained")).toMatchObject({ reason: "threeDoubles" });
    expect(g.p("p1").position).toBe(place("Presinto"));
    expect(g.p("p1").detention).toBe(0);
    expect(g.p("p1").cash).toBe(START + 2000);
    expect(g.turnPlayer).toBe("p2");
  });

  it("pays the start amount when passing start", () => {
    const g = started(3);
    g.setPos("p1", place("Bonifacio Global City"));
    const ev = g.roll(1, 2);
    expect(types(ev)).toContain("passedStart");
    expect(g.p("p1").position).toBe(place("Tondo"));
    expect(g.p("p1").cash).toBe(START + C.startPay);
  });

  it("does not pay start when sent to detention from before the start square", () => {
    const g = started(3);
    g.setPos("p1", place("Huli Ka!") - 3);
    g.roll(1, 2);
    expect(g.p("p1").position).toBe(place("Presinto"));
    expect(g.p("p1").cash).toBe(START);
  });
});

describe("buying", () => {
  it("buys after confirmation", () => {
    const g = started(3);
    g.rollTo(place("Sampaloc"));
    g.refuse("p1", { type: "buy" }, "needs_confirmation");
    const ev = g.do("p1", { type: "buy", confirmed: true });
    expect(ev).toContainEqual({ type: "bought", player: "p1", square: place("Sampaloc"), price: 1000 });
    expect(g.prop(place("Sampaloc")).owner).toBe("p1");
    expect(g.p("p1").cash).toBe(START - 1000);
  });

  it("leaves the property unowned when declined", () => {
    const g = started(3);
    g.rollTo(place("Sampaloc"));
    g.do("p1", { type: "decline" });
    expect(g.prop(place("Sampaloc")).owner).toBeNull();
    expect(g.p("p1").cash).toBe(START);
  });

  it("refuses a purchase without enough cash", () => {
    const g = started(3);
    g.rollTo(place("Sampaloc"));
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
    g.give("p2", place("Sampaloc"));
    g.rollTo(place("Sampaloc"));
    expect(g.p("p1").cash).toBe(START - 70);
    expect(g.p("p2").cash).toBe(START + 70);

    const h = started(3);
    h.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    h.rollTo(place("Sampaloc"));
    expect(h.p("p2").cash).toBe(START + 140);

    const k = started(3);
    k.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    k.prop(place("Sampaloc")).level = 2;
    k.rollTo(place("Sampaloc"));
    expect(k.p("p2").cash).toBe(START + 980);
  });

  it("charges transit rent by stations owned and utility rent by dice", () => {
    const g = started(3);
    g.give("p2", place("LRT-1 Carriedo"), place("LRT-2 Recto"));
    g.roll(2, 4);
    expect(g.p("p2").cash).toBe(START + 500);

    const u = started(3);
    u.give("p2", place("Kuryente Co-op"));
    u.rollTo(place("Kuryente Co-op"), 2, 3);
    expect(u.p("p2").cash).toBe(START + 5 * 40);
  });

  it.each([[1, 250], [2, 500], [3, 1000], [4, 2000]])("with %i of the 4 stations, landing on one costs ₱%i", (owned, rent) => {
    const g = started(3);
    const stations = ["PNR Tutuban", "LRT-1 Carriedo", "LRT-2 Recto", "MRT-3 Ayala"].map(place);
    g.give("p2", ...stations.slice(0, owned));
    const ev = g.rollTo(stations[0]!);
    expect(ev).toContainEqual({ type: "rentPaid", from: "p1", to: "p2", square: stations[0], amount: rent });
  });

  it("a mortgaged station charges nothing, and still counts for the others", () => {
    const g = started(3);
    g.give("p2", ...["LRT-1 Carriedo", "LRT-2 Recto", "PNR Tutuban", "MRT-3 Ayala"].map(place));
    g.prop(place("PNR Tutuban")).mortgaged = true;
    g.rollTo(place("PNR Tutuban"));
    expect(g.p("p1").cash).toBe(START);
    const h = started(3);
    h.state.properties = g.state.properties;
    h.rollTo(place("LRT-2 Recto"));
    expect(h.p("p1").cash).toBe(START - 2000);
  });

  it("a colour of two doubles the rent only when both are owned", () => {
    const one = started(3);
    one.give("p2", place("Pandacan"), place("Tondo"), place("Paco"));
    one.rollTo(place("Pandacan"), 1, 3);
    expect(one.p("p1").cash).toBe(START - 60);
    const both = started(3);
    both.give("p2", place("Pandacan"), place("Baclaran"));
    both.rollTo(place("Pandacan"), 1, 3);
    expect(both.p("p1").cash).toBe(START - 120);
  });

  it.each(["Tondo", "Paco"])("%s charges ₱60 alone, ₱120 as a pair, the listed rent with houses, and nothing when mortgaged", (name) => {
    const land = (prepare: (g: ReturnType<typeof started>) => void) => {
      const g = started(3);
      g.give("p2", place(name));
      prepare(g);
      // Tondo is the first square, so reaching it with two dice passes Kilometer Zero and collects pay.
      const from = place(name) - 3;
      g.setPos("p1", (from + C.squares.length) % C.squares.length);
      const pay = from < 0 ? C.startPay : 0;
      g.roll(1, 2);
      return START + pay - g.p("p1").cash;
    };
    expect(land(() => {})).toBe(60);
    expect(land((g) => g.give("p2", place("Tondo"), place("Paco")))).toBe(120);
    [300, 840, 2280, 3000, 3720].forEach((rent, i) =>
      expect(land((g) => {
        g.give("p2", place("Tondo"), place("Paco"));
        g.prop(place(name)).level = i + 1;
      })).toBe(rent),
    );
    expect(land((g) => (g.prop(place(name)).mortgaged = true))).toBe(0);
  });

  it("charges nothing on a mortgaged or own property", () => {
    const g = started(3);
    g.give("p2", place("Sampaloc"));
    g.prop(place("Sampaloc")).mortgaged = true;
    g.rollTo(place("Sampaloc"));
    expect(g.p("p1").cash).toBe(START);

    const h = started(3);
    h.give("p1", place("Sampaloc"));
    h.rollTo(place("Sampaloc"));
    expect(h.p("p1").cash).toBe(START);
    expect(h.state.turn!.pendingBuy).toBeNull();
  });

  it("puts the player into debt settlement when rent exceeds cash", () => {
    const g = started(3);
    g.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    g.prop(place("Sampaloc")).level = 5;
    g.p("p1").cash = 1000;
    const ev = g.rollTo(place("Sampaloc"));
    expect(ev).toContainEqual({ type: "inDebt", player: "p1", creditor: "p2", amount: 4340, for: "rent", square: place("Sampaloc") });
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
    expect(ev).toContainEqual({ type: "inDebt", player: "p1", creditor: "bank", amount: 2000, for: "tax", square: place("Barangay Clearance Fee") });
  });

  it("draws the top card, applies it and puts it at the bottom", () => {
    const g = started(3);
    const top = g.state.decks.tsismis[0]!;
    const ev = g.roll(1, 2);
    expect(ev.find((e) => e.type === "cardDrawn")).toMatchObject({ card: top, deck: "tsismis" });
    expect(g.state.decks.tsismis.at(-1)).toBe(top);
    expect(g.p("p1").cash).toBe(START + 2000);
  });

  it("ignores a card chosen by the client", () => {
    const g = started(3);
    const top = g.state.decks.tsismis[0]!;
    const ev = g.do("p1", { type: "roll", card: "t5" } as unknown as Action, diceSeq(1, 2));
    expect(ev.find((e) => e.type === "cardDrawn")).toMatchObject({ card: top });
  });
});

describe("detention", () => {
  function detainedP1() {
    const g = started(3);
    g.setPos("p1", place("Huli Ka!") - 3);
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
    g.setPos("p1", place("Huli Ka!") - 3);
    g.roll(1, 2);
    expect(g.p("p1").detention).toBe(0);
    expect(g.turnPlayer).toBe("p2");
  });

  it("releases on doubles and moves without another roll", () => {
    const g = detainedP1();
    g.roll(2, 2);
    expect(g.p("p1").detention).toBeNull();
    expect(g.p("p1").position).toBe(place("Presinto") + 4);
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
    expect(g.p("p1").position).toBe(place("Presinto") + 3);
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
    g.rollTo(place("Sampaloc"));
    g.tick(90_000);
    expect(g.prop(place("Sampaloc")).owner).toBeNull();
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
    const ev = g.rollTo(place("Sampaloc"));
    expect(ev).toContainEqual({ type: "moved", player: "p1", to: place("Sampaloc"), steps: 7 });
  });

  it("reports a go-back card with a negative step count", () => {
    const g = started(2);
    const p = g.p("p1");
    p.position = 2;
    const events: GameEvent[] = [];
    applyCardEffect(g.state, p, { type: "moveBy", steps: -3 }, events, keepOrder);
    expect(events).toContainEqual({ type: "moved", player: "p1", to: place("Forbes Park"), steps: -3 });
    expect(types(events)).not.toContain("passedStart");
  });

  it("reports a move past Kilometer Zero with the payout first and the full step count", () => {
    const g = started(3);
    g.setPos("p1", place("Traffic Fine"));
    const ev = g.roll(2, 3);
    const moved = ev.findIndex((e) => e.type === "moved");
    const paid = ev.findIndex((e) => e.type === "passedStart");
    expect(ev[moved]).toEqual({ type: "moved", player: "p1", to: place("Paco"), steps: 5 });
    expect(paid).toBeGreaterThanOrEqual(0);
    expect(paid).toBeLessThan(moved);
  });

  it("sends a player to Presinto with a detained event, no movement and no start payout", () => {
    const g = started(3);
    const ev = g.rollTo(place("Huli Ka!"));
    expect(g.p("p1").position).toBe(place("Presinto"));
    expect(types(ev)).toContain("detained");
    expect(ev.find((e) => e.type === "detained")).toMatchObject({ reason: "square" });
    expect(types(ev)).not.toContain("passedStart");
    expect(ev.filter((e) => e.type === "moved")).toEqual([{ type: "moved", player: "p1", to: place("Huli Ka!"), steps: 7 }]);
    expect(g.p("p1").cash).toBe(START);
  });

  it("puts nothing private in a movement event", () => {
    const g = started(3);
    g.p("p1").cash = 4321;
    const moved = g.rollTo(place("Sampaloc")).find((e) => e.type === "moved")!;
    expect(Object.keys(moved).sort()).toEqual(["player", "steps", "to", "type"]);
    expect(JSON.stringify(moved)).not.toContain("4321");
  });
});
