import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import type { Bundle } from "../src/types";
import { started, types } from "./helpers";

const START = C.startingCash;
const b = (properties: number[] = [], cash = 0, releaseCards: string[] = []): Bundle => ({ properties, cash, releaseCards });

function setup() {
  const g = started(3);
  g.give("p1", 1);
  g.give("p2", 7);
  g.give("p3", 12);
  return g;
}

describe("who may trade", () => {
  it("delivers an offer from the current player and to the current player", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1], 100), get: b([7]) });
    expect(g.state.offer).toMatchObject({ from: "p1", to: "p2" });
    g.do("p1", { type: "withdrawOffer" });
    g.do("p2", { type: "offer", to: "p1", give: b([7]), get: b([1]) });
    expect(g.state.offer).toMatchObject({ from: "p2", to: "p1" });
  });

  it("refuses an offer between two players who are not on turn", () => {
    const g = setup();
    g.refuse("p2", { type: "offer", to: "p3", give: b([7]), get: b([12]) }, "not_your_turn");
  });

  it("refuses an offer to a player who is out", () => {
    const g = setup();
    g.p("p2").inGame = false;
    g.refuse("p1", { type: "offer", to: "p2", give: b([1]), get: b() }, "offer_invalid");
  });
});

describe("offer contents", () => {
  it("refuses items the proposer does not own", () => {
    const g = setup();
    g.refuse("p1", { type: "offer", to: "p2", give: b([12]), get: b([7]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([], 0, ["t6"]), get: b([7]) }, "offer_invalid");
  });

  it("refuses negative, fractional or excessive cash without revealing balances", () => {
    const g = setup();
    g.refuse("p1", { type: "offer", to: "p2", give: b([], -5), get: b([7]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([], 10.5), get: b([7]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([], START + 1), get: b([7]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([1]), get: b([], START + 1) }, "offer_invalid");
  });

  it("refuses properties in a set with buildings, and empty offers", () => {
    const g = setup();
    g.give("p1", 3, 4);
    g.prop(4).level = 1;
    g.refuse("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) }, "offer_invalid");
    const h = setup();
    h.refuse("p1", { type: "offer", to: "p2", give: b(), get: b() }, "offer_invalid");
  });

  it("cannot express promises of future money", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: { ...b([1]), futureRent: 500 } as unknown as Bundle, get: b([7]) });
    expect(Object.keys(g.state.offer!.give).sort()).toEqual(["cash", "properties", "releaseCards"]);
  });
});

describe("one open offer at a time", () => {
  it("refuses a second offer while one is open", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    g.refuse("p3", { type: "offer", to: "p1", give: b([12]), get: b([1]) }, "offer_open");
  });

  it("cancels the open offer when the turn ends", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    g.roll(2, 3);
    const ev = g.do("p1", { type: "endTurn" });
    expect(ev).toContainEqual({ type: "offerClosed", from: "p1", to: "p2", outcome: "cancelled" });
    expect(g.state.offer).toBeNull();
  });

  it("lets the proposer withdraw", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    g.refuse("p2", { type: "withdrawOffer" }, "not_party");
    g.do("p1", { type: "withdrawOffer" });
    expect(g.state.offer).toBeNull();
    g.do("p1", { type: "offer", to: "p3", give: b([1]), get: b([12]) });
  });
});

describe("responding", () => {
  it("exchanges everything at once on accept and announces it without cash", () => {
    const g = setup();
    g.p("p1").releaseCards = ["t6"];
    g.do("p1", { type: "offer", to: "p2", give: b([1], 300, ["t6"]), get: b([7]) });
    g.refuse("p2", { type: "acceptOffer" }, "needs_confirmation");
    const ev = g.do("p2", { type: "acceptOffer", confirmed: true });
    expect(g.prop(1).owner).toBe("p2");
    expect(g.prop(7).owner).toBe("p1");
    expect(g.p("p1").cash).toBe(START - 300);
    expect(g.p("p2").cash).toBe(START + 300);
    expect(g.p("p2").releaseCards).toEqual(["t6"]);
    const traded = ev.find((e) => e.type === "traded")!;
    expect(JSON.stringify(traded)).not.toMatch(/300/);
    // Whether cash was part of the deal is public, never how much.
    expect(traded).toMatchObject({ aGave: { cash: true }, bGave: { cash: false } });
    expect(g.state.offer).toBeNull();
  });

  it("announces a trade without cash as having none on either side", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    const ev = g.do("p2", { type: "acceptOffer", confirmed: true });
    expect(ev.find((e) => e.type === "traded")).toMatchObject({ aGave: { cash: false }, bGave: { cash: false } });
  });

  it("closes without exchange on decline", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    g.do("p2", { type: "declineOffer" });
    expect(g.prop(1).owner).toBe("p1");
    expect(g.state.offer).toBeNull();
  });

  it("replaces the offer with a counter in the opposite direction", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    const ev = g.do("p2", { type: "counterOffer", give: b([7]), get: b([1], 200) });
    expect(types(ev)).toEqual(["offerClosed", "offerOpened"]);
    expect(g.state.offer).toMatchObject({ from: "p2", to: "p1", get: { cash: 200 } });
  });

  it("refuses responses from anyone but the recipient", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1]), get: b([7]) });
    g.refuse("p3", { type: "acceptOffer", confirmed: true }, "not_party");
    g.refuse("p3", { type: "declineOffer" }, "not_party");
    g.refuse("p1", { type: "acceptOffer", confirmed: true }, "not_party");
    g.refuse("p3", { type: "counterOffer", give: b([12]), get: b([1]) }, "not_party");
  });

  it("fails and closes the offer when items are no longer owned at acceptance", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([1], 500), get: b([7]) });
    g.p("p1").cash = 100;
    const ev = g.do("p2", { type: "acceptOffer", confirmed: true });
    expect(ev).toContainEqual({ type: "offerClosed", from: "p1", to: "p2", outcome: "failed" });
    expect(g.prop(1).owner).toBe("p1");
    expect(g.prop(7).owner).toBe("p2");
    expect(g.state.offer).toBeNull();
  });
});

