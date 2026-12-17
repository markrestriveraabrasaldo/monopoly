import { describe, expect, it } from "vitest";
import { createGame, upgradeState } from "../src/engine";
import { manilaContent as C } from "../src/content/manila";
import { MOVES_EXTRA_MS, MOVES_SCENE_MS, TRADE_SCENE_MS, type Bundle, type PlanKind } from "../src/types";
import { privateView, publicView } from "../src/views";
import { place, started, types, type Game } from "./helpers";

const [SAMPALOC, SANTA_MESA, QUIAPO] = [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")];
const SKY = C.squares.filter((q) => q.kind === "district" && q.set === (C.squares[QUIAPO] as { set: string }).set).map((q) => q.index);
const RECTO = place("LRT-2 Recto");
const VALUE = (C.squares[RECTO] as { mortgageValue: number }).mortgageValue;
const b = (properties: number[] = [], cash = 0): Bundle => ({ properties, cash, releaseCards: [] });

/** p1 is on turn. p2 owns all of Sky and LRT-2 Recto. */
function setup(players = 3) {
  const g = started(players);
  g.give("p2", ...SKY, RECTO);
  return g;
}
const plan = (g: Game, who: string, kind: PlanKind, square: number) => g.do(who, { type: "plan", kind, square, confirmed: true });
const mine = (g: Game, who = "p2") => privateView(g.state, who)!;

/** Plays the rest of the turn without buying anything. */
function endTurn(g: Game) {
  const who = g.turnPlayer;
  if (g.state.turn!.rollOwed) {
    g.setPos(who, 0);
    g.roll(2, 5);
  }
  if (g.state.turn!.pendingBuy !== null) g.do(who, { type: "decline" });
  return g.do(who, { type: "endTurn" });
}

describe("planning while another player plays", () => {
  it("changes nothing until the turn ends, and then happens before the next turn starts", () => {
    expect(SKY).toEqual([SAMPALOC, SANTA_MESA, QUIAPO].sort((x, y) => x - y));
    const g = setup();
    const cash = g.p("p2").cash;
    expect(plan(g, "p2", "build", QUIAPO)).toEqual([]);
    expect([g.p("p2").cash, g.prop(QUIAPO).level]).toEqual([cash, 0]);
    expect(mine(g).plans).toMatchObject([{ kind: "build", square: QUIAPO }]);
    const ev = endTurn(g);
    expect([g.p("p2").cash, g.prop(QUIAPO).level]).toEqual([cash - 750, 1]);
    expect(ev).toContainEqual({ type: "built", player: "p2", square: QUIAPO, level: 1, planned: true });
    expect(types(ev).indexOf("built")).toBeLessThan(types(ev).indexOf("turnStarted"));
    expect(mine(g)).toMatchObject({ plans: [], missedPlans: [] });
    // Nothing stays for a later turn.
    expect(types(endTurn(g))).not.toContain("built");
  });

  it("asks before a house or a mortgage, and checks every rule of a normal turn", () => {
    const g = setup();
    g.refuse("p2", { type: "plan", kind: "build", square: QUIAPO }, "needs_confirmation");
    g.refuse("p2", { type: "plan", kind: "mortgage", square: RECTO }, "needs_confirmation");
    const no = (kind: PlanKind, square: number, why: Parameters<Game["refuse"]>[2], who = "p2") => g.refuse(who, { type: "plan", kind, square, confirmed: true }, why);
    no("sellBuilding", QUIAPO, "no_building");
    no("liftMortgage", RECTO, "not_mortgaged");
    no("build", RECTO, "not_a_district");
    no("build", QUIAPO, "not_owner", "p3");
    no("mortgage", RECTO, "not_owner", "p3");
    no("build", 0, "not_allowed");
    no("explode" as PlanKind, QUIAPO, "not_allowed");
    no("toString" as PlanKind, QUIAPO, "not_allowed");
    plan(g, "p2", "build", QUIAPO);
    no("build", QUIAPO, "uneven_building");
    no("mortgage", SAMPALOC, "set_has_buildings");
  });

  it("counts earlier plans: a mortgage pays for houses", () => {
    const g = setup();
    g.p("p2").cash = 200;
    g.refuse("p2", { type: "plan", kind: "build", square: QUIAPO, confirmed: true }, "not_enough_cash");
    plan(g, "p2", "mortgage", RECTO);
    plan(g, "p2", "build", QUIAPO);
    endTurn(g);
    expect(g.p("p2").cash).toBe(200 + VALUE - 750);
    expect(g.prop(RECTO).mortgaged).toBe(true);
    expect(g.prop(QUIAPO).level).toBe(1);
  });

  it("sells houses and lifts mortgages too", () => {
    const g = setup();
    for (const i of SKY) g.prop(i).level = 1;
    g.prop(RECTO).mortgaged = true;
    const cash = g.p("p2").cash;
    g.do("p2", { type: "plan", kind: "sellBuilding", square: QUIAPO });
    g.do("p2", { type: "plan", kind: "liftMortgage", square: RECTO });
    expect(types(endTurn(g)).filter((t) => t === "soldBuilding" || t === "unmortgaged")).toEqual(["soldBuilding", "unmortgaged"]);
    expect(g.p("p2").cash).toBe(cash + 375 - VALUE * 1.1);
  });

  it("can be taken back, but only by the one who planned it", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    const id = mine(g).plans[0]!.id;
    g.refuse("p3", { type: "takeBackPlan", plan: id }, "no_plan");
    g.refuse("p2", { type: "takeBackPlan", plan: id + 1 }, "no_plan");
    g.do("p2", { type: "takeBackPlan", plan: id });
    g.refuse("p2", { type: "takeBackPlan", plan: id }, "no_plan");
    expect(types(endTurn(g))).not.toContain("built");
  });

  it("refuses plans that undo another one on the same place", () => {
    const g = setup();
    plan(g, "p2", "mortgage", RECTO);
    g.refuse("p2", { type: "plan", kind: "liftMortgage", square: RECTO }, "already_planned");
    plan(g, "p2", "build", QUIAPO);
    g.refuse("p2", { type: "plan", kind: "sellBuilding", square: QUIAPO }, "already_planned");
  });

  it("refuses them on the player's own turn, while they owe, in a pause, in an auction and before the first turn", () => {
    const g = setup();
    const a = { type: "plan", kind: "build", square: QUIAPO, confirmed: true } as const;
    g.give("p1", place("Tondo"));
    g.refuse("p1", { type: "plan", kind: "mortgage", square: place("Tondo"), confirmed: true }, "your_turn");
    g.p("p2").debt = { creditor: "bank", amount: 99_999, for: "inheritFee" };
    g.refuse("p2", a, "in_debt");
    g.p("p2").debt = null;
    plan(g, "p2", "build", QUIAPO);
    g.do("p1", { type: "pause" });
    g.refuse("p2", a, "paused");
    g.refuse("p2", { type: "takeBackPlan", plan: 1 }, "paused");
    g.do("p1", { type: "resume" });
    g.state.settings.auctions = true;
    g.rollTo(place("Binondo"));
    g.do("p1", { type: "decline" });
    g.refuse("p2", a, "auction_running");
  });

  it("leaves places and cash promised in an agreed trade alone", () => {
    const g = setup();
    g.do("p2", { type: "offer", to: "p3", give: b([QUIAPO], 1000), get: b() });
    g.do("p3", { type: "acceptOffer", offer: g.state.offers[0]!.id, confirmed: true });
    g.refuse("p2", { type: "plan", kind: "mortgage", square: QUIAPO, confirmed: true }, "promised");
    g.refuse("p2", { type: "plan", kind: "build", square: SAMPALOC, confirmed: true }, "promised");
    g.prop(RECTO).mortgaged = true;
    g.p("p2").cash = 1000 + VALUE;
    g.refuse("p2", { type: "plan", kind: "liftMortgage", square: RECTO }, "not_enough_cash");
    // Someone else's place is not theirs to plan with, promised or not.
    g.refuse("p3", { type: "plan", kind: "mortgage", square: QUIAPO, confirmed: true }, "not_owner");
  });
});

