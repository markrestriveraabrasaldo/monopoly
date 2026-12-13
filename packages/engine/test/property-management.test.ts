import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { started } from "./helpers";

const START = C.startingCash;

function owner(n = 3) {
  const g = started(n);
  g.give("p1", 7, 8, 10); // Sky set, building cost 500
  return g;
}

describe("building", () => {
  it("builds a house on a complete unmortgaged set after confirmation", () => {
    const g = owner();
    g.refuse("p1", { type: "build", square: 7 }, "needs_confirmation");
    g.do("p1", { type: "build", square: 7, confirmed: true });
    expect(g.prop(7).level).toBe(1);
    expect(g.p("p1").cash).toBe(START - 500);
  });

  it("refuses an incomplete set", () => {
    const g = started(3);
    g.give("p1", 7, 8);
    g.refuse("p1", { type: "build", square: 7, confirmed: true }, "incomplete_set");
  });

  it("refuses uneven building", () => {
    const g = owner();
    g.do("p1", { type: "build", square: 7, confirmed: true });
    g.refuse("p1", { type: "build", square: 7, confirmed: true }, "uneven_building");
  });

  it("refuses building on someone else's property", () => {
    const g = owner();
    g.roll(3, 4); // lands on own Sampaloc
    g.do("p1", { type: "endTurn" });
    g.refuse("p2", { type: "build", square: 7, confirmed: true }, "not_owner");
    expect(g.p("p1").cash).toBe(START);
    expect(g.prop(7).level).toBe(0);
  });

  it("refuses building without the cash, on a mortgaged set, or above the top tier", () => {
    const g = owner();
    g.p("p1").cash = 100;
    g.refuse("p1", { type: "build", square: 7, confirmed: true }, "not_enough_cash");

    const h = owner();
    h.prop(8).mortgaged = true;
    h.refuse("p1", { type: "build", square: 7, confirmed: true }, "mortgaged");

    const k = owner();
    for (const i of [7, 8, 10]) k.prop(i).level = 5;
    k.refuse("p1", { type: "build", square: 7, confirmed: true }, "max_level");
  });

  it("refuses building out of turn and on non-districts", () => {
    const g = owner();
    g.give("p2", 12, 13, 15);
    g.refuse("p2", { type: "build", square: 12, confirmed: true }, "not_your_turn");
    g.give("p1", 6);
    g.refuse("p1", { type: "build", square: 6, confirmed: true }, "not_a_district");
  });
});

describe("selling buildings", () => {
  it("sells for half cost from the most built property", () => {
    const g = owner();
    g.prop(7).level = 2;
    g.prop(8).level = 1;
    g.prop(10).level = 1;
    g.do("p1", { type: "sellBuilding", square: 7 });
    expect(g.prop(7).level).toBe(1);
    expect(g.p("p1").cash).toBe(START + 250);
  });

  it("refuses uneven selling and selling another player's building", () => {
    const g = owner();
    g.prop(7).level = 2;
    g.prop(8).level = 1;
    g.prop(10).level = 2;
    g.refuse("p1", { type: "sellBuilding", square: 8 }, "uneven_building");
    g.give("p2", 12, 13, 15);
    g.prop(12).level = 1;
    g.refuse("p1", { type: "sellBuilding", square: 12 }, "not_owner");
    g.refuse("p1", { type: "sellBuilding", square: 1 }, "not_owner");
  });
});

describe("mortgages", () => {
  it("mortgages an unbuilt property for its mortgage value after confirmation", () => {
    const g = owner();
    g.refuse("p1", { type: "mortgage", square: 7 }, "needs_confirmation");
    g.do("p1", { type: "mortgage", square: 7, confirmed: true });
    expect(g.prop(7).mortgaged).toBe(true);
    expect(g.p("p1").cash).toBe(START + 500);
  });

  it("refuses when the set has buildings, when already mortgaged, or when not the owner", () => {
    const g = owner();
    g.prop(8).level = 1;
    g.refuse("p1", { type: "mortgage", square: 7, confirmed: true }, "set_has_buildings");

    const h = owner();
    h.do("p1", { type: "mortgage", square: 7, confirmed: true });
    h.refuse("p1", { type: "mortgage", square: 7, confirmed: true }, "mortgaged");
    h.refuse("p1", { type: "mortgage", square: 12, confirmed: true }, "not_owner");
  });

  it("lifts a mortgage for the value plus 10 percent rounded up", () => {
    const g = started(3);
    g.give("p1", 11); // utility, mortgage value 750 -> 825
    g.prop(11).mortgaged = true;
    g.do("p1", { type: "liftMortgage", square: 11 });
    expect(g.prop(11).mortgaged).toBe(false);
    expect(g.p("p1").cash).toBe(START - 825);

    const h = started(3);
    h.give("p1", 1); // mortgage value 300 -> 330
    h.prop(1).mortgaged = true;
    h.do("p1", { type: "liftMortgage", square: 1 });
    expect(h.p("p1").cash).toBe(START - 330);
  });

  it("refuses lifting without the cash, on someone else's property, or when not mortgaged", () => {
    const g = owner();
    g.prop(7).mortgaged = true;
    g.p("p1").cash = 100;
    g.refuse("p1", { type: "liftMortgage", square: 7 }, "not_enough_cash");
    g.give("p2", 12);
    g.prop(12).mortgaged = true;
    g.refuse("p1", { type: "liftMortgage", square: 12 }, "not_owner");
    g.refuse("p1", { type: "liftMortgage", square: 8 }, "not_mortgaged");
  });
});
