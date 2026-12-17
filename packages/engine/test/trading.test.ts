import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { COLOUR_SIGN_MS, TRADE_SCENE_MS, type Bundle } from "../src/types";
import { privateView, publicView } from "../src/views";
import { promisedCash, upgradeState } from "../src/engine";
import { lobby, place, started, type Game, types } from "./helpers";

const START = C.startingCash;
const b = (properties: number[] = [], cash = 0, releaseCards: string[] = []): Bundle => ({ properties, cash, releaseCards });

const TONDO = place("Tondo");
const SAMPALOC = place("Sampaloc");
const BINONDO = place("Binondo");

/** The number of the newest open offer. */
const last = (g: Game) => g.state.offers.at(-1)?.id ?? 0;

/** Plays the rest of the turn without buying anything. */
function endTurn(g: Game) {
  const who = g.turnPlayer;
  if (g.state.turn!.rollOwed) {
    g.setPos(who, 0);
    g.roll(2, 5); // Baclaran, which nobody owns here
  }
  if (g.state.turn!.pendingBuy !== null) g.do(who, { type: "decline" });
  return g.do(who, { type: "endTurn" });
}

function setup() {
  const g = started(3);
  g.give("p1", place("Tondo"));
  g.give("p2", place("Sampaloc"));
  g.give("p3", place("Binondo"));
  return g;
}

describe("who may trade", () => {
  it("delivers an offer from the current player and to the current player", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO], 100), get: b([SAMPALOC]) });
    expect(g.state.offers[0]).toMatchObject({ from: "p1", to: "p2" });
    g.do("p1", { type: "withdrawOffer", offer: last(g) });
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    expect(g.state.offers[0]).toMatchObject({ from: "p2", to: "p1" });
  });

  it("delivers an offer between two players who are not on turn", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p3", give: b([SAMPALOC]), get: b([BINONDO]) });
    expect(privateView(g.state, "p3")!.offers).toHaveLength(1);
    expect(privateView(g.state, "p1")!.offers).toEqual([]);
  });

  it("refuses offers in a pause, in an auction and before the first turn", () => {
    const g = setup();
    const offer = { type: "offer", to: "p3", give: b([SAMPALOC]), get: b([BINONDO]) } as const;
    g.do("p1", { type: "pause" });
    g.refuse("p2", offer, "paused");
    g.do("p1", { type: "resume" });
    g.state.settings.auctions = true;
    g.rollTo(place("Quiapo"));
    g.do("p1", { type: "decline" });
    g.refuse("p2", offer, "auction_running");
    const l = lobby(3);
    l.do("p1", { type: "start" });
    l.refuse("p2", { type: "offer", to: "p3", give: b([], 100), get: b([], 50) }, "wrong_phase");
  });

  it("refuses an offer to a player who is out", () => {
    const g = setup();
    g.p("p2").inGame = false;
    g.refuse("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b() }, "offer_invalid");
  });
});

