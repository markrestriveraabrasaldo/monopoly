import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { netWorth } from "../src/engine";
import { started, types } from "./helpers";

const START = C.startingCash;

function inDebtToP2(cash = 1000) {
  const g = started(3);
  g.give("p2", 7, 8, 10);
  g.prop(7).level = 5;
  g.prop(8).level = 5;
  g.prop(10).level = 5;
  g.p("p1").cash = cash;
  g.roll(3, 4); // owes 4340
  return g;
}

describe("debt settlement", () => {
  it("pays automatically once the player raises the money", () => {
    const g = inDebtToP2(1200);
    g.give("p1", 31, 34); // mortgage values 1600 each
    g.do("p1", { type: "mortgage", square: 31, confirmed: true });
    expect(g.state.turn!.debt).not.toBeNull();
    const ev = g.do("p1", { type: "mortgage", square: 34, confirmed: true });
    expect(ev).toContainEqual({ type: "debtPaid", player: "p1", creditor: "p2", amount: 4340 });
    expect(g.p("p1").cash).toBe(1200 + 3200 - 4340);
    expect(g.p("p2").cash).toBe(START + 4340);
    g.do("p1", { type: "endTurn" });
  });

  it("refuses rolling and ending the turn while in debt", () => {
    const g = inDebtToP2();
    g.refuse("p1", { type: "endTurn" }, "in_debt");
    g.refuse("p1", { type: "roll" }, "in_debt");
  });

  it("liquidates in a fixed order when the timer runs out, then declares bankruptcy if still short", () => {
    const g = inDebtToP2();
    g.give("p1", 12, 13, 15);
    g.prop(15).level = 1; // sells for 500
    g.tick(90_000);
    // sold 1 building (+500) and mortgaged 12, 13, 15 (+700 +700 +800): 1000 + 2700 = 3700 < 4340
    expect(g.p("p1").inGame).toBe(false);
    expect(g.prop(12).owner).toBe("p2");
    expect(g.turnPlayer).toBe("p2");

    const h = inDebtToP2(3000);
    h.give("p1", 12, 13);
    h.tick(90_000);
    // 3000 + 700 + 700 = 4400 covers 4340
    expect(h.p("p1").inGame).toBe(true);
    expect(h.p("p1").cash).toBe(60);
    expect(h.prop(12).mortgaged).toBe(true);
    expect(h.prop(13).mortgaged).toBe(true);
  });
});

describe("bankruptcy", () => {
  it("passes everything to a player creditor, selling buildings and keeping mortgages", () => {
    const g = inDebtToP2();
    g.give("p1", 1, 3, 4, 6);
    g.prop(1).level = 1;
    g.prop(3).level = 1;
    g.prop(4).level = 1;
    g.prop(6).mortgaged = true;
    g.p("p1").releaseCards = ["s8"];
    g.refuse("p1", { type: "declareBankruptcy" }, "needs_confirmation");
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(ev).toContainEqual({ type: "out", player: "p1", reason: "bankrupt", creditor: "p2" });
    expect(g.prop(1)).toMatchObject({ owner: "p2", level: 0 });
    expect(g.prop(6)).toMatchObject({ owner: "p2", mortgaged: true });
    expect(g.p("p2").cash).toBe(START + 1000 + 750);
    expect(g.p("p2").releaseCards).toEqual(["s8"]);
    expect(g.p("p1").cash).toBe(0);
    expect(g.turnPlayer).toBe("p2");
  });

  it("returns properties to the bank when the creditor is the bank", () => {
    const g = started(3);
    g.give("p1", 1, 3, 4);
    g.prop(1).level = 2;
    g.prop(3).mortgaged = true;
    g.p("p1").cash = 100;
    g.roll(2, 3); // tax 2000
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    for (const i of [1, 3, 4]) expect(g.prop(i)).toEqual({ owner: null, level: 0, mortgaged: false });
  });

  it("refuses declaring bankruptcy when not in debt or on behalf of someone else", () => {
    const g = started(3);
    g.refuse("p1", { type: "declareBankruptcy", confirmed: true }, "not_in_debt");
    const h = inDebtToP2();
    h.refuse("p2", { type: "declareBankruptcy", confirmed: true }, "not_your_turn");
    expect(h.p("p1").inGame).toBe(true);
  });
});

describe("last player standing", () => {
  it("ends the game when one player remains and refuses later actions", () => {
    const g = started(2);
    g.give("p2", 7, 8, 10);
    g.prop(7).level = 5;
    g.p("p1").cash = 10;
    g.roll(3, 4);
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(ev.at(-1)).toEqual({ type: "ended", winners: ["p2"], reason: "lastStanding" });
    expect(g.state.phase).toBe("ended");
    g.refuse("p2", { type: "roll" }, "game_over");
    g.refuse("p2", { type: "endTurn" }, "game_over");
  });
});

describe("time limit", () => {
  it("marks the final turn and ends when that turn finishes, richest by net worth wins", () => {
    const g = started(3, { turnSeconds: 0, timeLimitMinutes: 30 });
    g.give("p2", 31); // +3200 net worth
    g.tick(30 * 60_000);
    expect(g.state.finalTurn).toBe(true);
    expect(g.state.phase).toBe("playing");
    g.roll(2, 3);
    const ev = g.do("p1", { type: "endTurn" });
    expect(ev.at(-1)).toEqual({ type: "ended", winners: ["p2"], reason: "timeLimit" });
  });

  it("shows no clock with no limit", () => {
    const g = started(3, { timeLimitMinutes: 0, turnSeconds: 0 });
    g.tick(5 * 60 * 60_000);
    expect(g.state.clocks.gameRemainingMs).toBeNull();
    expect(g.state.finalTurn).toBe(false);
  });

  it("does not let a client change the clock", () => {
    const g = started(3);
    g.refuse("p1", { type: "tick" }, "not_allowed");
    g.refuse("p1", { type: "setSettings", timeLimitMinutes: 120 }, "wrong_phase");
  });

  it("computes net worth from cash, property value and building cost", () => {
    const g = started(3);
    g.give("p1", 7, 8, 10);
    g.prop(7).level = 2; // 2 x 500
    g.prop(8).mortgaged = true; // half of 1000
    expect(netWorth(g.state, "p1")).toBe(START + 1000 + 500 + 1200 + 1000);
  });

  it("declares joint winners on a tie", () => {
    const g = started(3, { turnSeconds: 0, timeLimitMinutes: 30 });
    g.p("p3").cash = 1;
    g.tick(30 * 60_000);
    g.roll(2, 3);
    g.p("p1").cash = START;
    const ev = g.do("p1", { type: "endTurn" });
    expect(ev.at(-1)).toEqual({ type: "ended", winners: ["p1", "p2"], reason: "timeLimit" });
    expect(types(ev)).toContain("ended");
  });
});