describe("mortgaged properties", () => {
  it("charges the receiver 10 percent of the mortgage value and keeps it mortgaged", () => {
    const g = setup();
    g.prop(7).mortgaged = true; // mortgage value 500 -> fee 50
    g.do("p1", { type: "offer", to: "p2", give: b([], 100), get: b([7]) });
    g.do("p2", { type: "acceptOffer", confirmed: true });
    expect(g.prop(7)).toMatchObject({ owner: "p1", mortgaged: true });
    expect(g.p("p1").cash).toBe(START - 100 - 50);
  });

  it("refuses the trade when the receiver cannot cover the fee", () => {
    const g = setup();
    g.prop(7).mortgaged = true;
    g.do("p1", { type: "offer", to: "p2", give: b([], 100), get: b([7]) });
    g.p("p1").cash = 120;
    const ev = g.do("p2", { type: "acceptOffer", confirmed: true });
    expect(types(ev)).toContain("offerClosed");
    expect(g.prop(7).owner).toBe("p2");
    expect(g.p("p1").cash).toBe(120);
  });
});

describe("rent money can't be traded away (add-clear-rent-and-ping)", () => {
  /** p1 owes p2 1,200 rent on their own turn and holds `cash`. */
  function owing(cash: number) {
    const g = setup();
    g.p("p1").cash = cash;
    g.p("p1").debt = { creditor: "p2", amount: 1200, for: "rent", square: 7 };
    return g;
  }
  const failed = { type: "offerClosed", from: "p1", to: "p3", outcome: "failed" };

  it("goes through when the rent is still covered, and the rent is still theirs to pay", () => {
    const g = owing(1500);
    g.do("p1", { type: "offer", to: "p3", give: b([], 200), get: b([12]) });
    expect(types(g.do("p3", { type: "acceptOffer", confirmed: true }))).toContain("traded");
    expect(g.p("p1")).toMatchObject({ cash: 1300, debt: { amount: 1200 } });
  });

  it("closes as failed when it would leave them short, whoever offered, and tells the other player nothing more", () => {
    const g = owing(1500);
    g.do("p1", { type: "offer", to: "p3", give: b([], 301), get: b([12]) });
    expect(g.do("p3", { type: "acceptOffer", confirmed: true })).toEqual([failed]);
    expect([g.p("p1").cash, g.prop(12).owner]).toEqual([1500, "p3"]);
    g.do("p3", { type: "offer", to: "p1", give: b([12]), get: b([], 301) });
    expect(g.do("p1", { type: "acceptOffer", confirmed: true })).toEqual([{ ...failed, from: "p3", to: "p1" }]);
    expect(g.p("p1").cash).toBe(1500);
  });

  it("counts the fee on a mortgaged property they would receive", () => {
    const g = owing(1200);
    g.prop(12).mortgaged = true;
    g.do("p1", { type: "offer", to: "p3", give: b([1]), get: b([12]) });
    expect(g.do("p3", { type: "acceptOffer", confirmed: true })).toEqual([failed]);
  });

  it("a player who is still short trades by the normal rules", () => {
    const g = owing(500);
    g.do("p1", { type: "offer", to: "p3", give: b([], 100), get: b([12]) });
    expect(types(g.do("p3", { type: "acceptOffer", confirmed: true }))).toContain("traded");
    expect(g.p("p1")).toMatchObject({ cash: 400, debt: { amount: 1200 } });
  });
});
