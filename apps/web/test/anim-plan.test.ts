import { TRADE_SCENE_MS, TRADE_SCENES_MAX, type GameEvent } from "@mte/engine";
import { describe, expect, it } from "vitest";
import { DUR, ORDINARY_TURN_BUDGET_MS, applySteps, bankruptMs, behindMs, coinCount, duringMoment, fromPublic, isBetween, planTimeline, prioritize, totalMs, type Step } from "../src/anim/plan";
import { dice, started, place } from "./fixtures";

const kinds = (steps: Step[]) => steps.map((s) => s.kind);

describe("planner: dice, movement, landing and turns (add-jeepney-look-and-feel 5.1)", () => {
  it("plans dice, then one hop per square in order, then the landing", () => {
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const before = fromPublic(f.pub());
    f.rollTo("s1", "Sampaloc");
    const { steps, resync } = planTimeline(f.events, before);
    expect(resync).toBe(false);
    expect(steps[0]).toMatchObject({ kind: "dice", player: "s1", dice: [3, 4] });
    const hops = steps.filter((s) => s.kind === "hop");
    expect(hops).toHaveLength(7);
    expect(hops.map((h) => (h.kind === "hop" ? h.to : -1))).toEqual([5, 6, 7, 8, 9, 10, 11]);
    expect(steps.at(-1)).toMatchObject({ kind: "land", square: place("Sampaloc") });
    expect(applySteps(before, steps).pub.players.find((p) => p.id === "s1")!.position).toBe(place("Sampaloc"));
  });

  it("hops backwards for a go-back card", () => {
    const f = started(2);
    f.player("s1").position = 2;
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [{ type: "moved", player: "s1", to: place("Forbes Park"), steps: -3 }];
    const { steps } = planTimeline(events, before);
    expect(steps.filter((s) => s.kind === "hop").map((h) => (h.kind === "hop" ? [h.from, h.to] : []))).toEqual([
      [2, 1],
      [1, 0],
      [0, 39],
    ]);
  });

  it("whisks a detained player straight to Presinto with no payout step", () => {
    const f = started(3);
    f.standBefore("s1", "Huli Ka!");
    const before = fromPublic(f.pub());
    f.rollTo("s1", "Huli Ka!");
    const { steps } = planTimeline(f.events, before);
    expect(kinds(steps)).toContain("caught");
    const jumps = steps.filter((s) => s.kind === "jump");
    expect(jumps).toEqual([expect.objectContaining({ to: place("Presinto"), from: place("Huli Ka!") })]);
    expect(steps.some((s) => s.kind === "coins")).toBe(false);
    expect(steps.some((s) => s.kind === "land" && s.square === 27)).toBe(false);
  });

  it("shows the Kilometer Zero payout after the token passes start", () => {
    const f = started(3);
    f.player("s1").position = place("Traffic Fine");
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
    const old = { type: "moved", player: "s1", to: place("Pandacan") } as unknown as GameEvent;
    const { steps, resync } = planTimeline([old], before);
    expect(resync).toBe(false);
    expect(steps.filter((s) => s.kind === "hop")).toHaveLength(4);
  });

  it("plans nothing for a player who has left the game, and carries on", () => {
    const f = started(3);
    f.player("s2").inGame = false;
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [
      { type: "moved", player: "s2", to: place("Barangay Clearance Fee"), steps: 5 },
      { type: "turnStarted", player: "s3" },
    ];
    const { steps, resync } = planTimeline(events, before);
    expect(resync).toBe(false);
    expect(kinds(steps)).toEqual(["turn"]);
  });

  it("changes the turn banner when the turn passes", () => {
    const f = started(3).rollTo("s1", "Sampaloc").do("s1", { type: "decline" });
    const before = fromPublic(f.pub());
    f.do("s1", { type: "endTurn" });
    const { steps } = planTimeline(f.events, before);
    expect(steps).toContainEqual(expect.objectContaining({ kind: "turn", player: "s2" }));
    expect(applySteps(before, steps).pub.turn!.player).toBe("s2");
  });

  it("drives the whole walk in one go in simple motion, and goes straight to Presinto", () => {
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const before = fromPublic(f.pub());
    f.rollTo("s1", "Sampaloc");
    const { steps } = planTimeline(f.events, before, "simple");
    expect(steps.filter((s) => s.kind === "hop")).toHaveLength(0);
    expect(steps.filter((s) => s.kind === "jump")).toHaveLength(1);
    const n = (place("Sampaloc") - before.pub.players.find((p) => p.id === "s1")!.position + 40) % 40;
    const squares = steps.find((s) => s.kind === "jump")!;
    expect(squares).toMatchObject({ to: place("Sampaloc"), steps: n, ms: DUR.driveStart + n * DUR.driveEach });
    const far = planTimeline([{ type: "moved", player: "s1", from: 0, to: 25, steps: 25 } as unknown as GameEvent], fromPublic({ ...f.pub(), players: f.pub().players.map((p) => ({ ...p, position: 0 })) }), "simple");
    expect(far.steps.find((s) => s.kind === "jump")!.ms).toBe(DUR.driveMax);
    const caught = planTimeline([{ type: "detained", player: "s1" } as unknown as GameEvent], fromPublic(f.pub()), "simple").steps.find((s) => s.kind === "jump")!;
    expect(caught).not.toHaveProperty("steps");
  });

  it("fits an ordinary turn in 4 seconds at Simple", () => {
    const f = started(3).rollTo("s1", "Sampaloc").do("s1", { type: "buy", confirmed: true }).do("s1", { type: "endTurn" });
    f.standBefore("s2", "Sampaloc");
    const before = fromPublic(f.pub());
    f.rollTo("s2", "Sampaloc");
    expect(totalMs(planTimeline(f.events, before, "simple").steps) - DUR.jump).toBeLessThan(ORDINARY_TURN_BUDGET_MS);
    expect(DUR.dice + DUR.driveMax + DUR.land + DUR.coins).toBeLessThan(ORDINARY_TURN_BUDGET_MS);
  });
});