describe("offer contents", () => {
  it("refuses items the proposer does not own", () => {
    const g = setup();
    g.refuse("p1", { type: "offer", to: "p2", give: b([BINONDO]), get: b([SAMPALOC]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([], 0, ["t6"]), get: b([SAMPALOC]) }, "offer_invalid");
  });

  it("refuses negative, fractional or excessive cash without revealing balances", () => {
    const g = setup();
    g.refuse("p1", { type: "offer", to: "p2", give: b([], -5), get: b([SAMPALOC]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([], 10.5), get: b([SAMPALOC]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([], START + 1), get: b([SAMPALOC]) }, "offer_invalid");
    g.refuse("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([], START + 1) }, "offer_invalid");
  });

  it("refuses properties in a set with buildings, and empty offers", () => {
    const g = setup();
    g.give("p1", place("Paco"));
    g.prop(place("Paco")).level = 1;
    g.refuse("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) }, "offer_invalid");
    const h = setup();
    h.refuse("p1", { type: "offer", to: "p2", give: b(), get: b() }, "offer_invalid");
  });

  it("cannot express promises of future money", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: { ...b([TONDO]), futureRent: 500 } as unknown as Bundle, get: b([SAMPALOC]) });
    expect(Object.keys(g.state.offers[0]!.give).sort()).toEqual(["cash", "properties", "releaseCards"]);
  });
});

describe("one open offer per pair", () => {
  it("lets several players have an offer open with the player on turn", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([TONDO]) });
    expect(g.state.offers.map((o) => o.from)).toEqual(["p2", "p3"]);
    expect(privateView(g.state, "p1")!.offers).toHaveLength(2);
  });

  it("refuses a second offer between the same two players, in either direction", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    g.refuse("p1", { type: "offer", to: "p2", give: b([TONDO], 5), get: b([SAMPALOC]) }, "offer_open");
    g.refuse("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) }, "offer_open");
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([TONDO]) });
  });

  it("stays open for one round: doubles are not a turn, and the last turn closes it", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p3", give: b([SAMPALOC]), get: b([], 100) });
    expect(g.state.offers[0]!.turnsLeft).toBe(3);
    g.roll(2, 2);
    if (g.state.turn!.pendingBuy !== null) g.do("p1", { type: "decline" });
    expect(g.state.offers[0]!.turnsLeft).toBe(3);
    endTurn(g);
    endTurn(g);
    expect(g.state.offers).toMatchObject([{ turnsLeft: 1 }]);
    endTurn(g);
    expect(g.state.offers).toEqual([]);
    expect(privateView(g.state, "p2")!.closedOffers).toMatchObject([{ why: "roundOver" }]);
    expect(privateView(g.state, "p1")!.closedOffers).toEqual([]);
  });

  it("a counter starts a new round", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p3", give: b([SAMPALOC]), get: b([], 100) });
    endTurn(g);
    g.do("p3", { type: "counterOffer", offer: last(g), give: b([], 50), get: b([SAMPALOC]) });
    expect(g.state.offers).toMatchObject([{ from: "p3", turnsLeft: 3 }]);
  });

  it("shows a closed offer through the next turn, then forgets it", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    g.do("p1", { type: "declineOffer", offer: last(g) });
    const end = (who: string, x: number, y: number) => {
      g.roll(x, y);
      if (g.state.turn!.pendingBuy !== null) g.do(who, { type: "decline" });
      g.do(who, { type: "endTurn" });
    };
    end("p1", 3, 4);
    expect(privateView(g.state, "p2")!.closedOffers).toMatchObject([{ why: "declined" }]);
    end("p2", 1, 2);
    expect(privateView(g.state, "p2")!.closedOffers).toEqual([]);
  });

  it("stays open when the turn timer ends the turn", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    g.tick((g.state.settings.turnSeconds + 10) * 1000);
    expect(g.turnPlayer).toBe("p2");
    expect(g.state.offers).toMatchObject([{ turnsLeft: 2 }]);
  });

  it("a player who leaves closes only their own offers", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([], 10) });
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([], 10) });
    g.do("p2", { type: "leave", confirmed: true });
    expect(g.state.offers.map((o) => o.from)).toEqual(["p3"]);
    expect(privateView(g.state, "p1")!.closedOffers).toMatchObject([{ from: "p2", why: "left" }]);
  });

  it("lets the proposer withdraw", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    g.refuse("p2", { type: "withdrawOffer", offer: last(g) }, "not_party");
    g.do("p1", { type: "withdrawOffer", offer: last(g) });
    expect(g.state.offers).toEqual([]);
    g.do("p1", { type: "offer", to: "p3", give: b([TONDO]), get: b([BINONDO]) });
  });
});

