import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { place, started } from "./helpers";

const START = C.startingCash;

function owner(n = 3) {
  const g = started(n);
  g.give("p1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo")); // Sky set, building cost 500
  return g;
}

describe("building", () => {
  it("builds a house on a complete unmortgaged set after confirmation", () => {
    const g = owner();
    g.refuse("p1", { type: "build", square: place("Sampaloc") }, "needs_confirmation");
    g.do("p1", { type: "build", square: place("Sampaloc"), confirmed: true });
    expect(g.prop(place("Sampaloc")).level).toBe(1);
    expect(g.p("p1").cash).toBe(START - 500);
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
    expect(g.p("p1").cash).toBe(START + 250);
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