describe("planner: money, property and card moments (5.2)", () => {
  it("shows rent as coins with the public amount and no balance", () => {
    const f = started(3).rollTo("s1", "Sampaloc").do("s1", { type: "buy", confirmed: true }).do("s1", { type: "endTurn" });
    f.standBefore("s2", "Sampaloc");
    const before = fromPublic(f.pub());
    f.rollTo("s2", "Sampaloc");
    const { steps } = planTimeline(f.events, before);
    const coins = steps.find((s) => s.kind === "coins")!;
    expect(coins).toEqual({ kind: "coins", from: "s2", to: "s1", amount: 70, ms: DUR.coins, square: place("Sampaloc") });
    const after = applySteps(before, steps);
    expect(after.payment).toEqual({ from: "s2", to: "s1", amount: 70, square: place("Sampaloc") });
    expect(JSON.stringify(steps)).not.toMatch(/cash/);
  });

  it("stamps the owner's badge on a purchase", () => {
    const f = started(3).rollTo("s1", "Sampaloc");
    const before = fromPublic(f.pub());
    f.do("s1", { type: "buy", confirmed: true });
    const { steps } = planTimeline(f.events, before);
    expect(steps).toEqual([expect.objectContaining({ kind: "stamp", square: place("Sampaloc"), owner: "s1" })]);
  });

  it("shows no stamp for a declined purchase", () => {
    const f = started(3).rollTo("s1", "Sampaloc");
    const before = fromPublic(f.pub());
    f.do("s1", { type: "decline" });
    const { steps } = planTimeline(f.events, before);
    expect(steps.some((s) => s.kind === "stamp")).toBe(false);
    expect(applySteps(before, steps).pub.properties[place("Sampaloc")]!.owner).toBeNull();
  });

  it("shows which properties a trade moved as one trade moment, with no coins and no amount", () => {
    const f = started(3);
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [{ type: "traded", a: "s1", b: "s2", aGave: { properties: [place("Sampaloc")], releaseCards: 0, cash: true }, bGave: { properties: [place("Tondo"), place("Paco")], releaseCards: 1, cash: false } }];
    const { steps } = planTimeline(events, before);
    expect(steps.some((s) => s.kind === "coins")).toBe(false);
    expect(steps).toEqual([expect.objectContaining({ kind: "trade", a: "s1", b: "s2", aGave: { properties: [place("Sampaloc")], releaseCards: 0, cash: true }, fees: [], ms: DUR.trade }), expect.objectContaining({ kind: "fullColour", player: "s1" })]);
    const after = applySteps(before, steps).pub.properties;
    expect([after[place("Sampaloc")]!.owner, after[place("Tondo")]!.owner, after[place("Paco")]!.owner]).toEqual(["s2", "s1", "s1"]);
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
    f.state.properties[place("Sampaloc")]!.owner = "s1";
    const before = fromPublic(f.pub());
    const events: GameEvent[] = [
      { type: "built", player: "s1", square: place("Sampaloc"), level: 1 },
      { type: "mortgaged", player: "s1", square: place("Santa Mesa") },
    ];
    const { steps } = planTimeline(events, before);
    expect(kinds(steps)).toEqual(["build", "mortgage"]);
    const after = applySteps(before, steps);
    expect(after.pub.properties[place("Sampaloc")]!.level).toBe(1);
    expect(after.pub.properties[place("Santa Mesa")]!.mortgaged).toBe(true);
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
    const withBuy = planTimeline([events[0]!, events[1]!, { type: "bought", player: "s1", square: place("Sampaloc"), price: 1000 }], before).steps;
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
    expect(planTimeline([{ type: "moved", player: "s1", to: place("Quiapo"), steps: 3 }], fromPublic(f.pub())).resync).toBe(true);
  });
});

