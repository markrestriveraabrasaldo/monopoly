import type { GameEvent } from "@mte/engine";
import { describe, expect, it } from "vitest";
import { DUR, ORDINARY_TURN_BUDGET_MS, applySteps, bankruptMs, coinCount, duringMoment, fromPublic, planTimeline, prioritize, totalMs, type Step } from "../src/anim/plan";
import { dice, started } from "./fixtures";

const kinds = (steps: Step[]) => steps.map((s) => s.kind);

describe("planner: dice, movement, landing and turns (add-jeepney-look-and-feel 5.1)", () => {
  it("plans dice, then one hop per square in order, then the landing", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    f.do("s1", { type: "roll" }, dice(3, 4));
    const { steps, resync } = planTimeline(f.events, before);
    expect(resync).toBe(false);
    expect(steps[0]).toMatchObject({ kind: "dice", player: "s1", dice: [3, 4] });
    const hops = steps.filter((s) => s.kind === "hop");
    expect(hops).toHaveLength(7);
    expect(hops.map((h) => (h.kind === "hop" ? h.to : -1))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(steps.at(-1)).toMatchObject({ kind: "land", square: 7 });
    expect(applySteps(before, steps).pub.players.find((p) => p.id === "s1")!.position).toBe(7);
  });

  it("hops backwards for a go-back card", () => {
    const f = started(2);
    f.player("s1").position = 2;
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [{ type: "moved", player: "s1", to: 35, steps: -3 }];
    const { steps } = planTimeline(events, before);
    expect(steps.filter((s) => s.kind === "hop").map((h) => (h.kind === "hop" ? [h.from, h.to] : []))).toEqual([
      [2, 1],
      [1, 0],
      [0, 35],
    ]);
  });

  it("whisks a detained player straight to Presinto with no payout step", () => {
    const f = started(3);
    f.player("s1").position = 20;
    const before = fromPublic(f.pub());
    f.do("s1", { type: "roll" }, dice(3, 4));
    const { steps } = planTimeline(f.events, before);
    expect(kinds(steps)).toContain("caught");
    const jumps = steps.filter((s) => s.kind === "jump");
    expect(jumps).toEqual([expect.objectContaining({ to: 9, from: 27 })]);
    expect(steps.some((s) => s.kind === "coins")).toBe(false);
    expect(steps.some((s) => s.kind === "land" && s.square === 27)).toBe(false);
  });

  it("shows the Kilometer Zero payout after the token passes start", () => {
    const f = started(3);
    f.player("s1").position = 33;
    const before = fromPublic(f.pub());
    f.do("s1", { type: "roll" }, dice(2, 3));
    const { steps } = planTimeline(f.events, before);
    const lastHop = steps.map((s) => s.kind).lastIndexOf("hop");
    const payout = steps.findIndex((s) => s.kind === "coins");
    expect(payout).toBeGreaterThan(lastHop);
    expect(steps[payout]).toMatchObject({ from: "bank", to: "s1", amount: 2000 });
  });

  it("takes the forward path for an old movement event without a step count", () => {
    const f = started(2);
    const before = fromPublic(f.pub());
    const old = { type: "moved", player: "s1", to: 4 } as unknown as GameEvent;
    const { steps, resync } = planTimeline([old], before);
    expect(resync).toBe(false);
    expect(steps.filter((s) => s.kind === "hop")).toHaveLength(4);
  });

  it("plans nothing for a player who has left the game, and carries on", () => {
    const f = started(3);
    f.player("s2").inGame = false;
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [
      { type: "moved", player: "s2", to: 5, steps: 5 },
      { type: "turnStarted", player: "s3" },
    ];
    const { steps, resync } = planTimeline(events, before);
    expect(resync).toBe(false);
    expect(kinds(steps)).toEqual(["turn"]);
  });

  it("changes the turn banner when the turn passes", () => {
    const f = started(3).do("s1", { type: "roll" }, dice(3, 4)).do("s1", { type: "decline" });
    const before = fromPublic(f.pub());
    f.do("s1", { type: "endTurn" });
    const { steps } = planTimeline(f.events, before);
    expect(steps).toContainEqual(expect.objectContaining({ kind: "turn", player: "s2" }));
    expect(applySteps(before, steps).pub.turn!.player).toBe("s2");
  });

  it("uses a single jump instead of hops in simple motion", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    f.do("s1", { type: "roll" }, dice(3, 4));
    const { steps } = planTimeline(f.events, before, "simple");
    expect(steps.filter((s) => s.kind === "hop")).toHaveLength(0);
    expect(steps.filter((s) => s.kind === "jump")).toHaveLength(1);
  });
});

