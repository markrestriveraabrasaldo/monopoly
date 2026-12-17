import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import { createGame, isOwnable, upgradeState } from "../src/engine";
import type { GameState } from "../src/types";
import { Game, place, started, T0 } from "./helpers";

/** The first board's squares in order, as games were saved on it. */
const OLD = [
  ...["Kilometer Zero", "Tondo", "Tsismis", "Paco", "Pandacan", "Barangay Clearance Fee", "LRT-1 Carriedo", "Sampaloc", "Santa Mesa"],
  ...["Presinto", "Quiapo", "Kuryente Co-op", "Binondo", "Intramuros", "Suerte", "Ermita", "Malate", "Pasay"],
  ...["Luneta Rest Stop", "Cubao", "Tsismis", "Eastwood", "Kapitolyo", "LRT-2 Recto", "Ortigas", "Rockwell", "Tubig Works"],
  ...["Huli Ka!", "Greenhills", "Alabang", "Suerte", "Salcedo Village", "MRT-3 Ayala", "Traffic Fine", "Bonifacio Global City", "Forbes Park"],
];
const old = (name: string) => OLD.indexOf(name);

/** A running three-player game as the 36-square version saved it: p1 is on turn. */
function saved(change: (s: GameState) => void = () => {}): GameState {
  const s = started(3).state;
  delete s.board;
  s.properties = {};
  OLD.forEach((name, i) => {
    if (isOwnable(C.squares[place(name)])) s.properties[i] = { owner: null, level: 0, mortgaged: false };
  });
  change(s);
  return JSON.parse(JSON.stringify(s)) as GameState;
}
const bundle = (properties: number[]) => ({ properties, cash: 0, releaseCards: [] });

