import { describe, expect, it } from "vitest";
import { apply, clocksRunning, upgradeState } from "../src/engine";
import type { Action, GameState } from "../src/types";
import { privateView, publicView } from "../src/views";
import { diceSeq, Game, lobby, place, started, types } from "./helpers";

const SAMPALOC = place("Sampaloc");

/** Ana (p1) stands on Sampaloc and can buy it. */
function deciding(n = 4, a = 3, b = 4, settings = {}): Game {
  const g = started(n, { auctions: true, ...settings });
  g.setPos("p1", SAMPALOC - a - b);
  g.roll(a, b);
  expect(g.state.turn!.pendingBuy).toBe(SAMPALOC);
  return g;
}
/** Ana didn't buy Sampaloc, so it is being auctioned. */
function auction(n = 4, a = 3, b = 4, settings = {}): Game {
  const g = deciding(n, a, b, settings);
  g.do("p1", { type: "decline" });
  return g;
}
const bid = (amount: number, square = SAMPALOC): Action => ({ type: "bid", square, amount });
const pass = (square = SAMPALOC): Action => ({ type: "passAuction", square });
/** Lets time go by the way the server does: in steps of at most 10 seconds. */
function wait(g: Game, ms: number): string[] {
  const seen: string[] = [];
  for (let left = ms; left > 0; left -= 10_000) {
    g.now += Math.min(left, 10_000);
    seen.push(...types(g.do(null, { type: "tick" }, diceSeq(1, 2))));
  }
  return seen;
}
const owner = (g: Game, i = SAMPALOC) => g.state.properties[i]!.owner;

describe("when an auction starts", () => {
  it("starts when the player says no, also when they couldn't afford it, and says nothing about why", () => {
    const g = deciding();
    g.p("p1").cash = 10;
    const events = g.do("p1", { type: "decline" });
    expect(events).toEqual([
      { type: "declined", player: "p1", square: SAMPALOC },
      { type: "auctionStarted", square: SAMPALOC, why: "declined", from: "p1", number: 1, of: 1 },
    ]);
    expect(g.state.auction).toMatchObject({ square: SAMPALOC, high: null, endsInMs: 15_000 });
  });

  it("starts when the turn timer runs out, and the turn ends after it", () => {
    const g = deciding();
    const before = wait(g, 90_000);
    expect(before).toContain("auctionStarted");
    expect(before).not.toContain("turnStarted");
    expect(g.state.turn!.player).toBe("p1");
    g.do("p2", bid(100));
    expect(wait(g, 15_000)).toEqual(["auctionWon", "turnStarted"]);
    expect(g.state.turn!.player).toBe("p2");
    expect(g.p("p1").autoPlayedTurns).toBe(1);
  });

  it("after doubles the player rolls again when it is over", () => {
    const g = auction(4, 3, 3);
    g.refuse("p1", { type: "roll" }, "auction_running");
    wait(g, 15_000);
    expect(g.state.turn).toMatchObject({ player: "p1", rollOwed: true });
    g.roll(1, 2);
  });

  it("does not start when the host turned auctions off", () => {
    const g = deciding(4, 3, 4, { auctions: false });
    expect(types(g.do("p1", { type: "decline" }))).toEqual(["declined"]);
    expect(g.state.auction).toBeNull();
    g.do("p1", { type: "endTurn" });
  });

  it("the turn timer waits for it", () => {
    const g = auction();
    const left = g.state.clocks.turnRemainingMs;
    wait(g, 10_000);
    expect(g.state.clocks.turnRemainingMs).toBe(left);
    expect(clocksRunning(g.state)).toBe(true);
  });

  it("a game from before auctions carries on without them", () => {
    const g = deciding();
    const old = JSON.parse(JSON.stringify(g.state)) as GameState;
    delete (old.settings as { auctions?: boolean }).auctions;
    delete old.auction;
    const h = new Game(upgradeState(old));
    h.now = g.now;
    expect(types(h.do("p1", { type: "decline" }))).toEqual(["declined"]);
    expect(publicView(h.state).auction).toBeNull();
  });
});

