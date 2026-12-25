import { describe, expect, it, onTestFinished } from "vitest";
import { RULE_SWITCHES } from "../src/types";
import { applyCardEffect } from "../src/engine";
import { manilaContent as C } from "../src/content/manila";
import { validateContent } from "../src/content/validate";
import type { CardEffect, GameContent } from "../src/content/types";
import type { Action, GameEvent } from "../src/types";
import { keepOrder, place, started } from "./helpers";

/** This test checks the timer while raising money, which RULE_SWITCHES turns off in play. */
function oldDebtTimer(): void {
  RULE_SWITCHES.debtStopsTurnTimer = false;
  onTestFinished(() => {
    RULE_SWITCHES.debtStopsTurnTimer = true;
  });
}

const allCards = Object.values(C.decks).flatMap((d) => d.cards);

describe("card effects", () => {
  for (const card of allCards) {
    it(`applies ${card.id}: ${card.effect.type}`, () => {
      const g = started(2);
      const p = g.p("p1");
      p.position = place("Tsismis");
      g.give("p1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
      g.prop(place("Sampaloc")).level = 2;
      g.prop(place("Santa Mesa")).level = 5;
      const before = { cash: p.cash, pos: p.position };
      const events: GameEvent[] = [];
      applyCardEffect(g.state, p, card.effect, events, keepOrder);
      const e = card.effect;
      switch (e.type) {
        case "gain":
          expect(p.cash).toBe(before.cash + e.amount);
          break;
        case "pay":
          expect(p.cash).toBe(before.cash - e.amount);
          break;
        case "repairs":
          expect(p.cash).toBe(before.cash - (2 * e.perHouse + e.perTower));
          break;
        case "moveTo":
          expect(p.position).toBe(e.square);
          if (e.square <= before.pos) expect(events.map((x) => x.type)).toContain("passedStart");
          break;
        case "moveBy":
          expect(p.position).toBe((before.pos + e.steps + C.squares.length) % C.squares.length);
          break;
        case "nearestTransit":
          expect(p.position).toBe(place("LRT-1 Carriedo"));
          break;
        case "nearestUtility":
          expect(p.position).toBe(place("Kuryente Co-op"));
          break;
        case "fromEach":
          expect(p.cash).toBe(before.cash + e.amount);
          break;
        case "toEach":
          expect(p.cash).toBe(before.cash - e.amount);
          break;
        case "goToDetention":
          expect(p.position).toBe(place("Presinto"));
          expect(p.detention).toBe(0);
          expect(p.cash).toBe(before.cash);
          expect(events.find((x) => x.type === "detained")).toMatchObject({ reason: "card" });
          break;
        case "releaseCard":
          expect(p.cash).toBe(before.cash);
          break;
      }
    });
  }

  it("keeps a drawn release card with the player instead of returning it to the deck", () => {
    const g = started(2);
    g.state.decks.tsismis = ["t6", ...g.state.decks.tsismis.filter((c) => c !== "t6")];
    g.roll(1, 2);
    expect(g.p("p1").releaseCards).toEqual(["t6"]);
    expect(g.state.decks.tsismis).not.toContain("t6");
  });

  it("rejects a card with an unknown effect type in content validation", () => {
    const bad = { ...C, decks: { ...C.decks, suerte: { name: "Suerte", cards: [{ id: "x", deck: "suerte", text: "?", effect: { type: "teleport" } as unknown as CardEffect }] } } } as GameContent;
    expect(validateContent(bad).join(" ")).toMatch(/unknown effect type teleport/);
  });

  it("throws on an unknown effect at runtime instead of silently ignoring it", () => {
    const g = started(2);
    expect(() => applyCardEffect(g.state, g.p("p1"), { type: "teleport" } as unknown as CardEffect, [], keepOrder)).toThrow(/unknown card effect/);
  });
});

/** Puts a card on top of its deck and rolls 3 and 4 onto that deck's square. */
function draw(g: ReturnType<typeof started>, id: string, square: number): GameEvent[] {
  const pile = g.state.decks[id[0] === "t" ? "tsismis" : "suerte"];
  pile.splice(pile.indexOf(id), 1);
  pile.unshift(id);
  return g.rollTo(square);
}
const TSISMIS = 29;
const SUERTE = 18;
const cash = (g: ReturnType<typeof started>) => g.state.players.map((p) => p.cash);

describe("cards that move money between players", () => {
  it("collects the birthday money from everyone in the game, and says who paid", () => {
    const g = started(4);
    const ev = draw(g, "t13", TSISMIS);
    expect(cash(g)).toEqual([16500, 14500, 14500, 14500]);
    expect(ev).toContainEqual({ type: "fromEach", player: "p1", others: ["p2", "p3", "p4"], amount: 500 });
  });

  it("leaves out a player who is out", () => {
    const g = started(4);
    g.do("p4", { type: "leave", confirmed: true });
    draw(g, "t13", TSISMIS);
    expect(cash(g)).toEqual([16000, 14500, 14500, 0]);
  });

  it("lets someone who can't pay owe it to the birthday player, while the game goes on", () => {
    const g = started(3);
    g.give("p2", place("Tondo"), place("Paco"));
    g.p("p2").cash = 200;
    const ev = draw(g, "t13", TSISMIS);
    expect(cash(g)).toEqual([15500, 200, 14500]);
    expect(ev).toContainEqual({ type: "fromEach", player: "p1", others: ["p3"], amount: 500 });
    expect(ev).toContainEqual({ type: "inDebt", player: "p2", creditor: "p1", amount: 500, for: "card" });
    g.refuse("p3", { type: "payDebt" });
    g.refuse("p1", { type: "payDebt" }, "not_in_debt");
    expect(g.do("p2", { type: "mortgage", square: place("Tondo"), confirmed: true })).toContainEqual({ type: "debtPaid", player: "p2", creditor: "p1", amount: 500 });
    expect(cash(g)).toEqual([16000, 0, 14500]);
    expect(g.p("p2").debt).toBeNull();
    g.do("p1", { type: "endTurn" });
  });

  it("ignores a card, an amount or payers named by a client", () => {
    const g = started(4);
    draw(g, "t13", TSISMIS);
    const before = cash(g);
    g.do("p1", { type: "endTurn", card: "t13", amount: 9999, others: ["p2"] } as unknown as Action);
    expect(cash(g)).toEqual(before);
    for (const type of ["fromEach", "toEach"]) expect(() => g.do("p1", { type, amount: 500 } as unknown as Action)).toThrow();
    expect(cash(g)).toEqual(before);
  });

  it("pays each player for the bet", () => {
    const g = started(4);
    expect(draw(g, "s13", SUERTE)).toContainEqual({ type: "toEach", player: "p1", others: ["p2", "p3", "p4"], amount: 500 });
    expect(cash(g)).toEqual([13500, 15500, 15500, 15500]);
  });

  it("pays nobody until the whole bet is raised, then everyone at once", () => {
    const g = started(4);
    g.give("p1", place("Forbes Park"));
    g.p("p1").cash = 1000;
    expect(draw(g, "s13", SUERTE)).toContainEqual({ type: "inDebt", player: "p1", creditor: "bank", amount: 1500, for: "card", shares: ["p2", "p3", "p4"] });
    expect(cash(g)).toEqual([1000, 15000, 15000, 15000]);
    g.refuse("p1", { type: "endTurn" }, "in_debt");
    const ev = g.do("p1", { type: "mortgage", square: place("Forbes Park"), confirmed: true });
    expect(ev).toContainEqual({ type: "toEach", player: "p1", others: ["p2", "p3", "p4"], amount: 500 });
    expect(cash(g)).toEqual([1500, 15500, 15500, 15500]);
  });

  it("takes off the share of a player who leaves before the bet is paid", () => {
    const g = started(4);
    g.give("p1", place("Forbes Park"));
    g.p("p1").cash = 900;
    draw(g, "s13", SUERTE);
    expect(g.do("p3", { type: "leave", confirmed: true })).toContainEqual({ type: "debtDropped", player: "p1", creditor: "p3", amount: 500 });
    expect(g.p("p1").debt).toMatchObject({ amount: 1000, shares: ["p2", "p4"] });
    g.do("p4", { type: "leave", confirmed: true });
    // ₱500 is left, and that she has: it is paid at once.
    expect(g.p("p1").debt).toBeNull();
    expect(cash(g)).toEqual([400, 15500, 0, 0]);
  });

  it("goes bankrupt to the bank when the bet can't be paid", () => {
    const g = started(3);
    g.p("p1").cash = 0;
    draw(g, "s13", SUERTE);
    expect(g.do("p1", { type: "declareBankruptcy", confirmed: true })).toContainEqual(expect.objectContaining({ type: "out", player: "p1", creditor: "bank" }));
    expect(cash(g)).toEqual([0, 15000, 15000]);
  });
});

describe("debts in line", () => {
  /** p2 owes p1 for a birthday, and then p3 has one too. */
  const two = (p2cash = 200) => {
    const g = started(4);
    g.give("p2", place("Tondo"), place("Forbes Park"));
    g.p("p2").cash = p2cash;
    draw(g, "t13", TSISMIS);
    g.state.turn!.player = "p3";
    Object.assign(g.state.turn!, { rolled: false, rollOwed: true });
    draw(g, "t13", TSISMIS);
    return g;
  };

  it("keeps the second debt behind the first, and takes nothing for it from money being raised", () => {
    const g = two();
    expect(g.p("p2").cash).toBe(200);
    expect(g.p("p2").debt).toMatchObject({ creditor: "p1", amount: 500 });
    expect(g.p("p2").alsoOwes).toEqual([{ creditor: "p3", amount: 500, for: "card" }]);
    g.do("p2", { type: "mortgage", square: place("Tondo"), confirmed: true });
    expect(g.p("p2")).toMatchObject({ cash: 0, debt: { creditor: "p3", amount: 500 } });
    g.do("p2", { type: "mortgage", square: place("Forbes Park"), confirmed: true });
    expect(g.p("p2")).toMatchObject({ cash: 1500, debt: null });
  });

  it("pays both when one sale covers both", () => {
    const g = two();
    const ev = g.do("p2", { type: "mortgage", square: place("Forbes Park"), confirmed: true });
    expect(ev.filter((e) => e.type === "debtPaid").map((e) => e.type === "debtPaid" && e.creditor)).toEqual(["p1", "p3"]);
    expect(g.p("p2")).toMatchObject({ cash: 1200, debt: null });
  });

  it("gives everything to the first one owed when they go bankrupt, and ends the other debt", () => {
    const g = two();
    g.do("p2", { type: "declareBankruptcy", confirmed: true });
    expect(g.p("p2")).toMatchObject({ inGame: false, debt: null });
    expect(g.p("p2").alsoOwes).toBeUndefined();
    expect(g.prop(place("Forbes Park")).owner).toBe("p1");
  });

  it("calls off a debt to someone who leaves, and the next one moves up", () => {
    const g = two();
    expect(g.do("p1", { type: "leave", confirmed: true })).toContainEqual({ type: "debtDropped", player: "p2", creditor: "p1", amount: 500 });
    expect(g.p("p2").debt).toMatchObject({ creditor: "p3" });
  });

  it("owes whoever took over from a bankrupt creditor, unless that is the debtor", () => {
    for (const [heir, debt] of [["p4", { creditor: "p4", amount: 500 }], ["p2", null]] as const) {
      const g = started(4);
      g.p("p2").cash = 200;
      draw(g, "t13", TSISMIS);
      g.p("p1").debt = { creditor: heir, amount: 99_999, for: "rent", square: 1 };
      g.p("p1").cash = 100;
      g.do("p1", { type: "declareBankruptcy", confirmed: true });
      if (debt) expect(g.p("p2").debt).toMatchObject(debt);
      else expect(g.p("p2").debt).toBeNull();
    }
  });

  it("puts an inheritance fee behind a debt to a player instead of replacing it", () => {
    const g = started(4);
    g.p("p2").cash = 0;
    draw(g, "t13", TSISMIS);
    g.give("p1", place("Forbes Park"));
    g.prop(place("Forbes Park")).mortgaged = true;
    Object.assign(g.p("p1"), { cash: 0, debt: { creditor: "p2", amount: 9000, for: "rent", square: 1 } });
    g.p("p2").debt = { creditor: "p3", amount: 500, for: "card" };
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(g.p("p2").debt).toMatchObject({ creditor: "p3", amount: 500 });
    expect(g.p("p2").alsoOwes).toEqual([{ creditor: "bank", amount: 200, for: "inheritFee" }]);
  });

  it("lets the turn timer settle every debt in line", () => {
    oldDebtTimer();
    const g = two();
    g.do("p3", { type: "endTurn" });
    g.state.turn!.player = "p2";
    g.tick(g.state.clocks.turnRemainingMs! + 10_000);
    expect(g.p("p2").debt).toBeNull();
    expect(g.p("p2").inGame).toBe(true);
  });
});

describe("cards that charge more than normal rent", () => {
  const TUTUBAN = place("PNR Tutuban");
  const TUBIG = place("Tubig Works");

  it("charges double rent at the nearest train", () => {
    const g = started(2);
    g.give("p2", TUTUBAN, place("LRT-2 Recto"));
    expect(draw(g, "s15", SUERTE)).toContainEqual({ type: "rentPaid", from: "p1", to: "p2", square: TUTUBAN, amount: 1000, double: true });
    expect(cash(g)).toEqual([14000, 16000]);
  });

  it("charges 100 times the dice at the nearest utility", () => {
    const g = started(2);
    g.give("p2", TUBIG);
    expect(draw(g, "s14", SUERTE)).toContainEqual({ type: "rentPaid", from: "p1", to: "p2", square: TUBIG, amount: 700, times: 100 });
  });

  it("offers an unowned one at its normal price", () => {
    const g = started(2);
    draw(g, "s14", SUERTE);
    expect(g.state.turn!.pendingBuy).toBe(TUBIG);
    g.do("p1", { type: "buy", confirmed: true });
    expect(g.p("p1").cash).toBe(13500);
  });

  it("charges nothing for a mortgaged one or her own", () => {
    for (const [owner, mortgaged] of [["p2", true], ["p1", false]] as const) {
      const g = started(2);
      g.give(owner, TUTUBAN);
      g.prop(TUTUBAN).mortgaged = mortgaged;
      draw(g, "s16", SUERTE);
      expect(cash(g)).toEqual([15000, 15000]);
    }
  });

  it("owes the double rent when it is more than her cash", () => {
    const g = started(2);
    g.give("p2", TUTUBAN);
    g.p("p1").cash = 300;
    draw(g, "s15", SUERTE);
    expect(g.p("p1").debt).toEqual({ creditor: "p2", amount: 500, for: "rent", square: TUTUBAN });
  });

  it("charges normal rent when a card only sends her there", () => {
    const g = started(2);
    g.give("p2", TUTUBAN);
    expect(draw(g, "s17", SUERTE)).toContainEqual({ type: "rentPaid", from: "p1", to: "p2", square: TUTUBAN, amount: 250 });
  });
});
