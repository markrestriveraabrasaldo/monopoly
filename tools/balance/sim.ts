import { apply, createGame, manilaContent as C, rentFor, type Action, type GameEvent, type GameState, type OwnableSquare, type Player } from "@mte/engine";

/** Seeded generator, so a run can be repeated exactly. */
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const GROUPS = [...C.sets.map((s) => s.id as string), "stations", "utilities"];
export const ownable = C.squares.filter((s): s is OwnableSquare => s.kind === "district" || s.kind === "transit" || s.kind === "utility");
const groupOf = new Map(ownable.map((s) => [s.index, s.kind === "district" ? s.set : s.kind === "transit" ? "stations" : "utilities"]));
export const members = (g: string): number[] => ownable.filter((s) => groupOf.get(s.index) === g).map((s) => s.index);
const MEMBERS = new Map(GROUPS.map((g) => [g, members(g)]));
const price = (i: number) => (C.squares[i] as OwnableSquare).price;
const houseCost = (g: string) => C.sets.find((s) => s.id === g)!.buildingCost;

export interface Options {
  players: number;
  seed: number;
  /** Minutes, or 0 for no limit. */
  limit: number;
  /** How long one turn takes round a real table, in seconds: a guess, so it is worth trying several. */
  turnSeconds: number;
  /** How keen the players are to trade, 0 to 1. */
  trade: number;
  /** Deal this whole group to one player before the first turn, at its normal price. */
  deal?: string;
  maxTurns?: number;
  /** Auction places nobody buys. On unless false, like in the game. */
  auctions?: boolean;
  /** Extra starting cash for each place further back in the turn order. */
  laterCash?: number;
}

export interface Report {
  winners: number[];
  order: number[];
  dealtTo: number | null;
  reason: string;
  turns: number;
  rolls: number;
  doubles: number;
  out: number;
  /** Turn of the first bankruptcy, or null. */
  firstOut: number | null;
  /** Turn when somebody first owned a whole colour, or null. */
  firstSet: number | null;
  auctions: number;
  /** What each place sold at auction went for, as a share of its price. */
  soldFor: number[];
  stops: number[];
  income: number[];
  /** The first whole colour of the game and who had it. */
  first: { group: string; seat: number } | null;
  /** Who ever owned each whole group, as seat numbers. */
  held: Record<string, number[]>;
  /** Average buildings on each colour when the game ended, when it was whole. */
  level: Record<string, number>;
}

interface Style {
  /** Cash always kept in hand. */
  floor: number;
  /** Share of the worst rent on the board that is kept in hand too. */
  caution: number;
}