describe("responding", () => {
  it("exchanges everything at once on accept and announces it without cash", () => {
    const g = setup();
    g.p("p1").releaseCards = ["t6"];
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO], 300, ["t6"]), get: b([SAMPALOC]) });
    g.refuse("p2", { type: "acceptOffer", offer: last(g) }, "needs_confirmation");
    const ev = g.do("p2", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(g.prop(place("Tondo")).owner).toBe("p2");
    expect(g.prop(place("Sampaloc")).owner).toBe("p1");
    expect(g.p("p1").cash).toBe(START - 300);
    expect(g.p("p2").cash).toBe(START + 300);
    expect(g.p("p2").releaseCards).toEqual(["t6"]);
    const traded = ev.find((e) => e.type === "traded")!;
    expect(JSON.stringify(traded)).not.toMatch(/300/);
    // Whether cash was part of the deal is public, never how much.
    expect(traded).toMatchObject({ aGave: { cash: true }, bGave: { cash: false } });
    expect(g.state.offers).toEqual([]);
  });

  it("announces a trade without cash as having none on either side", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    const ev = g.do("p2", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(ev.find((e) => e.type === "traded")).toMatchObject({ aGave: { cash: false }, bGave: { cash: false } });
  });

  it("closes without exchange on decline", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    g.do("p2", { type: "declineOffer", offer: last(g) });
    expect(g.prop(place("Tondo")).owner).toBe("p1");
    expect(g.state.offers).toEqual([]);
  });

  it("replaces the offer with a counter in the opposite direction", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    const ev = g.do("p2", { type: "counterOffer", offer: last(g), give: b([SAMPALOC]), get: b([TONDO], 200) });
    expect(types(ev)).toEqual(["offerClosed", "offerOpened"]);
    expect(g.state.offers[0]).toMatchObject({ from: "p2", to: "p1", get: { cash: 200 } });
  });

  it("refuses responses from anyone but the recipient", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    g.refuse("p3", { type: "acceptOffer", offer: last(g), confirmed: true }, "not_party");
    g.refuse("p3", { type: "declineOffer", offer: last(g) }, "not_party");
    g.refuse("p1", { type: "acceptOffer", offer: last(g), confirmed: true }, "not_party");
    g.refuse("p3", { type: "counterOffer", offer: last(g), give: b([BINONDO]), get: b([TONDO]) }, "not_party");
  });

  it("fails and closes the offer when items are no longer owned at acceptance", () => {
    const g = setup();
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO], 500), get: b([SAMPALOC]) });
    g.p("p1").cash = 100;
    const ev = g.do("p2", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(ev).toContainEqual({ type: "offerClosed", from: "p1", to: "p2", outcome: "failed" });
    expect(g.prop(place("Tondo")).owner).toBe("p1");
    expect(g.prop(place("Sampaloc")).owner).toBe("p2");
    expect(g.state.offers).toEqual([]);
  });
});

describe("mortgaged properties", () => {
  it("charges the receiver 10 percent of the mortgage value and keeps it mortgaged", () => {
    const g = setup();
    g.prop(place("Sampaloc")).mortgaged = true; // mortgage value 500 -> fee 50
    g.do("p1", { type: "offer", to: "p2", give: b([], 100), get: b([SAMPALOC]) });
    g.do("p2", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(g.prop(place("Sampaloc"))).toMatchObject({ owner: "p1", mortgaged: true });
    expect(g.p("p1").cash).toBe(START - 100 - 50);
  });

  it("refuses the trade when the receiver cannot cover the fee", () => {
    const g = setup();
    g.prop(place("Sampaloc")).mortgaged = true;
    g.do("p1", { type: "offer", to: "p2", give: b([], 100), get: b([SAMPALOC]) });
    g.p("p1").cash = 120;
    const ev = g.do("p2", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(types(ev)).toContain("offerClosed");
    expect(g.prop(place("Sampaloc")).owner).toBe("p2");
    expect(g.p("p1").cash).toBe(120);
  });
});

describe("rent money can't be traded away (add-clear-rent-and-ping)", () => {
  /** p1 owes p2 1,200 rent on their own turn and holds `cash`. */
  function owing(cash: number) {
    const g = setup();
    g.p("p1").cash = cash;
    g.p("p1").debt = { creditor: "p2", amount: 1200, for: "rent", square: place("Sampaloc") };
    return g;
  }
  const failed = { type: "offerClosed", from: "p1", to: "p3", outcome: "failed" };

  it("goes through when the rent is still covered, and the rent is still theirs to pay", () => {
    const g = owing(1500);
    g.do("p1", { type: "offer", to: "p3", give: b([], 200), get: b([BINONDO]) });
    expect(types(g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true }))).toContain("traded");
    expect(g.p("p1")).toMatchObject({ cash: 1300, debt: { amount: 1200 } });
  });

  it("closes as failed when it would leave them short, whoever offered, and tells the other player nothing more", () => {
    const g = owing(1500);
    g.do("p1", { type: "offer", to: "p3", give: b([], 301), get: b([BINONDO]) });
    expect(g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true })).toEqual([failed]);
    expect([g.p("p1").cash, g.prop(place("Binondo")).owner]).toEqual([1500, "p3"]);
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([], 301) });
    expect(g.do("p1", { type: "acceptOffer", offer: last(g), confirmed: true })).toEqual([{ ...failed, from: "p3", to: "p1" }]);
    expect(g.p("p1").cash).toBe(1500);
  });

  it("counts the fee on a mortgaged property they would receive", () => {
    const g = owing(1200);
    g.prop(place("Binondo")).mortgaged = true;
    g.do("p1", { type: "offer", to: "p3", give: b([TONDO]), get: b([BINONDO]) });
    expect(g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true })).toEqual([failed]);
  });

  it("a player who is still short trades by the normal rules", () => {
    const g = owing(500);
    g.do("p1", { type: "offer", to: "p3", give: b([], 100), get: b([BINONDO]) });
    expect(types(g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true }))).toContain("traded");
    expect(g.p("p1")).toMatchObject({ cash: 400, debt: { amount: 1200 } });
  });
});