describe("plans when the turn ends", () => {
  it("wait for the whole turn after doubles, and rent on the way is without the planned house", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    g.rollTo(QUIAPO, 3, 3);
    expect(g.prop(QUIAPO).level).toBe(0);
    const paid = g.events.find((e) => e.type === "rentPaid");
    expect(paid).toMatchObject({ amount: (C.squares[QUIAPO] as { rents?: number[]; rent?: number[] }).rents ? (C.squares[QUIAPO] as unknown as { rents: number[] }).rents[0]! * 2 : expect.any(Number) });
    expect(mine(g).plans).toHaveLength(1);
    endTurn(g);
    expect(g.prop(QUIAPO).level).toBe(1);
  });

  it("happen in turn order from the next player, each one's in the order planned", () => {
    const g = setup(4);
    g.give("p4", place("Binondo"));
    g.give("p3", place("Tondo"));
    plan(g, "p4", "mortgage", place("Binondo"));
    plan(g, "p3", "mortgage", place("Tondo"));
    plan(g, "p2", "mortgage", RECTO);
    plan(g, "p2", "build", QUIAPO);
    const did = endTurn(g).flatMap((e) => (e.type === "mortgaged" || e.type === "built" ? [`${e.player} ${e.type}`] : []));
    expect(did).toEqual(["p2 mortgaged", "p2 built", "p3 mortgaged", "p4 mortgaged"]);
  });

  it("skip what can't be paid, do the rest, and tell only that player", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    plan(g, "p2", "build", SAMPALOC);
    plan(g, "p2", "mortgage", RECTO);
    g.p("p2").cash = 1150;
    const ev = endTurn(g);
    expect([g.prop(QUIAPO).level, g.prop(SAMPALOC).level, g.prop(RECTO).mortgaged]).toEqual([1, 0, true]);
    expect(g.p("p2").cash).toBe(400 + VALUE);
    expect(mine(g).missedPlans).toMatchObject([{ kind: "build", square: SAMPALOC, why: "not_enough_cash", short: 350 }]);
    expect(mine(g, "p3").missedPlans).toEqual([]);
    expect(JSON.stringify([ev, publicView(g.state)])).not.toMatch(/missed|not_enough_cash/);
    endTurn(g);
    expect(mine(g).missedPlans).toEqual([]);
  });

  it("skip a place that was traded away, after the agreed trades", () => {
    const g = setup();
    plan(g, "p2", "mortgage", RECTO);
    g.do("p2", { type: "offer", to: "p3", give: b([RECTO]), get: b([], 500) });
    g.do("p3", { type: "acceptOffer", offer: g.state.offers[0]!.id, confirmed: true });
    endTurn(g);
    expect(g.prop(RECTO)).toMatchObject({ owner: "p3", mortgaged: false });
    expect(mine(g).missedPlans).toMatchObject([{ kind: "mortgage", why: "not_owner" }]);
  });

  it("sell and mortgage for a player who owes, pay the debt, and then build if it is gone", () => {
    const g = setup();
    plan(g, "p2", "mortgage", RECTO);
    plan(g, "p2", "build", QUIAPO);
    Object.assign(g.p("p2"), { cash: 0, debt: { creditor: "bank", amount: VALUE - 100, for: "inheritFee" } });
    endTurn(g);
    expect(g.p("p2")).toMatchObject({ debt: null, cash: 100 });
    expect(mine(g).missedPlans).toMatchObject([{ kind: "build", why: "not_enough_cash", short: 650 }]);
    const h = setup();
    plan(h, "p2", "build", QUIAPO);
    Object.assign(h.p("p2"), { cash: 5000, debt: { creditor: "bank", amount: 9000, for: "inheritFee" } });
    endTurn(h);
    expect(h.prop(QUIAPO).level).toBe(0);
    expect(mine(h).missedPlans).toMatchObject([{ why: "in_debt" }]);
  });

  it("are dropped when the player leaves", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    g.do("p2", { type: "leave", confirmed: true });
    expect(g.state.plans).toEqual([]);
    expect(types(endTurn(g))).not.toContain("built");
  });

  it("happen before the winner is worked out on the last turn", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    g.state.finalTurn = true;
    const t = types(endTurn(g));
    expect(t.indexOf("built")).toBeGreaterThan(-1);
    expect(t.indexOf("built")).toBeLessThan(t.indexOf("ended"));
    expect(g.state.plans).toEqual([]);
  });

  it("happen when the timer ends the turn, for a player whose phone is offline, and after a restart", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    g.do(null, { type: "disconnect", seat: "p2" });
    g.state = upgradeState(JSON.parse(JSON.stringify(g.state)));
    for (let i = 0; i < 30 && g.turnPlayer === "p1"; i++) g.tick(10_000);
    expect(g.prop(QUIAPO).level).toBe(1);
  });

  it("make the next turn's clock wait for the sign, longer for many players, and not at all for skipped ones", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    g.do("p2", { type: "offer", to: "p3", give: b([], 100), get: b() });
    g.do("p3", { type: "acceptOffer", offer: g.state.offers[0]!.id, confirmed: true });
    endTurn(g);
    expect(publicView(g.state).clocks.holdMs).toBe(TRADE_SCENE_MS + MOVES_SCENE_MS);
    const h = setup();
    plan(h, "p2", "build", QUIAPO);
    h.p("p2").cash = 0;
    endTurn(h);
    expect(h.state.clocks.holdMs).toBe(0);
    const many = started(8);
    const free = C.squares.filter((q) => q.kind === "district").map((q) => q.index);
    for (let i = 2; i <= 8; i++) {
      many.give(`p${i}`, free[i]!);
      plan(many, `p${i}`, "mortgage", free[i]!);
    }
    endTurn(many);
    expect(many.state.clocks.holdMs).toBe(MOVES_SCENE_MS + 3 * MOVES_EXTRA_MS);
  });
});

describe("plans and other devices", () => {
  it("only the player's own phone has them", () => {
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    expect(JSON.stringify(publicView(g.state))).not.toContain("lans");
    expect(mine(g, "p1").plans).toEqual([]);
    expect(mine(g, "p3").plans).toEqual([]);
    expect(mine(g).plans).toHaveLength(1);
  });

  it("a game saved before there were plans carries on, and a new game clears them", () => {
    const old = JSON.parse(JSON.stringify(createGame(0)));
    expect(upgradeState(old)).toMatchObject({ plans: [], missedPlans: [] });
    const g = setup();
    plan(g, "p2", "build", QUIAPO);
    g.do("p1", { type: "newGame", confirmed: true });
    expect(g.state.plans).toEqual([]);
  });
});