describe("planner: money, property and card moments (5.2)", () => {
  it("shows rent as coins with the public amount and no balance", () => {
    const f = started(3).do("s1", { type: "roll" }, dice(3, 4)).do("s1", { type: "buy", confirmed: true }).do("s1", { type: "endTurn" });
    const before = fromPublic(f.pub());
    f.do("s2", { type: "roll" }, dice(3, 4));
    const { steps } = planTimeline(f.events, before);
    const coins = steps.find((s) => s.kind === "coins")!;
    expect(coins).toEqual({ kind: "coins", from: "s2", to: "s1", amount: 70, ms: DUR.coins, square: 7 });
    const after = applySteps(before, steps);
    expect(after.payment).toEqual({ from: "s2", to: "s1", amount: 70, square: 7 });
    expect(JSON.stringify(steps)).not.toMatch(/cash/);
  });

  it("stamps the owner's badge on a purchase", () => {
    const f = started(3).do("s1", { type: "roll" }, dice(3, 4));
    const before = fromPublic(f.pub());
    f.do("s1", { type: "buy", confirmed: true });
    const { steps } = planTimeline(f.events, before);
    expect(steps).toEqual([expect.objectContaining({ kind: "stamp", square: 7, owner: "s1" })]);
  });

  it("shows no stamp for a declined purchase", () => {
    const f = started(3).do("s1", { type: "roll" }, dice(3, 4));
    const before = fromPublic(f.pub());
    f.do("s1", { type: "decline" });
    const { steps } = planTimeline(f.events, before);
    expect(steps.some((s) => s.kind === "stamp")).toBe(false);
    expect(applySteps(before, steps).pub.properties[7]!.owner).toBeNull();
  });

  it("shows which properties a trade moved as one trade moment, with no coins and no amount", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [{ type: "traded", a: "s1", b: "s2", aGave: { properties: [7], releaseCards: 0, cash: true }, bGave: { properties: [1, 3], releaseCards: 1, cash: false } }];
    const { steps } = planTimeline(events, before);
    expect(steps.some((s) => s.kind === "coins")).toBe(false);
    expect(steps).toEqual([expect.objectContaining({ kind: "trade", a: "s1", b: "s2", aGave: { properties: [7], releaseCards: 0, cash: true }, fees: [], ms: DUR.trade })]);
    const after = applySteps(before, steps).pub.properties;
    expect([after[7]!.owner, after[1]!.owner, after[3]!.owner]).toEqual(["s2", "s1", "s1"]);
    expect(JSON.stringify(steps)).not.toMatch(/amount/);
  });

  it("turns over a drawn card with its text", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [{ type: "cardDrawn", player: "s1", deck: "tsismis", card: "t1", text: "Your viral food vlog got sponsored. Collect ₱2,000." }];
    const { steps } = planTimeline(events, before);
    expect(steps).toEqual([expect.objectContaining({ kind: "card", deck: "tsismis", text: "Your viral food vlog got sponsored. Collect ₱2,000." })]);
    expect(applySteps(before, steps).card).toEqual({ deck: "tsismis", text: "Your viral food vlog got sponsored. Collect ₱2,000." });
  });

  it("pops buildings up and flips mortgaged signs", () => {
    const f = started(3);
    f.state.properties[7]!.owner = "s1";
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [
      { type: "built", player: "s1", square: 7, level: 1 },
      { type: "mortgaged", player: "s1", square: 8 },
    ];
    const { steps } = planTimeline(events, before);
    expect(kinds(steps)).toEqual(["build", "mortgage"]);
    const after = applySteps(before, steps);
    expect(after.pub.properties[7]!.level).toBe(1);
    expect(after.pub.properties[8]!.mortgaged).toBe(true);
  });
});

describe("planner: time budget (5.3)", () => {
  it.each([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])("fits an ordinary turn with a roll of %i in 4 seconds", (total) => {
    const a = Math.max(1, total - 6);
    const b = total - a;
    // Roll, move, land, and the most expensive single follow-up (a payment).
    const f = started(3);
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [
      { type: "rolled", player: "s1", dice: [a, b] },
      { type: "moved", player: "s1", to: total, steps: total },
      { type: "rentPaid", from: "s1", to: "s2", square: total, amount: 100 },
    ];
    const { steps } = planTimeline(events, before);
    expect(totalMs(steps)).toBeLessThanOrEqual(ORDINARY_TURN_BUDGET_MS);
    const withBuy = planTimeline([events[0]!, events[1]!, { type: "bought", player: "s1", square: 7, price: 1000 }], before).steps;
    expect(totalMs(withBuy)).toBeLessThanOrEqual(ORDINARY_TURN_BUDGET_MS);
  });
});

describe("planner: out-of-step events", () => {
  it("asks for a resync on an unknown player", () => {
    const f = started(2);
    expect(planTimeline([{ type: "rolled", player: "ghost", dice: [1, 2] }], fromPublic(f.pub())).resync).toBe(true);
  });

  it("asks for a resync on a square that does not exist", () => {
    const f = started(2);
    expect(planTimeline([{ type: "bought", player: "s1", square: 99, price: 1 }], fromPublic(f.pub())).resync).toBe(true);
  });

  it("asks for a resync when a move does not start where the board shows the token", () => {
    const f = started(2);
    expect(planTimeline([{ type: "moved", player: "s1", to: 10, steps: 3 }], fromPublic(f.pub())).resync).toBe(true);
  });
});

