import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { isOwnable, rentQuote } from "../src/engine";
import { place, started } from "./helpers";

const ownable = C.squares.filter(isOwnable);

/** What p1 is really charged for landing on a square with a roll of 1 and 2. */
function charged(g: ReturnType<typeof started>, square: number): number {
  const h = started(3);
  h.state.properties = JSON.parse(JSON.stringify(g.state.properties)) as typeof g.state.properties;
  h.setPos("p1", (square + C.squares.length - 3) % C.squares.length);
  h.p("p1").cash = 1_000_000;
  const paid = h.roll(1, 2).find((e) => e.type === "rentPaid");
  return paid?.type === "rentPaid" ? paid.amount : 0;
}

/** The quote as a number for a roll of 3. */
function quoted(g: ReturnType<typeof started>, square: number): number {
  const q = rentQuote(g.state.properties, square);
  return q.kind === "amount" ? q.amount : q.kind === "perPip" ? q.multiplier * 3 : 0;
}

describe("the rent shown is the rent charged (add-clear-rent-and-ping 1.1)", () => {
  it.each(ownable.map((q) => [q.name, q] as const))("%s: alone, with its whole group, at every level, and mortgaged", (_n, sq) => {
    const g = started(3);
    expect(rentQuote(g.state.properties, sq.index)).toEqual({ kind: "none" });
    const group = ownable.filter((q) => (sq.kind === "district" ? q.kind === "district" && q.set === sq.set : q.kind === sq.kind)).map((q) => q.index);
    // One more of the group at a time, starting with this one.
    for (const i of [sq.index, ...group.filter((x) => x !== sq.index)]) {
      g.give("p2", i);
      expect(quoted(g, sq.index)).toBe(charged(g, sq.index));
      expect(quoted(g, sq.index)).toBeGreaterThan(0);
    }
    if (sq.kind === "district")
      for (let level = 1; level <= 5; level++) {
        g.prop(sq.index).level = level;
        expect(quoted(g, sq.index)).toBe(sq.rent[level]);
        expect(quoted(g, sq.index)).toBe(charged(g, sq.index));
      }
    g.prop(sq.index).level = 0;
    g.prop(sq.index).mortgaged = true;
    expect(rentQuote(g.state.properties, sq.index)).toEqual({ kind: "none" });
    expect(charged(g, sq.index)).toBe(0);
  });

  it("a full set doubles the base rent; utilities depend on the dice; other squares have no rent", () => {
    const g = started(3);
    g.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    const sq = C.squares[place("Sampaloc")]!;
    expect(rentQuote(g.state.properties, sq.index)).toEqual({ kind: "amount", amount: (sq.kind === "district" ? sq.rent[0] : 0) * 2 });
    const utility = C.squares.find((q) => q.kind === "utility")!.index;
    g.give("p2", utility);
    expect(rentQuote(g.state.properties, utility)).toEqual({ kind: "perPip", multiplier: C.utilityMultiplier[0] });
    expect(rentQuote(g.state.properties, 0)).toEqual({ kind: "none" });
  });
});