/** Plays one full game with the real rules and players who buy, trade, build and raise money like people do. */
export function playGame(o: Options): Report {
  const rnd = seeded(o.seed);
  const id = (i: number) => `p${i}`;
  const no = (x: string) => Number(x.slice(1));
  let s: GameState = createGame(0);
  let now = 0;
  const r: Report = { winners: [], order: [], dealtTo: null, reason: "", turns: 0, rolls: 0, doubles: 0, out: 0, firstOut: null, firstSet: null, first: null, auctions: 0, soldFor: [], stops: C.squares.map(() => 0), income: C.squares.map(() => 0), held: {}, level: {} };
  const held = new Map<string, Set<number>>(GROUPS.map((g) => [g, new Set()]));
  let rentSquare: number | undefined;

  const see = (events: GameEvent[]) => {
    for (const e of events) {
      if (e.type === "rolled") {
        r.rolls++;
        if (e.dice[0] === e.dice[1]) r.doubles++;
      } else if (e.type === "moved") r.stops[e.to]!++;
      else if (e.type === "rentPaid") r.income[e.square]! += e.amount;
      else if (e.type === "debtPaid" && e.creditor !== "bank" && rentSquare !== undefined) r.income[rentSquare]! += e.amount;
      else if (e.type === "turnStarted") r.turns++;
      else if (e.type === "out") {
        r.out++;
        r.firstOut ??= r.turns;
      }
      if (e.type === "auctionStarted") r.auctions++;
      if (e.type === "auctionWon") r.soldFor.push(e.amount / price(e.square));
      if (e.type === "bought" || e.type === "auctionWon" || e.type === "traded" || e.type === "out")
        for (const g of GROUPS) {
          const who = whole(g);
          if (!who) continue;
          held.get(g)!.add(no(who));
          if (g !== "stations" && g !== "utilities") {
            r.firstSet ??= r.turns;
            r.first ??= { group: g, seat: no(who) };
          }
        }
    }
  };
  const act = (actor: string | null, action: Action): boolean => {
    rentSquare = actor ? s.players.find((p) => p.id === actor)?.debt?.square : undefined;
    const res = apply(s, action, { actor, now, random: rnd });
    if (!res.ok) return false;
    s = res.state;
    see(res.events);
    return true;
  };
  const me = (x: string): Player => s.players.find((p) => p.id === x)!;
  const owner = (i: number) => s.properties[i]!.owner;
  const whole = (g: string): string | null => {
    const m = MEMBERS.get(g)!;
    const w = owner(m[0]!);
    return w && m.every((i) => owner(i) === w) ? w : null;
  };
  const count = (g: string, x: string) => MEMBERS.get(g)!.filter((i) => owner(i) === x).length;
  const mine = (x: string) => ownable.map((q) => q.index).filter((i) => owner(i) === x);

  for (let i = 0; i < o.players; i++) act(null, { type: "join", seat: id(i), nickname: `Player ${i}`, token: C.tokens[i]!.id });
  act(id(0), { type: "setSettings", timeLimitMinutes: o.limit, turnSeconds: 90, auctions: o.auctions ?? true });
  act(id(0), { type: "start" });
  while (s.opening) act(s.host, { type: "rollForRest", confirmed: true });
  r.order = s.order.map(no);
  if (o.laterCash) s.order.forEach((x, i) => (me(x).cash += i * o.laterCash!));
  if (o.deal) {
    const k = Math.floor(rnd() * o.players);
    r.dealtTo = k;
    for (const i of MEMBERS.get(o.deal)!) {
      s.properties[i]!.owner = id(k);
      me(id(k)).cash -= price(i);
    }
  }
  const styles: Style[] = Array.from({ length: o.players }, () => ({ floor: 300 + rnd() * 1500, caution: 0.1 + rnd() * 0.5 }));

  const reserve = (x: string) => {
    const st = styles[no(x)]!;
    let worst = 0;
    for (const i of ownable) if (owner(i.index) && owner(i.index) !== x) worst = Math.max(worst, rentFor(s, i.index, 7));
    return st.floor + st.caution * worst;
  };

  /** Sells and mortgages the least useful things first until the debt is covered; bankrupt when that is not enough. */
  const raise = (x: string) => {
    for (let guard = 0; guard < 200; guard++) {
      const p = me(x);
      if (!p.inGame || !p.debt || s.phase !== "playing") return;
      if (p.cash >= p.debt.amount) {
        act(x, { type: "payDebt" });
        return;
      }
      const all = mine(x);
      const loose = all.filter((i) => !s.properties[i]!.mortgaged && whole(groupOf.get(i)!) !== x).sort((a, b) => price(a) - price(b));
      const built = all.filter((i) => s.properties[i]!.level > 0).sort((a, b) => price(a) - price(b) || s.properties[b]!.level - s.properties[a]!.level);
      const rest = all.filter((i) => !s.properties[i]!.mortgaged && !MEMBERS.get(groupOf.get(i)!)!.some((m) => s.properties[m]!.level > 0)).sort((a, b) => price(a) - price(b));
      const done = [...loose, ...rest.filter((i) => ["stations", "utilities"].includes(groupOf.get(i)!))].some((i) => act(x, { type: "mortgage", square: i, confirmed: true }))
        || built.some((i) => act(x, { type: "sellBuilding", square: i }))
        || rest.some((i) => act(x, { type: "mortgage", square: i, confirmed: true }));
      if (!done) {
        act(x, { type: "declareBankruptcy", confirmed: true });
        return;
      }
    }
  };

  const offer = (a: string, b: string, give: number[], get: number[], cash: number) => {
    const c = Math.round(Math.abs(cash) / 100) * 100;
    if (!act(a, { type: "offer", to: b, give: { properties: give, cash: cash > 0 ? c : 0, releaseCards: [] }, get: { properties: get, cash: cash < 0 ? c : 0, releaseCards: [] } })) return false;
    const open = s.offers.find((q) => q.from === a && q.to === b);
    return !!open && act(b, { type: "acceptOffer", offer: open.id, confirmed: true });
  };
  const free = (g: string) => !MEMBERS.get(g)!.some((i) => s.properties[i]!.level > 0);

  /** One try at a trade: swap so both get a whole group, swap to get closer, or buy the last one for a high price. */
  const trade = (x: string) => {
    const others = s.players.filter((p) => p.inGame && p.id !== x && !p.debt).map((p) => p.id);
    for (const y of others.sort(() => rnd() - 0.5)) {
      for (const g of GROUPS) {
        const m = MEMBERS.get(g)!;
        const has = count(g, x);
        const theirs = m.filter((i) => owner(i) === y);
        if (!has || !theirs.length || !free(g) || has < theirs.length) continue;
        const completes = has + theirs.length === m.length;
        for (const h of GROUPS) {
          if (h === g || !free(h)) continue;
          const hm = MEMBERS.get(h)!;
          const ours = hm.filter((i) => owner(i) === x);
          const yHas = count(h, y);
          if (!yHas || !ours.length || yHas < ours.length) continue;
          const completesToo = yHas + ours.length === hm.length;
          if (completes !== completesToo) continue;
          // People judge a swap by the prices printed on the cards.
          const total = (q: readonly number[]) => q.reduce((t, i) => t + price(i), 0);
          const cash = completes ? (total(m) - total(hm)) / 2 : total(theirs) - total(ours);
          const payer = cash > 0 ? me(x) : me(y);
          if (payer.cash - Math.abs(cash) < 500 || rnd() > 0.7) continue;
          if (offer(x, y, ours, theirs, cash)) return;
        }
        if (completes && theirs.length === 1) {
          const pay = price(theirs[0]!) * (2 + rnd() * 2);
          const poor = me(y).cash < 1500;
          if (me(x).cash - pay > 800 && rnd() < (poor ? 0.5 : 0.15) && offer(x, y, [], theirs, pay)) return;
        }
      }
    }
  };

  const manage = (x: string) => {
    if (o.trade > 0 && rnd() < o.trade) trade(x);
    const keep = reserve(x);
    for (let guard = 0; guard < 60; guard++) {
      const p = me(x);
      const lift = mine(x).filter((i) => s.properties[i]!.mortgaged).sort((a, b) => Number(whole(groupOf.get(b)!) === x) - Number(whole(groupOf.get(a)!) === x) || price(a) - price(b));
      const l = lift[0];
      if (l !== undefined && p.cash - price(l) * 0.55 > keep + (whole(groupOf.get(l)!) === x ? 0 : 2000) && act(x, { type: "liftMortgage", square: l })) continue;
      const choice = C.sets
        .filter((g) => whole(g.id) === x && p.cash - houseCost(g.id) > keep)
        .flatMap((g) => MEMBERS.get(g.id)!.map((i) => ({ i, lv: s.properties[i]!.level, g: g.id })))
        .filter((q) => q.lv < 5)
        .map((q) => {
          const sq = C.squares[q.i]!;
          return { ...q, worth: sq.kind === "district" ? (sq.rent[q.lv + 1]! - sq.rent[q.lv]!) / houseCost(q.g) : 0 };
        })
        .sort((a, b) => a.lv - b.lv || b.worth - a.worth);
      if (!choice.some((q) => act(x, { type: "build", square: q.i, confirmed: true }))) return;
    }
  };

  /** Everyone bids up to what the place is worth to them, a few hundred at a time, until nobody goes higher. */
  const bidding = () => {
    const i = s.auction!.square;
    const group = MEMBERS.get(groupOf.get(i)!)!;
    const worth = new Map(
      s.players
        .filter((p) => p.inGame && !p.debt)
        .map((p) => {
          const rest = group.filter((m) => m !== i);
          const has = rest.filter((m) => owner(m) === p.id).length;
          const completes = has === rest.length;
          const blocks = !completes && rest.every((m) => owner(m) && owner(m) === owner(rest[0]!));
          const keen = completes ? 2 + rnd() * 1.5 : blocks ? 1.2 + rnd() * 0.8 : has ? 0.9 + rnd() * 0.5 : 0.5 + rnd() * 0.6;
          return [p.id, Math.min(price(i) * keen, p.cash - reserve(p.id) * 0.4)] as const;
        }),
    );
    while (s.auction?.square === i) {
      now += 1500;
      const { high } = s.auction;
      const least = (high?.amount ?? 0) + 100;
      const keen = [...worth].filter(([x, w]) => x !== high?.seat && w >= least);
      if (!keen.length) {
        for (const x of worth.keys()) if (x !== high?.seat && s.auction?.square === i) act(x, { type: "passAuction", square: i });
        return;
      }
      const [x, w] = keen[Math.floor(rnd() * keen.length)]!;
      const raise = w - least > 1500 ? 1000 : w - least > 700 ? 500 : 100;
      if (!act(x, { type: "bid", square: i, amount: least - 100 + raise })) act(null, { type: "tick" });
    }
  };

  let seenTurn = -1;
  const cap = o.maxTurns ?? 3000;
  while (s.phase === "playing" && r.turns < cap) {
    if (s.auction) {
      bidding();
      continue;
    }
    const owing = s.players.find((p) => p.inGame && p.debt);
    if (owing) {
      raise(owing.id);
      continue;
    }
    const t = s.turn!;
    const x = t.player;
    if (r.turns !== seenTurn) {
      seenTurn = r.turns;
      // The server's clock moves in steps of up to 10 seconds, so this does too.
      if (o.limit) {
        for (let left = o.turnSeconds; left > 0 && s.phase === "playing"; left -= 10) {
          now += Math.min(10, left) * 1000;
          act(null, { type: "tick" });
        }
      }
      manage(x);
      const p = me(x);
      if (p.detention !== null) {
        const unowned = ownable.filter((q) => !owner(q.index)).length;
        if (unowned > 8 || rnd() < 0.2) {
          if (!act(x, { type: "useReleaseCard" }) && p.cash > 2000) act(x, { type: "payRelease" });
        }
      }
      continue;
    }
    if (t.pendingBuy !== null) {
      const i = t.pendingBuy;
      const g = groupOf.get(i)!;
      const p = me(x);
      const matters = MEMBERS.get(g)!.some((m) => m !== i && owner(m));
      const left = p.cash - price(i);
      const buys = left >= 0 && (left > reserve(x) * 0.6 || (matters && left > 100));
      if (!buys || !act(x, { type: "buy", confirmed: true })) act(x, { type: "decline" });
    } else if (t.rollOwed) act(x, { type: "roll" });
    else act(x, { type: "endTurn" });
  }
  r.reason = s.endReason ?? "cap";
  r.winners = s.winners.map(no);
  for (const g of GROUPS) {
    r.held[g] = [...held.get(g)!];
    if (g !== "stations" && g !== "utilities" && whole(g)) r.level[g] = MEMBERS.get(g)!.reduce((t, i) => t + s.properties[i]!.level, 0) / MEMBERS.get(g)!.length;
  }
  return r;
}

