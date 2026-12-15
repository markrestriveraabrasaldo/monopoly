import { describe, expect, it } from "vitest";
import { applyCardEffect } from "../src/engine";
import { manilaContent as C } from "../src/content/manila";
import { validateContent } from "../src/content/validate";
import type { CardEffect, GameContent } from "../src/content/types";
import type { GameEvent } from "../src/types";
import { keepOrder, place, started } from "./helpers";

const allCards = Object.values(C.decks).flatMap((d) => d.cards);

describe("card effects", () => {
  for (const card of allCards) {
    it(`applies ${card.id}: ${card.effect.type}`, () => {
      const g = started(2);
      const p = g.p("p1");
      p.position = place("Tsismis");
      g.give("p1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
      g.prop(place("Sampaloc")).level = 2;
      g.prop(place("Santa Mesa")).level = 5;
      const before = { cash: p.cash, pos: p.position };
      const events: GameEvent[] = [];
      applyCardEffect(g.state, p, card.effect, events, keepOrder);
      const e = card.effect;
      switch (e.type) {
        case "gain":
          expect(p.cash).toBe(before.cash + e.amount);
          break;
        case "pay":
          expect(p.cash).toBe(before.cash - e.amount);
          break;
        case "repairs":
          expect(p.cash).toBe(before.cash - (2 * e.perHouse + e.perTower));
          break;
        case "moveTo":
          expect(p.position).toBe(e.square);
          if (e.square <= before.pos) expect(events.map((x) => x.type)).toContain("passedStart");
          break;
        case "moveBy":
          expect(p.position).toBe((before.pos + e.steps + C.squares.length) % C.squares.length);
          break;
        case "nearestTransit":
          expect(p.position).toBe(place("LRT-1 Carriedo"));
          break;
        case "goToDetention":
          expect(p.position).toBe(place("Presinto"));
          expect(p.detention).toBe(0);
          expect(p.cash).toBe(before.cash);
          expect(events.find((x) => x.type === "detained")).toMatchObject({ reason: "card" });
          break;
        case "releaseCard":
          expect(p.cash).toBe(before.cash);
          break;
      }
    });
  }

  it("keeps a drawn release card with the player instead of returning it to the deck", () => {
    const g = started(2);
    g.state.decks.tsismis = ["t6", ...g.state.decks.tsismis.filter((c) => c !== "t6")];
    g.roll(1, 2);
    expect(g.p("p1").releaseCards).toEqual(["t6"]);
    expect(g.state.decks.tsismis).not.toContain("t6");
  });

  it("rejects a card with an unknown effect type in content validation", () => {
    const bad = { ...C, decks: { ...C.decks, suerte: { name: "Suerte", cards: [{ id: "x", deck: "suerte", text: "?", effect: { type: "teleport" } as unknown as CardEffect }] } } } as GameContent;
    expect(validateContent(bad).join(" ")).toMatch(/unknown effect type teleport/);
  });

  it("throws on an unknown effect at runtime instead of silently ignoring it", () => {
    const g = started(2);
    expect(() => applyCardEffect(g.state, g.p("p1"), { type: "teleport" } as unknown as CardEffect, [], keepOrder)).toThrow(/unknown card effect/);
  });
});