describe("answers name their offer", () => {
  /** p2 and p3 both have an offer open with p1. */
  function two() {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([], 100) });
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([], 200) });
    const [second, third] = g.state.offers.map((o) => o.id) as [number, number];
    return { g, second, third };
  }
  const from = (g: Game) => g.state.offers.map((o) => `${o.from}>${o.to}`);

  it("accepting, declining, countering or withdrawing one leaves the other open", () => {
    let t = two();
    t.g.do("p1", { type: "acceptOffer", offer: t.third, confirmed: true });
    expect([from(t.g), t.g.prop(place("Binondo")).owner, t.g.prop(place("Sampaloc")).owner]).toEqual([["p2>p1"], "p1", "p2"]);
    expect(t.g.state.closedOffers).toEqual([]);
    t = two();
    t.g.do("p1", { type: "declineOffer", offer: t.second });
    expect(from(t.g)).toEqual(["p3>p1"]);
    t = two();
    t.g.do("p1", { type: "counterOffer", offer: t.second, give: b([TONDO]), get: b([SAMPALOC]) });
    expect(from(t.g)).toEqual(["p3>p1", "p1>p2"]);
    expect(t.g.state.closedOffers).toEqual([]);
    t = two();
    t.g.do("p2", { type: "withdrawOffer", offer: t.second });
    expect(from(t.g)).toEqual(["p3>p1"]);
    t.g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([], 50) });
    expect(t.g.state.closedOffers).toEqual([]); // a new offer replaces the note about the old one
  });

  it("refuses the wrong player, and a number that is closed or never existed", () => {
    const { g, second, third } = two();
    g.refuse("p3", { type: "acceptOffer", offer: second, confirmed: true }, "not_party");
    g.refuse("p3", { type: "withdrawOffer", offer: second }, "not_party");
    g.do("p2", { type: "withdrawOffer", offer: second });
    for (const offer of [second, 999, 0, -1, 1.5, undefined as unknown as number]) {
      g.refuse("p1", { type: "acceptOffer", offer, confirmed: true }, "no_offer");
      g.refuse("p1", { type: "declineOffer", offer }, "no_offer");
      g.refuse("p1", { type: "counterOffer", offer, give: b([TONDO]), get: b([BINONDO]) }, "no_offer");
      g.refuse("p3", { type: "withdrawOffer", offer }, "no_offer");
    }
    expect(g.state.offers.map((o) => o.id)).toEqual([third]);
  });

  it("a refused counter leaves the original open", () => {
    const { g, second } = two();
    g.refuse("p1", { type: "counterOffer", offer: second, give: b([BINONDO]), get: b([SAMPALOC]) }, "offer_invalid");
    expect(g.state.offers).toHaveLength(2);
  });
});

