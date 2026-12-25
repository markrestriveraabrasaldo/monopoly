import { describe, expect, it } from "vitest";
import { apply, createGame, isOwnable, liftCost, upgradeState } from "../src/engine";
import { manilaContent as C } from "../src/content/manila";
import { privateView, publicView } from "../src/views";
import type { DistrictSquare } from "../src/content/types";
import { MAX_BUILDING_LEVEL, TIME_LIMIT_OPTIONS, type Action, type Bundle, type GameEvent, type GameState } from "../src/types";

/**
 * Whole games of random moves, sensible and not, from every player at once, with phones dropping, hosts changing
 * and long silences. After every move the game must still add up. `STRESS=5000 pnpm --filter @mte/engine test`
 * plays more of them.
 */
const GAMES = Number((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.STRESS ?? 60);
const STEPS = 500;

function random(seed: number) {
  let a = seed * 7919 + 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cashOf = (s: GameState) => s.players.reduce((n, p) => n + p.cash, 0);
const buildCost = (i: number) => C.sets.find((x) => x.id === (C.squares[i] as DistrictSquare).set)!.buildingCost;
const price = (i: number) => (C.squares[i] as DistrictSquare).price;

/** What the bank paid out minus what it took in, read from the events alone; null when an event doesn't tell. */
function bankFlow(events: GameEvent[]): number | null {
  let n = 0;
  for (const e of events) {
    if (e.type === "gotFromBank" || e.type === "passedStart") n += e.amount;
    else if (e.type === "paidBank" || e.type === "taxPaid") n -= e.amount;
    else if (e.type === "auctionWon") n -= e.amount;
    else if (e.type === "bought") n -= e.price;
    else if (e.type === "built") n -= buildCost(e.square);
    else if (e.type === "soldBuilding") n += buildCost(e.square) / 2;
    else if (e.type === "mortgaged") n += price(e.square) / 2;
    else if (e.type === "unmortgaged") n -= events.some((x) => x.type === "paidBank" && x.reason === "liftMortgage") ? 0 : liftCost(e.square);
    else if (e.type === "debtPaid") n -= e.creditor === "bank" ? e.amount : 0;
    else if (e.type === "out" || e.type === "autoPlayed" || e.type === "ended") return null;
  }
  return n;
}

function check(s: GameState): void {
  for (const p of s.players) {
    if (!Number.isInteger(p.cash) || p.cash < 0) throw new Error(`${p.id} has ${p.cash}`);
    if (!C.squares[p.position]) throw new Error(`${p.id} stands on ${p.position}`);
    if (!p.inGame && (p.cash || p.debt || p.releaseCards.length)) throw new Error(`${p.id} is out but still has something`);
    if (p.alsoOwes && (!p.debt || !p.alsoOwes.length)) throw new Error(`${p.id} has debts in line behind nothing`);
    for (const d of [...(p.debt ? [p.debt] : []), ...(p.alsoOwes ?? [])]) {
      if (d.amount <= 0) throw new Error(`${p.id} owes ${d.amount}`);
      if (s.phase === "playing" && [...(d.creditor === "bank" ? [] : [d.creditor]), ...(d.shares ?? [])].some((id) => id === p.id || !s.players.find((x) => x.id === id)?.inGame)) throw new Error(`${p.id} owes someone who is out`);
    }
  }
  const alive = s.players.filter((p) => p.inGame);
  for (const [k, v] of Object.entries(s.properties)) {
    const sq = C.squares[Number(k)]!;
    if (v.owner && !alive.some((p) => p.id === v.owner)) throw new Error(`${sq.name} belongs to someone who is out`);
    if (!v.owner && (v.level || v.mortgaged)) throw new Error(`${sq.name} has no owner but is built or mortgaged`);
    if (v.level < 0 || v.level > MAX_BUILDING_LEVEL) throw new Error(`${sq.name} level ${v.level}`);
    if (v.level) {
      if (sq.kind !== "district") throw new Error(`${sq.name} can't have houses`);
      const set = C.squares.filter((q) => q.kind === "district" && q.set === sq.set).map((q) => s.properties[q.index]!);
      if (set.some((q) => q.owner !== v.owner || q.mortgaged || Math.abs(q.level - v.level) > 1)) throw new Error(`${sq.name} is built wrongly`);
    }
  }
  const cards = [...Object.values(s.decks).flat(), ...s.players.flatMap((p) => p.releaseCards)];
  if (new Set(cards).size !== cards.length || cards.length !== Object.values(C.decks).reduce((n, d) => n + d.cards.length, 0)) throw new Error("a card is missing or doubled");
  if (s.players.length && !s.players.some((p) => p.id === s.host && (s.phase !== "playing" || p.inGame))) throw new Error("nobody is the host");
  if (s.phase === "playing") {
    if (alive.length < 2) throw new Error("the game should be over");
    if (s.offers.length && !s.turn) throw new Error("offers before the first turn");
    // A player on turn who leaves during an auction: it finishes first, then the turn moves on.
    if (!s.opening && !s.auction && !alive.some((p) => p.id === s.turn?.player)) throw new Error("nobody's turn");
    for (const o of s.offers) {
      if (!(o.turnsLeft >= 1 && o.turnsLeft <= s.players.length)) throw new Error(`an offer with ${o.turnsLeft} turns left`);
      if (s.offers.some((x) => x !== o && [x.from, x.to].sort().join() === [o.from, o.to].sort().join())) throw new Error("two offers between the same players");
      if (o.give.properties.some((i) => s.properties[i]!.owner !== o.from) || o.get.properties.some((i) => s.properties[i]!.owner !== o.to)) throw new Error("an offer with a place they don't have");
    }
    const promised = new Set<string>();
    for (const o of s.agreed ?? []) {
      if (o.from === s.turn!.player || o.to === s.turn!.player) throw new Error("an agreed trade with the player on turn should have happened");
      for (const [seat, b] of [[o.from, o.give], [o.to, o.get]] as const) {
        if (b.properties.some((i) => s.properties[i]!.owner !== seat || s.properties[i]!.level)) throw new Error("a promised place they can't give");
        for (const x of [...b.properties.map(String), ...b.releaseCards]) {
          if (promised.has(x)) throw new Error(`${x} is promised twice`);
          promised.add(x);
        }
      }
    }
    for (const o of s.offers) for (const b of [o.give, o.get]) if ([...b.properties.map(String), ...b.releaseCards].some((x) => promised.has(x))) throw new Error("an open offer with something promised");
    for (const x of s.plans ?? []) {
      if (x.player === s.turn!.player) throw new Error("a plan of the player on turn should have happened");
      if (!alive.some((p) => p.id === x.player)) throw new Error("a plan of someone who is out");
    }
  } else if (s.plans?.length) throw new Error("plans outside a game");
  else if (s.agreed?.length) throw new Error("agreed trades outside a game");
  const a = s.auction;
  if (a) {
    if (s.phase !== "playing") throw new Error("an auction in a game that is over");
    if ([a.square, ...a.queue].some((i) => s.properties[i]!.owner)) throw new Error("auctioning an owned place");
    if (a.high && s.players.find((p) => p.id === a.high!.seat)!.cash < a.high.amount) throw new Error("a bid nobody can pay");
    if (a.endsInMs <= 0 || a.totalLeftMs < 0) throw new Error("an auction that should be over");
  }
  const pub = publicView(s);
  if (s.phase !== "ended" && /"(cash|netWorth|text|plans|missedPlans)"/.test(JSON.stringify(pub))) throw new Error("the board sees a secret");
  for (const p of s.players) {
    const mine = privateView(s, p.id)!;
    if (mine.offers.some((o) => o.from !== p.id && o.to !== p.id)) throw new Error("a phone sees someone else's offer");
    if (mine.agreed.some((o) => o.from !== p.id && o.to !== p.id)) throw new Error("a phone sees someone else's agreed trade");
    if ([...mine.plans, ...mine.missedPlans].some((x) => x.player !== p.id)) throw new Error("a phone sees someone else's plans");
  }
}

function play(seed: number): { ended: boolean; done: Set<string> } {
  const rnd = random(seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const some = <T>(xs: readonly T[], most: number) => [...xs].sort(() => rnd() - 0.5).slice(0, Math.floor(rnd() * (most + 1)));
  let s = createGame(0);
  let now = 0;
  const done = new Set<string>();
  const log: string[] = [];
  const act = (actor: string | null, action: Action) => {
    const before = JSON.stringify(s);
    log.push(`${now} ${actor} ${JSON.stringify(action)}`);
    const r = apply(s, action, { actor, now, random: rnd });
    if (JSON.stringify(s) !== before) throw new Error("the game before the move was changed");
    if (!r.ok) return false;
    const flow = bankFlow(r.events);
    if (flow !== null && cashOf(r.state) - cashOf(s) !== flow && s.phase === "playing") throw new Error(`money appeared or vanished: ${cashOf(r.state) - cashOf(s)} instead of ${flow}, ${JSON.stringify(r.events)}`);
    const agreed = s.agreed ?? [];
    for (const e of r.events) done.add(e.type);
    // A place only changes owner between two waiting players as the turn ends.
    const moved = r.events.findIndex((e) => e.type === "traded");
    if (moved >= 0 && action.type !== "acceptOffer") {
      done.add("traded after the turn");
      const next = r.events.findIndex((e) => e.type === "turnStarted" || e.type === "ended");
      if (next >= 0 && next < moved) throw new Error("a trade after the next turn started");
      if (!agreed.length) throw new Error("a trade nobody agreed on");
    }
    const planned = r.events.findLastIndex((e) => "planned" in e);
    if (planned >= 0) {
      done.add("planned");
      const next = r.events.findIndex((e) => e.type === "turnStarted" || e.type === "ended");
      if (next < planned) throw new Error("a plan after the next turn started");
      for (const e of r.events) if ("planned" in e && !s.plans?.some((x) => x.player === e.player && x.square === e.square)) throw new Error("a plan nobody made");
    }
    if (r.state.missedPlans?.length) done.add("missed");
    if (r.events.some((e) => e.type === "turnStarted") && r.state.plans?.some((x) => s.plans?.some((y) => y.id === x.id))) throw new Error("a plan outlived the turn");
    if (r.events.some((e) => e.type === "offerClosed" && e.outcome === "agreed")) done.add("agreed");
    if (r.events.some((e) => e.type === "turnStarted") && r.state.agreed?.some((o) => agreed.some((x) => x.id === o.id))) throw new Error("an agreed trade outlived the turn");
    s = r.state;
    check(s);
    done.add(`action ${action.type}`);
    return true;
  };
  try {
    // Up to 8 asked for: the room takes six, and the rest are refused.
    const n = 2 + Math.floor(rnd() * 7);
    for (let i = 0; i < n; i++) act(null, { type: "join", seat: `s${i}`, nickname: `P${i}`, token: C.tokens[i]!.id });
    act("s0", { type: "setSettings", turnSeconds: pick([0, 30, 90]), timeLimitMinutes: pick(TIME_LIMIT_OPTIONS), auctions: rnd() < 0.8 });
    act("s0", { type: "start" });
    // Half of the games start poor, so there are debts and bankruptcies too.
    if (seed % 2) for (const p of s.players) p.cash = 100 * Math.floor(rnd() * 15);
    // Some games hand the first player a whole colour, so building happens too with only six seats.
    if (seed % 3 === 0 && s.phase === "playing") {
      const set = C.squares.find((q) => q.kind === "district")!;
      for (const q of C.squares) if (q.kind === "district" && q.set === (set as { set: string }).set) s.properties[q.index]!.owner = s.players[0]!.id;
    }
    for (let i = 0; i < STEPS && s.phase === "playing"; i++) {
      now += rnd() < 0.02 ? 120_000 * rnd() : 4000 * rnd();
      const squares = C.squares.filter((q) => isOwnable(q)).map((q) => q.index);
      const ids = s.players.map((p) => p.id);
      const on = s.turn?.player ?? "s0";
      const actor = rnd() < 0.7 ? on : pick(ids);
      const owned = (id: string) => squares.filter((q) => s.properties[q]!.owner === id);
      const bundle = (id: string): Bundle => ({
        properties: some(rnd() < 0.95 ? owned(id) : squares, 3),
        cash: rnd() < 0.5 ? 0 : 100 * Math.floor(rnd() * (rnd() < 0.9 ? 20 : 400)),
        releaseCards: some(s.players.find((p) => p.id === id)!.releaseCards, 1),
      });
      const mine = owned(actor);
      const square = mine.length && rnd() < 0.95 ? pick(mine) : pick(squares);
      const offer = s.offers.length ? pick(s.offers) : null;
      const confirmed = rnd() < 0.97;
      const a = s.auction;
      const roll = rnd();
      if (s.opening) act(pick(ids), { type: rnd() < 0.95 ? "roll" : "rollForRest", confirmed: true });
      else if (a && roll < 0.9) {
        const who = pick(ids);
        act(who, rnd() < 0.6 ? { type: "bid", square: rnd() < 0.95 ? a.square : pick(squares), amount: (a.high?.amount ?? 0) + 100 * Math.floor(rnd() * 12) } : { type: "passAuction", square: a.square });
      } else if (roll < 0.5 && s.players.some((p) => p.debt)) {
        // Often the one who owes raises the money, or some of the debts would never be paid.
        const p = s.players.find((x) => x.debt)!;
        const places = owned(p.id);
        act(p.id, p.cash >= p.debt!.amount || !places.length ? { type: "payDebt" } : rnd() < 0.35 ? { type: "raiseForMe" } : { type: rnd() < 0.5 ? "sellBuilding" : "mortgage", square: pick(places), confirmed: true });
      } else if (roll < 0.55) act(actor, { type: pick(["roll", "roll", "buy", "buy", "decline", "endTurn", "endTurn", "payRelease", "useReleaseCard", "payDebt"] as const), confirmed } as Action);
      else if (roll < 0.63) {
        const who = rnd() < 0.95 ? pick(ids) : on;
        const theirs = owned(who);
        const back = s.plans?.length && rnd() < 0.2 ? pick(s.plans) : null;
        act(back && rnd() < 0.9 ? back.player : who, back ? { type: "takeBackPlan", plan: back.id } : { type: "plan", kind: pick(["build", "build", "sellBuilding", "mortgage", "liftMortgage"] as const), square: theirs.length ? pick(theirs) : square, confirmed });
      } else if (roll < 0.75) act(actor, { type: pick(["build", "build", "build", "sellBuilding", "mortgage", "liftMortgage", "liftMortgage"] as const), square, confirmed } as Action);
      else if (roll < 0.83) {
        const to = pick(ids);
        act(actor, { type: "offer", to, give: bundle(actor), get: bundle(to) });
      } else if (offer && roll < 0.93) {
        const who = rnd() < 0.8 ? offer.to : offer.from;
        act(who, pick<Action>([{ type: "acceptOffer", offer: offer.id, confirmed }, { type: "acceptOffer", offer: offer.id, confirmed }, { type: "declineOffer", offer: offer.id }, { type: "withdrawOffer", offer: offer.id }, { type: "counterOffer", offer: offer.id, give: bundle(offer.to), get: bundle(offer.from) }]));
      } else if (roll < 0.97) act(null, rnd() < 0.5 ? { type: "tick" } : { type: pick(["connect", "connect", "disconnect"] as const), seat: pick(ids) });
      else if (roll < 0.985) act(rnd() < 0.8 ? s.host : pick(ids), pick<Action>([{ type: "pause" }, { type: "handHost", seat: pick(ids) }, { type: "skipTurn" }, { type: "skipAuctions", confirmed }]));
      else if (rnd() < 0.15) act(actor, pick<Action>([{ type: "leave", confirmed }, { type: "remove", seat: pick(ids), confirmed }, { type: "kick", seat: pick(ids), confirmed }]));
      else act(actor, { type: "declareBankruptcy", confirmed });
      if (s.paused && rnd() < 0.5) act(s.host, { type: "resume" });
      if (rnd() < 0.02) {
        // The server slept: the game comes back from what was saved.
        const saved = JSON.stringify(s);
        s = upgradeState(JSON.parse(saved) as GameState);
        if (JSON.stringify(s) !== saved) throw new Error("a saved game came back different");
      }
    }
    // Whatever state it stopped in, someone who does nothing can't hold it up for ever.
    if (s.phase === "playing" && s.settings.turnSeconds) {
      if (s.paused) act(s.host, { type: "resume" });
      // The host was away for so long that someone else became host in that moment: now they resume.
      if (s.paused) {
        act(null, { type: "tick" });
        act(s.host, { type: "resume" });
      }
      for (const p of s.players) act(null, { type: "connect", seat: p.id });
      // The turn clock waits for someone who is here and raising money; one who does nothing walks away instead.
      for (const p of s.players) if (p.debt) act(null, { type: "disconnect", seat: p.id });
      const was = JSON.stringify([s.turn?.player, s.opening, s.auction?.square, s.players.map((p) => p.autoPlayedTurns)]);
      for (let i = 0; i < 60; i++) {
        now += 10_000;
        act(null, { type: "tick" });
      }
      if (s.phase === "playing" && JSON.stringify([s.turn?.player, s.opening, s.auction?.square, s.players.map((p) => p.autoPlayedTurns)]) === was) throw new Error("the game is stuck");
    }
  } catch (e) {
    throw new Error(`game ${seed}: ${(e as Error).message}\n${log.slice(-12).join("\n")}`, { cause: e });
  }
  return { ended: s.phase === "ended", done };
}

describe("stress", () => {
  it(`${GAMES} games of random moves keep their money, places, cards, turns and secrets in order`, { timeout: 600_000 }, () => {
    const done = new Set<string>();
    let ended = 0;
    const problems: string[] = [];
    for (let seed = 1; seed <= GAMES; seed++) {
      try {
        const r = play(seed);
        if (r.ended) ended++;
        r.done.forEach((d) => done.add(d));
      } catch (e) {
        problems.push((e as Error).message);
        if (problems.length > 4) break;
      }
    }
    expect(problems.join("\n\n")).toBe("");
    expect(ended).toBeGreaterThan(0);
    for (const must of ["auctionWon", "auctionUnsold", "traded", "built", "mortgaged", "unmortgaged", "out", "detained", "released", "autoPlayed", "hostChanged", "debtPaid", "agreed", "traded after the turn", "planned", "missed", "action takeBackPlan", "action raiseForMe"]) expect(done, must).toContain(must);
  });
});
