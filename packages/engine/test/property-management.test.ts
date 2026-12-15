import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import type { Action, GameState } from "../src/types";
import { Game, place, started } from "./helpers";

const START = C.startingCash;

function owner(n = 3) {
  const g = started(n);
  g.give("p1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo")); // Sky set, building cost 750
  return g;
}

/** What a house costs in each colour (balance-rents-and-houses). */
const HOUSE_COSTS = [["Maroon", 500], ["Leaf", 500], ["Sky", 750], ["Rose", 1000], ["Mango", 1000], ["Chili", 1000], ["Gold", 1000], ["Navy", 1000]] as const;

describe("house cost by colour", () => {
  it("covers every colour", () => {
    expect(C.sets.map((s) => s.name)).toEqual(HOUSE_COSTS.map(([name]) => name));
  });

  it.each(HOUSE_COSTS)("%s: a house and the step to a tower cost ₱%i, and selling gives half back", (name, cost) => {
    const set = C.sets.find((s) => s.name === name)!;
    const places = C.squares.filter((s) => s.kind === "district" && s.set === set.id).map((s) => s.index);
    const g = started(3);
    g.give("p1", ...places);
    g.do("p1", { type: "build", square: places[0]!, confirmed: true });
    expect(g.p("p1").cash).toBe(START - cost);
    g.do("p1", { type: "sellBuilding", square: places[0]! });
    expect(g.p("p1").cash).toBe(START - cost / 2);

    const t = started(3);
    t.give("p1", ...places);
    for (const i of places) t.prop(i).level = 4;
    t.do("p1", { type: "build", square: places[0]!, confirmed: true });
    expect(t.prop(places[0]!).level).toBe(5);
    expect(t.p("p1").cash).toBe(START - cost);
  });

  it("refuses a Sky house at ₱749 and allows it at ₱750", () => {
    const g = owner();
    g.p("p1").cash = 749;
    g.refuse("p1", { type: "build", square: place("Quiapo"), confirmed: true }, "not_enough_cash");
    g.p("p1").cash = 750;
    g.do("p1", { type: "build", square: place("Quiapo"), confirmed: true });
    expect(g.p("p1").cash).toBe(0);
  });

  it("ignores an amount sent with the action", () => {
    const g = owner();
    g.do("p1", { type: "build", square: place("Quiapo"), confirmed: true, cost: 1 } as unknown as Action);
    expect(g.p("p1").cash).toBe(START - 750);
  });

  it("a saved game keeps its houses and sells them at the new amount", () => {
    const g = started(3);
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City"), place("Forbes Park"));
    for (const n of ["Salcedo Village", "Bonifacio Global City", "Forbes Park"]) g.prop(place(n)).level = 2;
    const back = new Game(JSON.parse(JSON.stringify(g.state)) as GameState);
    expect(back.prop(place("Forbes Park")).level).toBe(2);
    back.do("p1", { type: "sellBuilding", square: place("Forbes Park") });
    expect(back.p("p1").cash).toBe(START + 500);
  });
});

describe("building", () => {
  it("builds a house on a complete unmortgaged set after confirmation", () => {
    const g = owner();
    g.refuse("p1", { type: "build", square: place("Sampaloc") }, "needs_confirmation");
    g.do("p1", { type: "build", square: place("Sampaloc"), confirmed: true });
    expect(g.prop(place("Sampaloc")).level).toBe(1);
    expect(g.p("p1").cash).toBe(START - 750);
  });

  it("refuses an incomplete set", () => {
    const g = started(3);
    g.give("p1", place("Sampaloc"), place("Santa Mesa"));
    g.refuse("p1", { type: "build", square: place("Sampaloc"), confirmed: true }, "incomplete_set");
  });

  it("builds on a colour of two once both are owned, evenly", () => {
    const g = started(3);
    const [pandacan, baclaran] = [place("Pandacan"), place("Baclaran")];
    g.give("p1", baclaran);
    g.refuse("p1", { type: "build", square: baclaran, confirmed: true }, "incomplete_set");
    g.give("p1", pandacan);
    g.do("p1", { type: "build", square: baclaran, confirmed: true });
    g.refuse("p1", { type: "build", square: baclaran, confirmed: true }, "uneven_building");
    g.do("p1", { type: "build", square: pandacan, confirmed: true });
    expect(g.p("p1").cash).toBe(START - 1000);
  });

  it("refuses uneven building", () => {
    const g = owner();
    g.do("p1", { type: "build", square: place("Sampaloc"), confirmed: true });
    g.refuse("p1", { type: "build", square: place("Sampaloc"), confirmed: true }, "uneven_building");
  });

  it("refuses building on someone else's property", () => {
    const g = owner();
    g.rollTo(place("Sampaloc")); // lands on own Sampaloc
    g.do("p1", { type: "endTurn" });
    g.refuse("p2", { type: "build", square: place("Sampaloc"), confirmed: true }, "not_owner");
    expect(g.p("p1").cash).toBe(START);
    expect(g.prop(place("Sampaloc")).level).toBe(0);
  });

  it("refuses building without the cash, on a mortgaged set, or above the top tier", () => {
    const g = owner();
    g.p("p1").cash = 100;
    g.refuse("p1", { type: "build", square: place("Sampaloc"), confirmed: true }, "not_enough_cash");

    const h = owner();
    h.prop(place("Santa Mesa")).mortgaged = true;
    h.refuse("p1", { type: "build", square: place("Sampaloc"), confirmed: true }, "mortgaged");

    const k = owner();
    for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) k.prop(i).level = 5;
    k.refuse("p1", { type: "build", square: place("Sampaloc"), confirmed: true }, "max_level");
  });

  it("refuses building out of turn and on non-districts", () => {
    const g = owner();
    g.give("p2", place("Binondo"), place("Intramuros"), place("Ermita"));
    g.refuse("p2", { type: "build", square: place("Binondo"), confirmed: true }, "not_your_turn");
    g.give("p1", place("LRT-1 Carriedo"));
    g.refuse("p1", { type: "build", square: place("LRT-1 Carriedo"), confirmed: true }, "not_a_district");
  });
});