describe("offers that can no longer happen close", () => {
  const closed = (g: Game) => g.state.closedOffers.map(({ from, why, square, holder }) => ({ from, why, square, holder }));

  it("when the place is traded away, for everyone else who asked for it", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([], 500), get: b([TONDO]) });
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([TONDO]) });
    const ev = g.do("p1", { type: "acceptOffer", offer: g.state.offers[0]!.id, confirmed: true });
    expect(ev).toContainEqual({ type: "offerClosed", from: "p3", to: "p1", outcome: "closed" });
    expect(g.state.offers).toEqual([]);
    expect(closed(g)).toEqual([{ from: "p3", why: "gone", square: place("Tondo"), holder: "p1" }]);
  });

  it("when a release card in it was used", () => {
    const g = setup();
    g.p("p1").releaseCards = ["t6"];
    g.p("p1").detention = 0;
    g.do("p1", { type: "offer", to: "p2", give: b([], 0, ["t6"]), get: b([SAMPALOC]) });
    g.do("p1", { type: "useReleaseCard" });
    expect(closed(g)).toEqual([{ from: "p1", why: "gone", square: null, holder: "p1" }]);
  });

  it("when a place in it is mortgaged or has its mortgage lifted", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    g.do("p1", { type: "mortgage", square: place("Tondo"), confirmed: true });
    expect(closed(g)).toEqual([{ from: "p2", why: "mortgaged", square: place("Tondo"), holder: "p1" }]);
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    g.do("p1", { type: "liftMortgage", square: place("Tondo") });
    expect(closed(g)).toEqual([{ from: "p2", why: "lifted", square: place("Tondo"), holder: "p1" }]);
  });

  it("when its colour gets a building", () => {
    const g = setup();
    g.give("p1", place("Tondo"), place("Paco"), place("Pandacan"));
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([TONDO]) });
    g.do("p1", { type: "build", square: place("Paco"), confirmed: true });
    expect(closed(g)).toEqual([{ from: "p2", why: "built", square: place("Tondo"), holder: "p1" }]);
  });

  it("never because of cash, and an unrelated offer stays", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([SAMPALOC]), get: b([], 3000) });
    g.do("p3", { type: "offer", to: "p1", give: b([BINONDO]), get: b([TONDO]) });
    g.p("p1").cash = 1000;
    g.do("p1", { type: "acceptOffer", offer: g.state.offers[1]!.id, confirmed: true });
    expect(g.state.offers).toMatchObject([{ from: "p2", get: { cash: 3000 } }]);
  });
});

describe("who sees what", () => {
  it("contents and reasons reach only the two players; everyone else sees who is trading", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([], 1234), get: b([TONDO]) });
    g.do("p3", { type: "offer", to: "p1", give: b([], 2345), get: b([TONDO]) });
    expect(publicView(g.state).openOffers).toEqual([{ from: "p2", to: "p1" }, { from: "p3", to: "p1" }]);
    expect(JSON.stringify(publicView(g.state))).not.toMatch(/1234|2345/);
    expect(JSON.stringify(privateView(g.state, "p2"))).not.toContain("2345");
    expect(JSON.stringify(privateView(g.state, "p3"))).not.toContain("1234");
    const ev = g.do("p1", { type: "acceptOffer", offer: g.state.offers[0]!.id, confirmed: true });
    expect(JSON.stringify([ev, publicView(g.state), privateView(g.state, "p2")])).not.toMatch(/gone|2345/);
    expect(privateView(g.state, "p3")!.closedOffers).toMatchObject([{ why: "gone", square: place("Tondo") }]);
  });
});

describe("saved games with one open offer", () => {
  it("keeps the offer as a list of one, with its mortgaged places", () => {
    const g = setup();
    g.prop(place("Sampaloc")).mortgaged = true;
    g.do("p1", { type: "offer", to: "p2", give: b([TONDO]), get: b([SAMPALOC]) });
    const old = JSON.parse(JSON.stringify(g.state));
    const { mortgaged: _m, ...offer } = old.offers[0];
    delete old.offers;
    delete old.closedOffers;
    delete old.agreed;
    delete offer.turnsLeft;
    const s = upgradeState({ ...old, offer });
    expect(s.agreed).toEqual([]);
    expect(s.offers).toEqual(g.state.offers);
    expect(s.offers[0]!.mortgaged).toEqual([SAMPALOC]);
    expect(s.closedOffers).toEqual([]);
    expect("offer" in s).toBe(false);
    expect(upgradeState({ ...JSON.parse(JSON.stringify(old)), offer: null }).offers).toEqual([]);
  });
});