describe("planner: big moments (finish-look-and-feel 4.1)", () => {
  /** s1 owes s2 for a tower on Sampaloc and goes bankrupt with Tondo and Paco. */
  function bankrupt(n = 3) {
    const f = started(n);
    for (const i of [7, 8, 10]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
    f.state.properties[1] = { owner: "s1", level: 0, mortgaged: false };
    f.state.properties[3] = { owner: "s1", level: 0, mortgaged: true };
    f.player("s1").cash = 0;
    f.do("s1", { type: "roll" }, dice(3, 4));
    const before = fromPublic(f.pub());
    f.do("s1", { type: "declareBankruptcy", confirmed: true });
    return { f, before };
  }

  it("plans a bankruptcy with what was owed, to whom, and the properties that move", () => {
    const { f, before } = bankrupt();
    const { steps } = planTimeline(f.events, before);
    const b = steps.find((s) => s.kind === "bankrupt")!;
    expect(b).toMatchObject({ player: "s1", creditor: "s2", properties: [1, 3], owed: { amount: 4340, for: "rent", square: 7 }, short: false, ms: bankruptMs(2) });
    const after = applySteps(before, steps).pub;
    expect(after.players.find((p) => p.id === "s1")!.inGame).toBe(false);
    expect([after.properties[1]!.owner, after.properties[3]!.owner, after.properties[3]!.mortgaged]).toEqual(["s2", "s2", true]);
    // The fee on the inherited mortgage follows as a bank payment.
    expect(steps.find((s) => s.kind === "coins")).toMatchObject({ from: "s2", to: "bank", amount: 30 });
  });

  it("while it plays, a square changes owner only once its badge has flipped, and the placard goes last", () => {
    const { f, before } = bankrupt();
    const b = planTimeline(f.events, before).steps.find((s) => s.kind === "bankrupt")!;
    const at = (squares: number[], out = false) => {
      const { pub, moment } = duringMoment(before, b, { squares: new Set(squares), out });
      return [moment?.kind, pub.properties[1]!.owner, pub.properties[3]!.owner, pub.players.find((p) => p.id === "s1")!.inGame];
    };
    expect(at([])).toEqual(["bankrupt", "s1", "s1", true]);
    expect(at([1])).toEqual(["bankrupt", "s2", "s1", true]);
    expect(at([1, 3], true)).toEqual(["bankrupt", "s2", "s2", false]);
  });

  it("stays a bounded length however many properties move", () => {
    expect(bankruptMs(28)).toBeLessThanOrEqual(11_500);
  });

  it("is shorter at Simple", () => {
    const { f, before } = bankrupt();
    expect(planTimeline(f.events, before, "simple").steps.find((s) => s.kind === "bankrupt")!.ms).toBe(DUR.bankruptSimple);
  });

  it("a bankruptcy that ends the game shows its strip first, then the celebration", () => {
    const { f, before } = bankrupt(2);
    const { steps } = planTimeline(f.events, before);
    expect(steps.map((s) => s.kind)).toEqual(["bankrupt", "celebrate"]);
    expect(steps[0]).toMatchObject({ short: true, ms: DUR.bankruptBeforeEnd });
    expect(steps[1]).toMatchObject({ winners: ["s2"], reason: "lastStanding", ms: DUR.celebrate });
  });

  it("cuts earlier steps to their end state when the game ends", () => {
    const steps = prioritize([
      { kind: "dice", player: "s1", dice: [1, 2], ms: 700 },
      { kind: "coins", from: "s1", to: "bank", amount: 100, ms: 700 },
      { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrate },
    ]);
    expect(steps.map((s) => s.ms)).toEqual([0, 0, DUR.celebrate]);
  });

  it("puts a trade's mortgage fee inside the trade moment", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [
      { type: "traded", a: "s1", b: "s2", aGave: { properties: [], releaseCards: 0, cash: true }, bGave: { properties: [3], releaseCards: 0, cash: false } },
      { type: "paidBank", player: "s1", amount: 30, reason: "tradeFee" },
    ];
    const { steps } = planTimeline(events, before);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ kind: "trade", fees: [{ player: "s1", amount: 30 }] });
  });

  it("a new game is not celebrated", () => {
    const f = started(3);
    expect(planTimeline([{ type: "ended", winners: [], reason: "newGame", by: "s1" }], fromPublic(f.pub())).steps).toEqual([]);
  });

  it("a step for an unknown player resyncs", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    expect(planTimeline([{ type: "ended", winners: ["zz"], reason: "lastStanding" }], before).resync).toBe(true);
    expect(planTimeline([{ type: "out", player: "zz", reason: "bankrupt", creditor: "s1", properties: [], owed: null }], before).resync).toBe(true);
    expect(planTimeline([{ type: "traded", a: "zz", b: "s1", aGave: { properties: [], releaseCards: 0, cash: true }, bGave: { properties: [], releaseCards: 0, cash: false } }], before).resync).toBe(true);
  });

  it("scales coins with the amount, 6 to 16", () => {
    expect(coinCount(130)).toBeLessThan(coinCount(1820));
    expect(coinCount(1)).toBe(6);
    expect(coinCount(10_000_000)).toBe(16);
  });
});