export interface Summary {
  medianTurns: number;
  withBankruptcy: number;
  auctionsPerGame: number;
  /** What a place goes for at auction, as a share of its price: the middle one. */
  soldFor: number | null;
  /** Turn when somebody first owned a whole colour: the middle game, or null when most never had one. */
  medianFirstSet: number | null;
  doubles: number;
  winsByOrder: number[];
  /** Chance to win for whoever completed the first colour of the game, by that colour. */
  winWhenFirst: Record<string, number | null>;
  timesFirst: Record<string, number>;
  winWhenHeld: Record<string, number | null>;
}

const middle = (xs: number[]): number | null => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? null;

export function summarise(reports: Report[]): Summary {
  const n = reports.length;
  const add = (f: (r: Report) => number) => reports.reduce((t, r) => t + f(r), 0);
  const share = (r: Report, seat: number) => (r.winners.includes(seat) ? 1 / r.winners.length : 0);
  const ratio = (a: number, b: number) => (b ? a / b : null);
  const first = (g: string) => reports.filter((r) => r.first?.group === g);
  return {
    medianTurns: reports.map((r) => r.turns).sort((a, b) => a - b)[Math.floor(n / 2)] ?? 0,
    withBankruptcy: add((r) => Number(r.out > 0)) / n,
    auctionsPerGame: add((r) => r.auctions) / n,
    soldFor: middle(reports.flatMap((r) => r.soldFor)),
    medianFirstSet: middle(reports.map((r) => r.firstSet ?? Infinity).filter((x) => x !== Infinity)),
    doubles: add((r) => r.doubles) / add((r) => r.rolls),
    winsByOrder: (reports[0]?.order ?? []).map((_, i) => add((r) => share(r, r.order[i]!)) / n),
    winWhenFirst: Object.fromEntries(GROUPS.map((g) => [g, ratio(first(g).reduce((t, r) => t + share(r, r.first!.seat), 0), first(g).length)])),
    timesFirst: Object.fromEntries(GROUPS.map((g) => [g, first(g).length])),
    winWhenHeld: Object.fromEntries(GROUPS.map((g) => [g, ratio(add((r) => r.held[g]!.reduce((t, k) => t + share(r, k), 0)), add((r) => r.held[g]!.length))])),
  };
}
