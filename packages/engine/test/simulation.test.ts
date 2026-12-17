import { describe, expect, it } from "vitest";
import { apply, createGame } from "../src/engine";
import { manilaContent as C } from "../src/content/manila";
import type { Action, GameState } from "../src/types";
import { NAMES, TOKENS } from "./helpers";

/** Small seeded generator so failures can be replayed. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function checkInvariants(s: GameState): void {
  for (const p of s.players) {
    expect(p.cash, `${p.id} cash`).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(p.cash)).toBe(true);
    expect(p.position).toBeGreaterThanOrEqual(0);
    expect(p.position).toBeLessThan(C.squares.length);
    if (!p.inGame) {
      expect(p.cash).toBe(0);
      expect(Object.values(s.properties).some((x) => x.owner === p.id)).toBe(false);
    }
  }
  for (const [k, prop] of Object.entries(s.properties)) {
    expect(prop.level).toBeGreaterThanOrEqual(0);
    expect(prop.level).toBeLessThanOrEqual(5);
    if (prop.owner) expect(s.players.find((p) => p.id === prop.owner)?.inGame, `owner of ${k}`).toBe(true);
    if (prop.level > 0) expect(prop.mortgaged).toBe(false);
  }
  const cards = [...s.decks.tsismis, ...s.decks.suerte, ...s.players.flatMap((p) => p.releaseCards)];
  expect(cards.length).toBe(C.decks.tsismis.cards.length + C.decks.suerte.cards.length);
  if (s.auction) {
    expect(s.properties[s.auction.square]!.owner).toBeNull();
    const high = s.auction.high;
    if (high) expect(s.players.find((p) => p.id === high.seat)!.cash).toBeGreaterThanOrEqual(high.amount);
  } else if (s.phase === "playing") expect(s.players.find((p) => p.id === s.turn!.player)?.inGame).toBe(true);
}

function candidateActions(s: GameState, rnd: () => number): { actor: string; action: Action }[] {
  if (s.auction) {
    const { square, high } = s.auction;
    return s.players.filter((p) => p.inGame).flatMap((p) => [
      { actor: p.id, action: { type: "bid", square, amount: (high?.amount ?? 0) + 100 * Math.ceil(rnd() * 5) } as Action },
      { actor: p.id, action: { type: "passAuction", square } as Action },
      ...(rnd() < 0.02 ? [{ actor: p.id, action: { type: "leave", confirmed: true } as Action }] : []),
    ]);
  }
  const t = s.turn!;
  const me = t.player;
  const p = s.players.find((x) => x.id === me)!;
  const mine = Object.entries(s.properties).filter(([, v]) => v.owner === me).map(([k]) => Number(k));
  const out: { actor: string; action: Action }[] = [];
  if (p.debt) {
    for (const i of mine) out.push({ actor: me, action: { type: "sellBuilding", square: i } }, { actor: me, action: { type: "mortgage", square: i, confirmed: true } });
    out.push({ actor: me, action: { type: "payDebt" } });
    out.push({ actor: me, action: { type: "declareBankruptcy", confirmed: true } });
    return out;
  }
  if (t.pendingBuy !== null) return [{ actor: me, action: { type: rnd() < 0.7 ? "buy" : "decline", confirmed: true } as Action }, { actor: me, action: { type: "decline" } }];
  if (p.detention !== null && !t.rolled) out.push({ actor: me, action: { type: "payRelease" } }, { actor: me, action: { type: "useReleaseCard" } });
  if (t.rollOwed) out.push({ actor: me, action: { type: "roll" } });
  else out.push({ actor: me, action: { type: "endTurn" } });
  for (const i of mine) {
    out.push({ actor: me, action: { type: "build", square: i, confirmed: true } });
    if (rnd() < 0.05) out.push({ actor: me, action: { type: "mortgage", square: i, confirmed: true } });
    out.push({ actor: me, action: { type: "liftMortgage", square: i } });
  }
  const others = s.players.filter((x) => x.inGame && x.id !== me);
  const other = others[Math.floor(rnd() * others.length)];
  if (other && rnd() < 0.1) {
    const theirs = Object.entries(s.properties).filter(([, v]) => v.owner === other.id).map(([k]) => Number(k));
    out.push({ actor: me, action: { type: "offer", to: other.id, give: { properties: mine.slice(0, 1), cash: Math.floor(rnd() * 500), releaseCards: [] }, get: { properties: theirs.slice(0, 1), cash: 0, releaseCards: [] } } });
  }
  if (other && rnd() < 0.1) {
    const theirs = Object.entries(s.properties).filter(([, v]) => v.owner === other.id).map(([k]) => Number(k));
    out.push({ actor: other.id, action: { type: "offer", to: me, give: { properties: theirs.slice(0, 1), cash: 0, releaseCards: [] }, get: { properties: mine.slice(0, 1), cash: 0, releaseCards: [] } } });
  }
  // Two players who are waiting trade as well.
  const third = others.find((x) => x.id !== other?.id);
  if (other && third && rnd() < 0.1) {
    const theirs = Object.entries(s.properties).filter(([, v]) => v.owner === other.id).map(([k]) => Number(k));
    out.push({ actor: other.id, action: { type: "offer", to: third.id, give: { properties: theirs.slice(0, 1), cash: 0, releaseCards: [] }, get: { properties: [], cash: Math.floor(rnd() * 500), releaseCards: [] } } });
  }
  for (const o of s.offers) {
    if (rnd() < 0.5) out.push({ actor: o.to, action: { type: rnd() < 0.5 ? "acceptOffer" : "declineOffer", offer: o.id, confirmed: true } as Action });
  }
  return out;
}

function simulate(players: number, seed: number, timeLimitMinutes: number) {
  const rnd = mulberry32(seed);
  let s = createGame(0);
  let now = 0;
  const step = (actor: string | null, action: Action) => {
    const r = apply(s, action, { actor, now, random: rnd });
    if (r.ok) s = r.state;
    return r.ok;
  };
  for (let i = 0; i < players; i++) step(null, { type: "join", seat: `p${i}`, nickname: NAMES[i]!, token: TOKENS[i]! });
  step("p0", { type: "setSettings", timeLimitMinutes, turnSeconds: 90 });
  expect(step("p0", { type: "start" })).toBe(true);
  while (s.opening) expect(step(s.host, { type: "rollForRest", confirmed: true })).toBe(true);
  let actions = 0;
  let turns = 0;
  let lastTurn = s.turn;
  while (s.phase === "playing" && actions < 200_000) {
    const cands = candidateActions(s, rnd);
    // Pick a mix: mostly progress the turn, sometimes manage property.
    const progress = cands.filter((c) => ["roll", "endTurn", "buy", "decline", "payDebt", "declareBankruptcy"].includes(c.action.type));
    const pick = rnd() < 0.75 && progress.length ? progress[Math.floor(rnd() * progress.length)]! : cands[Math.floor(rnd() * cands.length)]!;
    step(pick.actor, pick.action);
    actions++;
    if (rnd() < 0.3) {
      now += 10_000;
      step(null, { type: "tick" });
    }
    if (s.turn !== lastTurn) {
      if (s.turn?.player !== lastTurn?.player) turns++;
      lastTurn = s.turn;
    }
    checkInvariants(s);
    // Open offers are one per pair, and list only what each side still has.
    expect(new Set(s.offers.map((o) => [o.from, o.to].sort().join())).size).toBe(s.offers.length);
    for (const o of s.offers) {
      for (const i of o.give.properties) expect(s.properties[i]!.owner).toBe(o.from);
      for (const i of o.get.properties) expect(s.properties[i]!.owner).toBe(o.to);
    }
  }
  return { s, actions, turns };
}

describe("full-game simulation", () => {
  for (const [players, seed] of [[2, 1], [4, 2], [8, 3], [4, 99]] as const) {
    it(`finishes a ${players}-player game with legal states throughout (seed ${seed})`, () => {
      const { s, turns } = simulate(players, seed, 30);
      expect(s.phase).toBe("ended");
      expect(s.winners.length).toBeGreaterThan(0);
      expect(turns).toBeLessThan(5_000);
    });
  }
});