describe("planner: big moments (finish-look-and-feel 4.1)", () => {
  /** s1 owes s2 for a tower on Sampaloc and goes bankrupt with Tondo and Paco. */
  function bankrupt(n = 3) {
    const f = started(n);
    for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
    f.state.properties[place("Tondo")] = { owner: "s1", level: 0, mortgaged: false };
    f.state.properties[place("Paco")] = { owner: "s1", level: 0, mortgaged: true };
    f.player("s1").cash = 0;
    f.rollTo("s1", "Sampaloc");
    const before = fromPublic(f.pub());
    f.do("s1", { type: "declareBankruptcy", confirmed: true });
    return { f, before };
  }

  it("plans a bankruptcy with what was owed, to whom, and the properties that move", () => {
    const { f, before } = bankrupt();
    const { steps } = planTimeline(f.events, before);
    const b = steps.find((s) => s.kind === "bankrupt")!;
    expect(b).toMatchObject({ player: "s1", creditor: "s2", properties: [place("Tondo"), place("Paco")], owed: { amount: 4340, for: "rent", square: place("Sampaloc") }, short: false, ms: bankruptMs(2) });
    const after = applySteps(before, steps).pub;
    expect(after.players.find((p) => p.id === "s1")!.inGame).toBe(false);
    expect([after.properties[place("Tondo")]!.owner, after.properties[place("Paco")]!.owner, after.properties[place("Paco")]!.mortgaged]).toEqual(["s2", "s2", true]);
    // The fee on the inherited mortgage follows as a bank payment.
    expect(steps.find((s) => s.kind === "coins")).toMatchObject({ from: "s2", to: "bank", amount: 30 });
  });

  it("while it plays, a square changes owner only once its badge has flipped, and the placard goes last", () => {
    const { f, before } = bankrupt();
    const b = planTimeline(f.events, before).steps.find((s) => s.kind === "bankrupt")!;
    const at = (squares: number[], out = false) => {
      const { pub, moment } = duringMoment(before, b, { squares: new Set(squares), out });
      return [moment?.kind, pub.properties[place("Tondo")]!.owner, pub.properties[place("Paco")]!.owner, pub.players.find((p) => p.id === "s1")!.inGame];
    };
    expect(at([])).toEqual(["bankrupt", "s1", "s1", true]);
    expect(at([place("Tondo")])).toEqual(["bankrupt", "s2", "s1", true]);
    expect(at([place("Tondo"), place("Paco")], true)).toEqual(["bankrupt", "s2", "s2", false]);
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
      { type: "traded", a: "s1", b: "s2", aGave: { properties: [], releaseCards: 0, cash: true }, bGave: { properties: [place("Paco")], releaseCards: 0, cash: false } },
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

describe("trades between turns (trade-while-you-wait)", () => {
  const gave = (properties: number[] = [], cash = false) => ({ properties, releaseCards: 0, cash });
  const traded = (a: string, b: string, properties: number[] = []): GameEvent => ({ type: "traded", a, b, aGave: gave(properties), bGave: gave([], true) }) as GameEvent;
  const turn: GameEvent = { type: "turnStarted", player: "s2" };
  const kinds = (steps: Step[]) => steps.map((st) => st.kind);

  it("one trade: its scene, then the next turn's sign; a trade during a turn is not one of them", () => {
    const shown = fromPublic(started(4).pub());
    const { steps } = planTimeline([traded("s2", "s3"), turn], shown);
    expect(kinds(steps)).toEqual(["trade", "turn"]);
    expect(steps[0]).toMatchObject({ between: true, ms: DUR.trade });
    expect(isBetween(planTimeline([traded("s1", "s3")], shown).steps[0]!)).toBe(false);
    // Simple keeps the time: the next turn's clock waits for it either way.
    expect(planTimeline([traded("s2", "s3"), turn], shown, "simple").steps[0]!.ms).toBe(DUR.trade);
  });

  it("three have their own scene; with five, two do and a list has the rest", () => {
    const shown = fromPublic(started(4).pub());
    const three = planTimeline([traded("s2", "s3"), traded("s3", "s4"), traded("s2", "s4"), turn], shown).steps;
    expect(kinds(three)).toEqual(["trade", "trade", "trade", "turn"]);
    const fee: GameEvent = { type: "paidBank", player: "s3", amount: 70, reason: "tradeFee" };
    const five = planTimeline([traded("s2", "s3"), traded("s3", "s4"), traded("s2", "s4"), fee, traded("s4", "s2"), traded("s3", "s2"), turn], shown).steps;
    expect(kinds(five)).toEqual(["trade", "trade", "tradeList", "turn"]);
    expect(five[2]).toMatchObject({ deals: [{ a: "s2", b: "s4", fees: [{ player: "s3", amount: 70 }] }, { a: "s4" }, { a: "s3" }] });
    // They never make the board skip ahead, and the game's clock waits as long as they take.
    expect(behindMs(five)).toBe(DUR.turn);
    expect(totalMs(five.filter(isBetween))).toBeLessThanOrEqual(TRADE_SCENES_MAX * TRADE_SCENE_MS);
  });

  it("a list moves every place in it", () => {
    const f = started(4);
    const places = ["Tondo", "Sampaloc", "Binondo", "Malate"].map(place);
    for (const i of places) f.state.properties[i] = { owner: "s2", level: 0, mortgaged: false };
    const shown = fromPublic(f.pub());
    const { steps } = planTimeline([...places.map((i) => traded("s2", "s3", [i])), turn], shown);
    const end = applySteps(shown, steps);
    expect(places.map((i) => end.pub.properties[i]!.owner)).toEqual(["s3", "s3", "s3", "s3"]);
  });

  it("on the final turn they come before the celebration", () => {
    const { steps } = planTimeline([traded("s2", "s3"), { type: "ended", reason: "timeLimit", winners: ["s2"] } as GameEvent], fromPublic(started(4).pub()));
    expect(kinds(steps)).toEqual(["trade", "celebrate"]);
    expect(steps[0]!.ms).toBe(DUR.trade);
  });
});