describe("bidding", () => {
  it("takes bids from everyone, also from the player who said no, each at least 100 higher", () => {
    const g = auction();
    g.refuse("p2", bid(99), "bid_too_low");
    g.do("p2", bid(400));
    g.refuse("p3", bid(450), "bid_too_low");
    g.do("p3", bid(500));
    expect(g.state.auction!.high).toEqual({ seat: "p3", amount: 500 });
    g.do("p1", bid(1500));
    expect(g.state.auction!.high).toEqual({ seat: "p1", amount: 1500 });
  });

  it("the second of two equal bids is refused as already taken", () => {
    const g = auction();
    g.do("p2", bid(500));
    g.refuse("p3", bid(500), "bid_taken");
  });

  it("refuses bids above the player's cash, and malformed ones", () => {
    const g = auction();
    g.p("p2").cash = 700;
    g.refuse("p2", bid(800), "not_enough_cash");
    for (const x of [-100, 0, 150.5, NaN, "500" as unknown as number]) g.refuse("p2", bid(x), "bid_invalid");
    g.do("p2", bid(700));
  });

  it("refuses the highest bidder, players who passed, who owe money or are out, and devices without a seat", () => {
    const g = auction();
    g.do("p2", bid(100));
    g.refuse("p2", bid(200), "highest_bidder");
    g.refuse("p2", pass(), "highest_bidder");
    g.do("p3", pass());
    g.refuse("p3", bid(200), "already_passed");
    g.refuse("p3", pass(), "already_passed");
    g.p("p4").debt = { creditor: "bank", amount: 50, for: "inheritFee" };
    g.refuse("p4", bid(200), "in_debt");
    g.refuse(null, bid(200), "unknown_player");
    g.p("p4").inGame = false;
    g.refuse("p4", bid(200), "not_allowed");
  });

  it("a bid for a place that is no longer on is refused", () => {
    const g = auction();
    g.refuse("p2", bid(100, place("Quiapo")), "auction_over");
    wait(g, 15_000);
    g.refuse("p2", bid(100), "auction_over");
  });

  it("a bid only ever counts for the seat that sent it", () => {
    const g = auction();
    g.do("p2", { ...bid(100), seat: "p3" } as Action);
    expect(g.state.auction!.high!.seat).toBe("p2");
  });
});

describe("the auction's clock", () => {
  it("a late bid leaves 8 seconds, and an early one takes nothing away", () => {
    const g = auction();
    g.do("p2", bid(100));
    expect(g.state.auction!.endsInMs).toBe(15_000);
    g.now += 13_000;
    g.do("p3", bid(200));
    expect(g.state.auction!.endsInMs).toBe(8_000);
  });

  it("ends after 90 seconds however often players raise", () => {
    const g = auction();
    let amount = 0;
    let seconds = 0;
    while (g.state.auction) {
      const high = g.state.auction.high?.seat;
      g.do(high === "p2" ? "p3" : "p2", bid((amount += 100)));
      g.now += 5_000;
      seconds += 5;
      g.do(null, { type: "tick" });
    }
    expect(seconds).toBe(90);
    expect(owner(g)).not.toBeNull();
  });

  it("stops while the game is paused, and bids are refused", () => {
    const g = auction();
    g.now += 5_000;
    g.do("p1", { type: "pause" });
    g.now += 60_000;
    g.refuse("p2", bid(100), "paused");
    g.do(null, { type: "tick" });
    g.do("p1", { type: "resume" });
    expect(g.state.auction!.endsInMs).toBe(10_000);
  });

  it("does not count time the server was not running", () => {
    const g = auction();
    g.do("p2", bid(300));
    const h = new Game(upgradeState(JSON.parse(JSON.stringify(g.state)) as GameState));
    h.now = g.now + 20_000;
    h.do(null, { type: "tick" });
    expect(h.state.auction).toEqual(g.state.auction);
  });

  it("the game's time running out lets it finish first", () => {
    const g = auction(3, 3, 4, { timeLimitMinutes: 30 });
    g.state.clocks.gameRemainingMs = 5_000;
    g.do("p2", bid(100));
    wait(g, 10_000);
    expect(g.state).toMatchObject({ finalTurn: true, phase: "playing" });
    wait(g, 10_000);
    expect(owner(g)).toBe("p2");
    g.do("p1", { type: "endTurn" });
    expect(g.state.phase).toBe("ended");
  });
});

