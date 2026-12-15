import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import type { Bundle } from "../src/types";
import { publicView, privateView } from "../src/views";
import { place, started } from "./helpers";

const b = (properties: number[] = [], cash = 0, releaseCards: string[] = []): Bundle => ({ properties, cash, releaseCards });
const held = (g: ReturnType<typeof started>) => Object.fromEntries(publicView(g.state).players.map((p) => [p.id, p.releaseCards]));

describe("who holds a release card is public (show-release-card)", () => {
  it("after drawing it, trading it and using it", () => {
    const g = started(3);
    expect(held(g)).toEqual({ p1: [], p2: [], p3: [] });
    g.state.decks.tsismis = ["t6", ...g.state.decks.tsismis.filter((c) => c !== "t6")];
    g.roll(1, 2);
    expect(held(g)).toEqual({ p1: ["t6"], p2: [], p3: [] });
    // p2 asks p1 for it.
    g.do("p2", { type: "offer", to: "p1", give: b([], 300), get: b([], 0, ["t6"]) });
    g.do("p1", { type: "acceptOffer", offer: g.state.offers.at(-1)!.id, confirmed: true });
    expect(held(g)).toEqual({ p1: [], p2: ["t6"], p3: [] });
    g.do("p1", { type: "endTurn" });
    g.p("p2").detention = 0;
    g.do("p2", { type: "useReleaseCard" });
    expect(held(g)).toEqual({ p1: [], p2: [], p3: [] });
  });

  it("goes back to the deck when its holder leaves", () => {
    const g = started(3);
    g.state.decks.tsismis = g.state.decks.tsismis.filter((c) => c !== "t6");
    g.p("p2").releaseCards = ["t6"];
    g.do("p2", { type: "leave", confirmed: true });
    expect(held(g)["p2"]).toEqual([]);
    expect(g.state.decks.tsismis).toContain("t6");
  });

  it("says nothing about cash or an offer that includes it", () => {
    const g = started(3);
    g.p("p1").releaseCards = ["t6"];
    g.p("p1").cash = 8_642;
    g.do("p2", { type: "offer", to: "p1", give: b([], 975), get: b([], 0, ["t6"]) });
    const seen = JSON.stringify([publicView(g.state), privateView(g.state, "p3")]);
    expect(seen).not.toContain("8642");
    expect(seen).not.toContain("975");
    expect(publicView(g.state).openOffers).toEqual([{ from: "p2", to: "p1" }]);
  });
});

describe("asking for a release card", () => {
  it("is refused when the other player does not hold it", () => {
    const g = started(3);
    g.p("p3").releaseCards = ["t6"];
    g.refuse("p1", { type: "offer", to: "p2", give: b([], 100), get: b([], 0, ["t6"]) }, "offer_invalid");
  });

  it("closes the offer when the card is used", () => {
    const g = started(3);
    g.p("p1").releaseCards = ["t6"];
    g.p("p1").detention = 0;
    g.p("p1").position = place("Presinto");
    g.do("p2", { type: "offer", to: "p1", give: b([], 100), get: b([], 0, ["t6"]) });
    g.do("p1", { type: "useReleaseCard" });
    expect(g.state.offers).toEqual([]);
    expect(g.state.closedOffers).toMatchObject([{ from: "p2", why: "gone", square: null, holder: "p1" }]);
  });

  it("there are two release cards in the game", () => {
    expect(Object.values(C.decks).flatMap((d) => d.cards).filter((c) => c.effect.type === "releaseCard").map((c) => c.id)).toEqual(["t6", "s8"]);
  });
});