describe("trades two waiting players agree on", () => {
  /** p1 is on turn; p2 gives 500 for p3's Binondo. */
  const agreed = (n = 3) => {
    const g = n === 3 ? setup() : started(n);
    if (n !== 3) {
      g.give("p2", SAMPALOC);
      g.give("p3", BINONDO);
    }
    g.do("p2", { type: "offer", to: "p3", give: b([], 500), get: b([BINONDO]) });
    g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true });
    return g;
  };

  it("needs the other player's confirmation", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p3", give: b([], 500), get: b([BINONDO]) });
    g.refuse("p3", { type: "acceptOffer", offer: last(g) }, "needs_confirmation");
    g.refuse("p2", { type: "acceptOffer", offer: last(g), confirmed: true }, "not_party");
  });

  it("changes nothing until the turn ends, then happens before the next turn starts", () => {
    const g = agreed();
    expect(g.prop(BINONDO).owner).toBe("p3");
    expect([g.p("p2").cash, g.p("p3").cash]).toEqual([START, START]);
    const ev = types(endTurn(g));
    expect(ev.indexOf("traded")).toBeGreaterThanOrEqual(0);
    expect(ev.indexOf("traded")).toBeLessThan(ev.indexOf("turnStarted"));
    expect(g.prop(BINONDO).owner).toBe("p2");
    expect([g.p("p2").cash, g.p("p3").cash]).toEqual([START - 500, START + 500]);
    expect(g.state.agreed).toEqual([]);
  });

  it("the old owner gets the rent when someone lands there first, and doubles don't end the wait", () => {
    const g = agreed();
    const ev = g.rollTo(BINONDO, 3, 3);
    expect(ev.find((e) => e.type === "rentPaid")).toMatchObject({ from: "p1", to: "p3" });
    expect(g.state.agreed).toHaveLength(1);
    endTurn(g);
    expect(g.prop(BINONDO).owner).toBe("p2");
  });

  it("can't be taken back or answered again", () => {
    const g = agreed();
    const offer = g.state.agreed![0]!.id;
    g.refuse("p2", { type: "withdrawOffer", offer }, "no_offer");
    g.refuse("p3", { type: "declineOffer", offer }, "no_offer");
    g.refuse("p3", { type: "acceptOffer", offer, confirmed: true }, "no_offer");
  });

  it("happens when the turn timer ends the turn, and when the player on turn goes out", () => {
    const g = agreed();
    g.tick((g.state.settings.turnSeconds + 10) * 1000);
    expect(g.prop(BINONDO).owner).toBe("p2");
    const h = agreed();
    const ev = types(h.do("p1", { type: "leave", confirmed: true }));
    expect(ev.indexOf("traded")).toBeLessThan(ev.indexOf("turnStarted"));
    expect(h.prop(BINONDO).owner).toBe("p2");
  });

  it("a trade with the player on turn still happens at once", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p1", give: b([], 500), get: b([TONDO]) });
    expect(types(g.do("p1", { type: "acceptOffer", offer: last(g), confirmed: true }))).toContain("traded");
    expect(g.prop(TONDO).owner).toBe("p2");
  });

  it("an offer sent while waiting happens at once when one of the two is on turn by then", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p3", give: b([], 500), get: b([BINONDO]) });
    endTurn(g);
    expect(types(g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true }))).toContain("traded");
  });

  it("a trader who can no longer pay: nothing changes hands, and the other one doesn't learn why", () => {
    const g = agreed();
    g.p("p2").cash = 499;
    expect(types(endTurn(g))).not.toContain("traded");
    expect(g.prop(BINONDO).owner).toBe("p3");
    expect(privateView(g.state, "p3")!.closedOffers).toMatchObject([{ why: "failed", square: null }]);
    expect(g.state.clocks.holdMs).toBe(0);
  });

  it("a trader who leaves cancels it", () => {
    const g = agreed();
    g.do("p3", { type: "leave", confirmed: true });
    expect(g.state.agreed).toEqual([]);
    expect(privateView(g.state, "p2")!.closedOffers).toMatchObject([{ why: "left" }]);
  });

  it("happens before the winner is worked out when the final turn ends", () => {
    const g = agreed();
    g.state.finalTurn = true;
    const ev = types(endTurn(g));
    expect(ev.indexOf("traded")).toBeLessThan(ev.indexOf("ended"));
    expect(ev).toContain("traded");
    expect(g.prop(BINONDO).owner).toBe("p2");
  });

  it("a place promised once can't be promised again", () => {
    const g = started(4);
    g.give("p3", BINONDO);
    g.give("p2", SAMPALOC);
    g.do("p4", { type: "offer", to: "p3", give: b([], 900), get: b([BINONDO]) });
    g.do("p2", { type: "offer", to: "p3", give: b([], 500), get: b([BINONDO]) });
    g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(g.state.offers).toEqual([]);
    expect(privateView(g.state, "p4")!.closedOffers).toMatchObject([{ why: "promised", square: BINONDO, holder: "p3" }]);
    g.refuse("p4", { type: "offer", to: "p3", give: b([], 900), get: b([BINONDO]) }, "promised");
    g.refuse("p3", { type: "offer", to: "p4", give: b([BINONDO]), get: b([], 900) }, "promised");
  });

  it("promised cash can't be promised again or bid", () => {
    const g = agreed(4);
    g.p("p2").cash = 2000;
    g.refuse("p2", { type: "offer", to: "p4", give: b([], 1501), get: b() }, "offer_invalid");
    g.do("p2", { type: "offer", to: "p4", give: b([], 1500), get: b() });
    g.state.settings.auctions = true;
    g.rollTo(place("Quiapo"));
    g.do("p1", { type: "decline" });
    g.refuse("p2", { type: "bid", square: place("Quiapo"), amount: 1600 }, "not_enough_cash");
    g.do("p2", { type: "bid", square: place("Quiapo"), amount: 1500 });
    g.tick(120_000);
    expect(g.prop(BINONDO).owner).toBe("p2");
    expect(g.p("p2").cash).toBe(0);
  });

  it("a promised bank fee for a mortgaged place counts too, and is paid when it happens", () => {
    const g = setup();
    g.prop(BINONDO).mortgaged = true;
    g.do("p2", { type: "offer", to: "p3", give: b([], 500), get: b([BINONDO]) });
    g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true });
    expect(promisedCash(g.state, "p2")).toBe(570);
    expect(promisedCash(g.state, "p3")).toBe(0);
    expect(endTurn(g)).toContainEqual({ type: "paidBank", player: "p2", amount: 70, reason: "tradeFee" });
    expect(g.prop(BINONDO)).toMatchObject({ owner: "p2", mortgaged: true });
  });

  it("a player who owes the bank may mortgage what they promised, and the trade is off", () => {
    const g = agreed();
    Object.assign(g.p("p3"), { cash: 0, debt: { creditor: "bank", amount: 100, for: "inheritFee" } });
    g.do("p3", { type: "mortgage", square: BINONDO, confirmed: true });
    expect(g.state.agreed).toEqual([]);
    expect(privateView(g.state, "p2")!.closedOffers).toMatchObject([{ why: "mortgaged", square: BINONDO }]);
  });

  it("the next turn's clock waits for the trades to be shown, for three scenes at most", () => {
    const g = agreed();
    endTurn(g);
    const full = g.state.settings.turnSeconds * 1000;
    expect(publicView(g.state).clocks).toMatchObject({ holdMs: TRADE_SCENE_MS, turnRemainingMs: full });
    g.tick(3000);
    expect(g.state.clocks).toMatchObject({ holdMs: 2000, turnRemainingMs: full });
    g.tick(3000);
    expect(g.state.clocks).toMatchObject({ holdMs: 0, turnRemainingMs: full - 1000 });
    const h = started(7);
    for (const [x, y] of [["p2", "p3"], ["p4", "p5"], ["p6", "p7"], ["p2", "p4"], ["p3", "p5"]] as const) {
      h.do(x, { type: "offer", to: y, give: b([], 100), get: b() });
      h.do(y, { type: "acceptOffer", offer: last(h), confirmed: true });
    }
    expect(types(endTurn(h)).filter((e) => e === "traded")).toHaveLength(5);
    expect(h.state.clocks.holdMs).toBe(3 * TRADE_SCENE_MS);
  });

  it("a trade that makes a colour whole adds the time of its sign to the wait", () => {
    const g = started(3);
    g.give("p2", SAMPALOC);
    g.give("p2", place("Quiapo"));
    g.give("p3", place("Santa Mesa"));
    g.do("p2", { type: "offer", to: "p3", give: b([], 500), get: b([place("Santa Mesa")]) });
    g.do("p3", { type: "acceptOffer", offer: last(g), confirmed: true });
    endTurn(g);
    expect(g.state.clocks.holdMs).toBe(TRADE_SCENE_MS + COLOUR_SIGN_MS);
  });

  it("other devices learn only who agreed", () => {
    const g = agreed();
    expect(publicView(g.state).agreed).toEqual([{ from: "p2", to: "p3" }]);
    expect(JSON.stringify(publicView(g.state))).not.toContain("500");
    expect(privateView(g.state, "p1")!.agreed).toEqual([]);
    expect(privateView(g.state, "p3")!.agreed).toHaveLength(1);
  });

  it("survives a restart and is cleared by a new game", () => {
    const g = agreed();
    g.state = upgradeState(JSON.parse(JSON.stringify(g.state)));
    expect(g.state.agreed).toHaveLength(1);
    g.do("p1", { type: "newGame", confirmed: true });
    expect(g.state.agreed).toEqual([]);
  });
});