describe("how an auction ends", () => {
  it("the highest bidder pays the bank and owns the place, also when their phone is off", () => {
    const g = auction();
    const cash = g.p("p3").cash;
    g.do("p3", bid(500));
    g.do(null, { type: "disconnect", seat: "p3" });
    expect(wait(g, 15_000)).toEqual(["auctionWon"]);
    expect(g.p("p3").cash).toBe(cash - 500);
    expect(owner(g)).toBe("p3");
    expect(g.state.turn!.player).toBe("p1");
    g.do("p1", { type: "endTurn" });
  });

  it("ends at once when everyone else has passed, or when nobody wants it", () => {
    const g = auction();
    g.do("p3", bid(500));
    g.do("p1", pass());
    g.do("p2", pass());
    expect(types(g.do("p4", pass()))).toEqual(["auctionPassed", "auctionWon"]);
    const h = auction(2);
    h.do("p1", pass());
    expect(types(h.do("p2", pass()))).toEqual(["auctionPassed", "auctionUnsold"]);
    expect(owner(h)).toBeNull();
  });

  it("nobody bids: the place stays with the bank", () => {
    const g = auction();
    expect(wait(g, 15_000)).toEqual(["auctionUnsold"]);
    expect(owner(g)).toBeNull();
  });

  it("with two players and one owing money, the other wins with the first bid", () => {
    const g = deciding(2);
    Object.assign(g.p("p2"), { cash: 0, debt: { creditor: "bank", amount: 50, for: "inheritFee" } });
    g.do("p1", { type: "decline" });
    expect(types(g.do("p1", bid(100)))).toEqual(["bid", "auctionWon"]);
  });

  it("the highest bidder leaves: bidding starts again at 100 with 15 seconds, for everyone", () => {
    const g = auction();
    g.do("p3", pass());
    g.do("p2", bid(900));
    g.now += 10_000;
    expect(types(g.do("p2", { type: "leave", confirmed: true }))).toContain("auctionRestarted");
    expect(g.state.auction).toMatchObject({ high: null, passed: [], lost: "p2", endsInMs: 15_000 });
    g.do("p3", bid(100));
  });

  it("the player on turn leaves: the auction finishes, then the next player starts", () => {
    const g = auction();
    g.do("p3", bid(200));
    g.do("p1", { type: "leave", confirmed: true });
    expect(g.state.turn!.player).toBe("p1");
    expect(wait(g, 15_000)).toEqual(["auctionWon", "turnStarted"]);
    expect(g.state.turn!.player).toBe("p2");
  });

  it("everyone but one leaves: the game is over and no auction is left", () => {
    const g = auction(2);
    g.do("p2", { type: "leave", confirmed: true });
    expect(g.state).toMatchObject({ phase: "ended", auction: null });
  });
});

describe("nothing else happens during an auction", () => {
  it("refuses everything else, and open offers are still there after it", () => {
    const g = deciding();
    const tondo = place("Tondo");
    g.give("p2", tondo);
    g.do("p2", { type: "offer", to: "p1", give: { properties: [tondo], cash: 0, releaseCards: [] }, get: { properties: [], cash: 100, releaseCards: [] } });
    const offer = g.state.offers[0]!.id;
    g.do("p1", { type: "decline" });
    const none = { properties: [], cash: 0, releaseCards: [] };
    const refused: [string, Action][] = [
      ["p1", { type: "roll" }],
      ["p1", { type: "endTurn" }],
      ["p1", { type: "buy", confirmed: true }],
      ["p1", { type: "decline" }],
      ["p1", { type: "build", square: tondo, confirmed: true }],
      ["p2", { type: "sellBuilding", square: tondo }],
      ["p2", { type: "mortgage", square: tondo, confirmed: true }],
      ["p2", { type: "liftMortgage", square: tondo }],
      ["p1", { type: "offer", to: "p3", give: none, get: none }],
      ["p1", { type: "acceptOffer", offer, confirmed: true }],
      ["p1", { type: "declineOffer", offer }],
      ["p1", { type: "counterOffer", offer, give: none, get: none }],
      ["p2", { type: "withdrawOffer", offer }],
      ["p1", { type: "payDebt" }],
      ["p1", { type: "declareBankruptcy", confirmed: true }],
      ["p1", { type: "skipTurn" }],
    ];
    for (const [who, a] of refused) g.refuse(who, a, "auction_running");
    wait(g, 15_000);
    g.do("p1", { type: "acceptOffer", offer, confirmed: true });
    expect(owner(g, tondo)).toBe("p1");
  });
});

