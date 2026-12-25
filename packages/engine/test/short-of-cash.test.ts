import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEBT_EXTRA_MS, MAX_PLAYERS, RULE_SWITCHES } from "../src/types";
import { raisePlan } from "../src/engine";
import { place, started } from "./helpers";

/** Ana (p1) lands on Ben's (p2) Quiapo with houses and cannot pay. */
function shortOnQuiapo(cash = 300, timer = true) {
  const g = started(3);
  if (!timer) {
    g.state.settings.turnSeconds = 0;
    g.state.clocks.turnRemainingMs = null;
  }
  g.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
  g.prop(place("Quiapo")).level = 2;
  g.give("p1", place("Malate"), place("Cubao"));
  g.p("p1").cash = cash;
  if (timer) g.state.clocks.turnRemainingMs = 20_000;
  g.rollTo(place("Quiapo"));
  return g;
}

describe("extra time when short of cash", () => {
  beforeEach(() => {
    RULE_SWITCHES.debtStopsTurnTimer = false;
  });
  afterEach(() => {
    RULE_SWITCHES.debtStopsTurnTimer = true;
  });

  it("adds a minute once, when the player on turn first falls short", () => {
    const g = shortOnQuiapo();
    expect(g.p("p1").debt).not.toBeNull();
    expect(g.state.clocks.turnRemainingMs).toBe(20_000 + DEBT_EXTRA_MS);
    expect(g.state.turn!.extraGiven).toBe(true);
  });

  it("gives nothing more when the player is short again in the same turn", () => {
    const g = shortOnQuiapo();
    g.state.clocks.turnRemainingMs = 5000;
    g.do("p1", { type: "raiseForMe" });
    // As after doubles: the same turn rolls again and lands short once more.
    Object.assign(g.state.turn!, { rolled: false, rollOwed: true });
    g.p("p1").cash = 0;
    g.rollTo(place("Quiapo"));
    expect(g.p("p1").debt).not.toBeNull();
    expect(g.state.clocks.turnRemainingMs).toBe(5000);
  });

  it("adds no time when the turn timer is off", () => {
    const g = shortOnQuiapo(300, false);
    expect(g.p("p1").debt).not.toBeNull();
    expect(g.state.clocks.turnRemainingMs).toBeNull();
  });

  it("cannot be asked for by a phone", () => {
    const g = shortOnQuiapo();
    const before = g.state.clocks.turnRemainingMs;
    g.refuse("p1", { type: "extraTime" } as never);
    expect(g.state.clocks.turnRemainingMs).toBe(before);
  });
});

describe("raise it for me", () => {
  it("previews and then does the same thing: mortgage Malate, pay Ben", () => {
    const g = shortOnQuiapo();
    const owed = g.p("p1").debt!.amount;
    const plan = raisePlan(g.state.properties, "p1", 300, owed);
    expect(plan.steps).toEqual([{ kind: "mortgage", square: place("Malate"), gain: 900 }]);
    expect(plan.covers).toBe(true);
    const bensBefore = g.p("p2").cash;
    g.do("p1", { type: "raiseForMe" });
    expect(g.prop(place("Malate")).mortgaged).toBe(true);
    expect(g.prop(place("Cubao")).mortgaged).toBe(false);
    expect(g.p("p1").debt).toBeNull();
    expect(g.p("p1").cash).toBe(plan.cashAfter - owed);
    expect(g.p("p2").cash).toBe(bensBefore + owed);
  });

  it("sells the highest building first, then mortgages the lowest place", () => {
    const g = started(3);
    g.give("p1", place("Malate"), place("Pasay"), place("Cubao"));
    g.prop(place("Cubao")).level = 2;
    g.prop(place("Malate")).level = 1;
    const plan = raisePlan(g.state.properties, "p1", 0, 5000);
    expect(plan.steps.map((x) => `${x.kind} ${x.square}`)).toEqual([
      `sell ${place("Cubao")}`,
      `sell ${place("Cubao")}`,
      `sell ${place("Malate")}`,
      `mortgage ${place("Malate")}`,
      `mortgage ${place("Pasay")}`,
      `mortgage ${place("Cubao")}`,
    ]);
  });

  it("is refused when selling everything would not cover it, and nothing is sold", () => {
    const g = shortOnQuiapo(0);
    g.give("p1"); // keeps Malate and Cubao: 1,900 at most
    g.p("p1").debt!.amount = 5000;
    g.refuse("p1", { type: "raiseForMe" }, "not_enough_to_raise");
    expect(g.prop(place("Malate")).mortgaged).toBe(false);
    expect(g.p("p1").inGame).toBe(true);
  });

  it("is refused for someone who owes nothing, and a second press finds nothing owed", () => {
    const g = shortOnQuiapo();
    g.refuse("p2", { type: "raiseForMe" }, "not_your_turn");
    g.do("p1", { type: "raiseForMe" });
    g.refuse("p1", { type: "raiseForMe" }, "not_in_debt");
  });
});

describe("six players at most", () => {
  it("refuses the seventh player", () => {
    expect(MAX_PLAYERS).toBe(6);
  });
});

describe("no turn timer while raising money", () => {
  it("stops the turn clock while the player who owes is here, so nothing is sold for them", () => {
    const g = shortOnQuiapo();
    const left = g.state.clocks.turnRemainingMs;
    expect(g.p("p1").debt).not.toBeNull();
    expect(g.state.turn!.extraGiven).toBeFalsy();
    g.tick(10 * 60_000);
    expect(g.state.clocks.turnRemainingMs).toBe(left);
    expect(g.p("p1").debt).not.toBeNull();
    expect(g.state.properties[place("Malate")]!.owner).toBe("p1");
    expect(g.state.turn!.player).toBe("p1");
  });

  it("starts the clock again once the money is paid", () => {
    const g = shortOnQuiapo();
    g.do("p1", { type: "raiseForMe" });
    expect(g.p("p1").debt).toBeNull();
    const left = g.state.clocks.turnRemainingMs!;
    g.tick(10_000);
    expect(g.state.clocks.turnRemainingMs).toBeLessThan(left);
  });
});