describe("a game saved on the 36-square board (add-28-place-board)", () => {
  it.each(OLD.map((name, i) => [i, name]))("a token on old square %i is still on %s", (i, name) => {
    const s = upgradeState(saved((g) => void (g.players[0]!.position = i as number)));
    const now = C.squares[s.players[0]!.position]!;
    expect(now.name).toBe(name);
  });

  it("no two old squares end up on the same square", () => {
    const now = OLD.map((_n, i) => upgradeState(saved((g) => void (g.players[0]!.position = i))).players[0]!.position);
    expect(new Set(now).size).toBe(36);
  });

  it("owners, houses and mortgages stay with their places; cash, cards and the turn do not change; new places are for sale", () => {
    const before = saved((g) => {
      g.properties[old("Forbes Park")] = { owner: "p2", level: 3, mortgaged: false };
      g.properties[old("Tubig Works")] = { owner: "p3", level: 0, mortgaged: true };
      g.players[0]!.position = old("Quiapo");
      g.players[1]!.cash = 4321;
      g.players[2]!.releaseCards = ["t6"];
    });
    const s = upgradeState(JSON.parse(JSON.stringify(before)) as GameState);
    expect(s.properties[place("Forbes Park")]).toEqual({ owner: "p2", level: 3, mortgaged: false });
    expect(s.properties[place("Tubig Works")]).toEqual({ owner: "p3", level: 0, mortgaged: true });
    expect(Object.values(s.properties).filter((p) => p.owner)).toHaveLength(2);
    expect(Object.keys(s.properties).map(Number)).toEqual(C.squares.filter(isOwnable).map((q) => q.index));
    for (const name of ["Baclaran", "PNR Tutuban"]) expect(s.properties[place(name)]).toEqual({ owner: null, level: 0, mortgaged: false });
    expect([s.players.map((p) => [p.cash, p.releaseCards]), s.decks, s.turn]).toEqual([before.players.map((p) => [p.cash, p.releaseCards]), before.decks, before.turn]);
  });

  it("a debt, a purchase waiting for an answer and a player who is out keep their places", () => {
    const s = upgradeState(
      saved((g) => {
        g.turn!.pendingBuy = old("Cubao");
        g.players[1]!.debt = { creditor: "p1", amount: 650, for: "rent", square: old("Malate") };
        Object.assign(g.players[2]!, { inGame: false, outReason: "bankrupt", outOrder: 1 });
        g.players[2]!.outDetail = { creditor: "p1", properties: [old("Paco"), old("Rockwell")], owed: { amount: 100, for: "rent", square: old("Pasay") } };
      }),
    );
    expect(s.turn!.pendingBuy).toBe(place("Cubao"));
    expect(s.players[1]!.debt!.square).toBe(place("Malate"));
    expect(s.players[2]!.outDetail).toEqual({ creditor: "p1", properties: [place("Paco"), place("Rockwell")], owed: { amount: 100, for: "rent", square: place("Pasay") } });
  });

  it("several open offers and a closed one keep their places", () => {
    const s = upgradeState(
      saved((g) => {
        g.properties[old("Quiapo")] = { owner: "p1", level: 0, mortgaged: true };
        g.offers = [
          { id: 1, from: "p2", to: "p1", give: bundle([old("Ermita")]), get: bundle([old("Quiapo")]), turnsLeft: 2, mortgaged: [old("Quiapo")] },
          { id: 2, from: "p3", to: "p1", give: bundle([old("Alabang"), old("Paco")]), get: bundle([]), turnsLeft: 3, mortgaged: [] },
        ];
        g.closedOffers = [{ id: 3, from: "p3", to: "p1", give: bundle([]), get: bundle([old("Ortigas")]), why: "gone", square: old("Ortigas"), holder: "p1", old: false }];
      }),
    );
    expect(s.offers.map((o) => [o.give.properties, o.get.properties, o.mortgaged])).toEqual([
      [[place("Ermita")], [place("Quiapo")], [place("Quiapo")]],
      [[place("Alabang"), place("Paco")], [], []],
    ]);
    expect(s.closedOffers).toMatchObject([{ get: { properties: [place("Ortigas")] }, square: place("Ortigas") }]);
  });

  it("the single open offer of an even older game keeps its places and its mortgaged ones", () => {
    const g = saved((x) => {
      x.properties[old("Cubao")] = { owner: "p2", level: 0, mortgaged: true };
    }) as unknown as Record<string, unknown>;
    delete g.offers;
    delete g.closedOffers;
    g.offer = { id: 1, from: "p1", to: "p2", give: bundle([]), get: bundle([old("Cubao")]) };
    expect(upgradeState(g as unknown as GameState).offers).toMatchObject([{ get: { properties: [place("Cubao")] }, mortgaged: [place("Cubao")] }]);
  });

  it("is moved only once, and a game on this board is left alone", () => {
    const once = upgradeState(saved((g) => void (g.players[0]!.position = old("Presinto"))));
    const copy = JSON.parse(JSON.stringify(once)) as GameState;
    expect(upgradeState(once)).toEqual(copy);
    const fresh = createGame(T0);
    expect(upgradeState(JSON.parse(JSON.stringify(fresh)) as GameState)).toEqual(fresh);
  });

  it("houses already on Pandacan stay and can be sold, and do not tie up Baclaran for someone else", () => {
    const g = new Game(upgradeState(saved((s) => void (s.properties[old("Pandacan")] = { owner: "p1", level: 2, mortgaged: false }))));
    g.now = g.state.clocks.lastSeenAt;
    g.give("p2", place("Baclaran"));
    g.refuse("p1", { type: "build", square: place("Pandacan"), confirmed: true }, "incomplete_set");
    g.do("p1", { type: "sellBuilding", square: place("Pandacan") });
    expect(g.prop(place("Pandacan")).level).toBe(1);
    g.state.turn!.player = "p2";
    g.do("p2", { type: "mortgage", square: place("Baclaran"), confirmed: true });
    expect(g.prop(place("Baclaran")).mortgaged).toBe(true);
  });
});