describe("auctions after a bankruptcy to the bank", () => {
  const places = [place("Tondo"), place("Quiapo"), place("Pasay")];
  function bankrupt(n = 4, settings = {}): Game {
    const g = started(n, { auctions: true, ...settings });
    g.give("p1", ...places);
    g.state.properties[places[1]!]!.mortgaged = true;
    g.p("p1").cash = 0;
    g.p("p1").debt = { creditor: "bank", amount: 9_999, for: "tax" };
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    return g;
  }

  it("auctions the places one after another in board order, then the next turn starts", () => {
    const g = bankrupt();
    const order = [...places].sort((a, b) => a - b);
    expect(g.state.auction).toMatchObject({ square: order[0], number: 1, of: 3, why: "bankrupt", from: "p1" });
    g.refuse("p1", bid(100, order[0]), "not_allowed");
    g.do("p2", bid(100, order[0]));
    wait(g, 15_000);
    expect(g.state.auction).toMatchObject({ square: order[1], number: 2, high: null, endsInMs: 15_000 });
    expect(g.state.properties[order[1]!]!.mortgaged).toBe(false);
    wait(g, 15_000);
    expect(wait(g, 15_000)).toEqual(["auctionUnsold", "turnStarted"]);
    expect(order.map((i) => owner(g, i))).toEqual(["p2", null, null]);
    expect(g.state.turn!.player).toBe("p2");
  });

  it("only the host can skip the rest, after confirming; the one that is on finishes", () => {
    const g = bankrupt();
    const host = g.state.host!;
    const other = ["p2", "p3", "p4"].find((x) => x !== host)!;
    g.refuse(other, { type: "skipAuctions", confirmed: true }, "not_host");
    g.refuse(host, { type: "skipAuctions" }, "needs_confirmation");
    g.do(host, { type: "skipAuctions", confirmed: true });
    g.refuse(host, { type: "skipAuctions", confirmed: true }, "nothing_to_skip");
    expect(wait(g, 15_000)).toEqual(["auctionUnsold", "turnStarted"]);
  });

  it("none when the game is over, when auctions are off, when the player had nothing, or when they left", () => {
    expect(bankrupt(2).state).toMatchObject({ phase: "ended", auction: null });
    expect(bankrupt(4, { auctions: false }).state).toMatchObject({ auction: null, turn: { player: "p2" } });
    const g = started(4, { auctions: true });
    g.give("p1", ...places);
    g.do("p1", { type: "leave", confirmed: true });
    expect(g.state).toMatchObject({ auction: null, turn: { player: "p2" } });
  });

  it("a bankruptcy away from one's own turn leaves the turn where it was", () => {
    const g = started(4, { auctions: true });
    g.give("p3", places[0]!);
    g.state.properties[places[0]!]!.mortgaged = true;
    g.p("p3").cash = 0;
    g.p("p3").debt = { creditor: "bank", amount: 500, for: "inheritFee" };
    g.do("p3", { type: "declareBankruptcy", confirmed: true });
    expect(g.state.auction!.square).toBe(places[0]);
    wait(g, 15_000);
    expect(g.state.turn).toMatchObject({ player: "p1", rollOwed: true });
  });
});

describe("what others may know", () => {
  it("an auction never shows anyone's cash, and a refused bid changes nothing", () => {
    const g = auction();
    g.p("p2").cash = 1234;
    g.p("p3").cash = 5678;
    const r = apply(g.state, bid(1300), { actor: "p2", now: g.now, random: () => 0 });
    expect(r).toEqual({ ok: false, reason: "not_enough_cash" });
    g.do("p3", bid(200));
    const seen = JSON.stringify([publicView(g.state), privateView(g.state, "p1"), privateView(g.state, "p4"), g.events]);
    expect(seen).not.toContain("1234");
    expect(seen).not.toContain("5678");
    expect(Object.keys(publicView(g.state).auction!).sort()).toEqual(["endsInMs", "from", "high", "lost", "number", "of", "passed", "queue", "square", "why"]);
  });

  it("the setting is in the lobby for everyone", () => {
    expect(publicView(lobby(2).state).settings.auctions).toBe(true);
  });
});