describe("selling buildings", () => {
  it("sells for half cost from the most built property", () => {
    const g = owner();
    g.prop(place("Sampaloc")).level = 2;
    g.prop(place("Santa Mesa")).level = 1;
    g.prop(place("Quiapo")).level = 1;
    g.do("p1", { type: "sellBuilding", square: place("Sampaloc") });
    expect(g.prop(place("Sampaloc")).level).toBe(1);
    expect(g.p("p1").cash).toBe(START + 375);
  });

  it("refuses uneven selling and selling another player's building", () => {
    const g = owner();
    g.prop(place("Sampaloc")).level = 2;
    g.prop(place("Santa Mesa")).level = 1;
    g.prop(place("Quiapo")).level = 2;
    g.refuse("p1", { type: "sellBuilding", square: place("Santa Mesa") }, "uneven_building");
    g.give("p2", place("Binondo"), place("Intramuros"), place("Ermita"));
    g.prop(place("Binondo")).level = 1;
    g.refuse("p1", { type: "sellBuilding", square: place("Binondo") }, "not_owner");
    g.refuse("p1", { type: "sellBuilding", square: place("Tondo") }, "not_owner");
  });
});

describe("mortgages", () => {
  it("mortgages an unbuilt property for its mortgage value after confirmation", () => {
    const g = owner();
    g.refuse("p1", { type: "mortgage", square: place("Sampaloc") }, "needs_confirmation");
    g.do("p1", { type: "mortgage", square: place("Sampaloc"), confirmed: true });
    expect(g.prop(place("Sampaloc")).mortgaged).toBe(true);
    expect(g.p("p1").cash).toBe(START + 500);
  });

  it("refuses when the set has buildings, when already mortgaged, or when not the owner", () => {
    const g = owner();
    g.prop(place("Santa Mesa")).level = 1;
    g.refuse("p1", { type: "mortgage", square: place("Sampaloc"), confirmed: true }, "set_has_buildings");

    const h = owner();
    h.do("p1", { type: "mortgage", square: place("Sampaloc"), confirmed: true });
    h.refuse("p1", { type: "mortgage", square: place("Sampaloc"), confirmed: true }, "mortgaged");
    h.refuse("p1", { type: "mortgage", square: place("Binondo"), confirmed: true }, "not_owner");
  });

  it("lifts a mortgage for the value plus 10 percent rounded up", () => {
    const g = started(3);
    g.give("p1", place("Kuryente Co-op")); // utility, mortgage value 750 -> 825
    g.prop(place("Kuryente Co-op")).mortgaged = true;
    g.do("p1", { type: "liftMortgage", square: place("Kuryente Co-op") });
    expect(g.prop(place("Kuryente Co-op")).mortgaged).toBe(false);
    expect(g.p("p1").cash).toBe(START - 825);

    const h = started(3);
    h.give("p1", place("Tondo")); // mortgage value 300 -> 330
    h.prop(place("Tondo")).mortgaged = true;
    h.do("p1", { type: "liftMortgage", square: place("Tondo") });
    expect(h.p("p1").cash).toBe(START - 330);
  });

  it("refuses lifting without the cash, on someone else's property, or when not mortgaged", () => {
    const g = owner();
    g.prop(place("Sampaloc")).mortgaged = true;
    g.p("p1").cash = 100;
    g.refuse("p1", { type: "liftMortgage", square: place("Sampaloc") }, "not_enough_cash");
    g.give("p2", place("Binondo"));
    g.prop(place("Binondo")).mortgaged = true;
    g.refuse("p1", { type: "liftMortgage", square: place("Binondo") }, "not_owner");
    g.refuse("p1", { type: "liftMortgage", square: place("Santa Mesa") }, "not_mortgaged");
  });
});
