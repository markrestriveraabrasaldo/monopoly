import { AUCTION_START_MS, movesExtraMs, TRADE_SCENES_MAX, manilaContent as C, type DeckId, type GameEvent, type OwedNote, type PublicView, type SeatId } from "@mte/engine";
import type { Move } from "../lib/plans";

/**
 * Turns public game events into timed animation steps. Pure: no timers, no DOM.
 * Everything here comes from the public view and public events, so a step can never
 * carry anything a screen is not already allowed to show.
 */

export const BOARD_SIZE = C.squares.length;
export const DETENTION_SQUARE = C.squares.findIndex((s) => s.kind === "detention");
export const HULI_KA_SQUARE = C.squares.findIndex((s) => s.kind === "goToDetention");

/** Durations in milliseconds at normal speed. */
export const DUR = {
  dice: 700,
  hopMax: 180,
  hopsTotalMax: 1500,
  jump: 500,
  /** A whole walk in one go, at Simple: a start, then this much a square, up to a limit. */
  driveStart: 350,
  driveEach: 80,
  driveMax: 1200,
  land: 450,
  coins: 700,
  stamp: 450,
  build: 400,
  mortgage: 400,
  card: 900,
  caught: 600,
  turn: 400,
  out: 300,
  /** The big moments, at Full. Simple keeps their words and state changes, and a little confetti for the winner. */
  celebrate: 13500,
  celebrateSimple: 7000,
  bankruptSimple: 2200,
  /** A bankruptcy that ends the game shows at least its strip before the celebration. */
  bankruptBeforeEnd: 1500,
  /** One that is followed by an auction: long enough to read who went out and why. */
  bankruptBeforeAuction: 4000,
  auction: 500,
  bid: 350,
  /** Who won an auction and for how much, or that nobody wanted the place. */
  sold: 2800,
  trade: 4800,
  /** What up to four waiting players built, sold or mortgaged; each one more adds a little. */
  moves: 4800,
  tradeSimple: 1800,
  /** A full colour: its signs light up one by one, with what it means. */
  fullColour: 2000,
  /** Out of Presinto with a roll: the sign stays up while the vehicle drives off. */
  freedRolling: 550,
  freed: 1600,
  stayed: 2000,
  notSold: 900,
  finalTurn: 3000,
} as const;

/** How many coins fly for a payment: more for bigger amounts, 6 to 16. */
export function coinCount(amount: number): number {
  if (!(amount > 0)) return 6;
  return Math.max(6, Math.min(16, Math.round(4 + amount / 150)));
}

/** The gap between two badges flipping when a bankrupt player's properties change hands: quicker when there are many. */
export const bankruptFlipMs = (properties: number): number => Math.min(450, 2700 / Math.max(1, properties));

/** The whole bankruptcy: the tow (5.9 s), the badges, then the stamp and the placard's slide to the bottom. */
export const bankruptMs = (properties: number): number => Math.round(5900 + properties * bankruptFlipMs(properties) + 2700);

/** A big moment counts this much toward how far behind the board is, so it is not skipped for being long. */
export const MOMENT_WEIGHT_MS = 1500;

type Gave = { properties: number[]; releaseCards: number; cash: boolean };
export type Deal = { a: SeatId; b: SeatId; aGave: Gave; bGave: Gave; fees: { player: SeatId; amount: number }[] };

/** The longest an ordinary turn (roll, move, land, one payment or purchase) may take. */
export const ORDINARY_TURN_BUDGET_MS = 4000;

export type Party = SeatId | "bank";

/** What the board draws: the public view plus what the centre stage is showing. */
export interface Shown {
  pub: PublicView;
  /** The square the current player last landed on, shown as the big centre sign. */
  landed: number | null;
  /** The last card drawn, while it is the newest thing that happened. */
  card: { deck: DeckId; text: string } | null;
  /** The last public payment: who paid whom and how much. Never a balance. */
  payment: { from: Party; to: Party; amount: number; square?: number; each?: Each; why?: string } | null;
  /** How an auction has just ended, while its result plays. */
  sold: { square: number; player: SeatId | null; amount: number } | null;
  /** Something worth a sign of its own: a full colour, Presinto, a place nobody bought, or the final turn. */
  note: Note | null;
  /** The big moment playing right now (a bankruptcy, a trade or the winner); gone once the queue settles. */
  moment: MomentStep | null;
}

export type Note =
  | { kind: "fullColour"; player: SeatId; set: string; squares: number[]; mortgaged: number[]; ms: number; between?: boolean }
  | { kind: "freed"; player: SeatId; how: "doubles" | "fee" | "card" | "forced"; ms: number }
  | { kind: "stayed"; player: SeatId; tries: number | null; ms: number }
  | { kind: "notSold"; player: SeatId; square: number; ms: number }
  | { kind: "finalTurn"; ms: number };

/** A payment between one player and several: `side` says which end they are on, and `all` that it is everyone else. */
export interface Each {
  side: "from" | "to";
  ids: SeatId[];
  all: boolean;
}

export type Step =
  | Note
  | { kind: "dice"; player: SeatId; dice: [number, number]; ms: number }
  | { kind: "hop"; player: SeatId; from: number; to: number; ms: number }
  /** Straight to a square, or past `steps` squares on the way to it (negative is backwards). */
  | { kind: "jump"; player: SeatId; from: number; to: number; steps?: number; ms: number }
  | { kind: "land"; player: SeatId; square: number; ms: number }
  | { kind: "coins"; from: Party; to: Party; amount: number; ms: number; square?: number; each?: Each; /** What the amount is, when it is not plain rent. */ why?: string }
  | { kind: "stamp"; square: number; owner: SeatId | null; ms: number }
  | { kind: "build"; square: number; level: number; ms: number }
  | { kind: "mortgage"; square: number; mortgaged: boolean; ms: number }
  | { kind: "card"; player: SeatId; deck: DeckId; text: string; ms: number }
  | { kind: "caught"; player: SeatId; ms: number }
  | { kind: "turn"; player: SeatId; ms: number }
  | { kind: "out"; player: SeatId; ms: number }
  | {
      kind: "bankrupt";
      player: SeatId;
      creditor: Party;
      properties: number[];
      owed: OwedNote | null;
      couldRaise?: boolean;
      /** True when this bankruptcy ends the game: only the strip shows, then the celebration. */
      short: boolean;
      /** Their places are auctioned next. */
      auctioned?: boolean;
      ms: number;
    }
  /** `between`: agreed by two waiting players, and shown after the turn. The next turn's clock waits for it. */
  | ({ kind: "trade"; ms: number; between?: boolean } & Deal)
  /** The rest of them, when there are more than three. */
  | { kind: "tradeList"; deals: Deal[]; ms: number; between: true }
  /** What waiting players had planned, shown together after the turn and after any trades. */
  | { kind: "moves"; by: { player: SeatId; did: Move[] }[]; ms: number; between: true }
  | { kind: "auction"; auction: NonNullable<PublicView["auction"]>; ms: number }
  | { kind: "bid"; player: SeatId; amount: number; ms: number }
  | { kind: "sold"; square: number; player: SeatId | null; amount: number; ms: number }
  | { kind: "celebrate"; winners: SeatId[]; reason: "lastStanding" | "timeLimit"; ms: number };

/** The steps that are big moments rather than ordinary motion. */
export const isMoment = (st: Step): boolean => st.kind === "celebrate" || st.kind === "bankrupt" || st.kind === "trade" || st.kind === "tradeList" || st.kind === "moves";

/** A step of the trades and plans shown between two turns. */
export const isBetween = (st: Step): boolean => "between" in st && st.between === true;

/** With motion off only the trades between turns still take their time, so everyone can read them. */
export const onlyScenes = (steps: readonly Step[]): Step[] => steps.map((st) => (isBetween(st) ? st : { ...st, ms: 0 }));

/** How long the queue counts as, for catching up: big moments count at most MOMENT_WEIGHT_MS each, and the game itself waits for the trades between turns. */
export const behindMs = (steps: readonly Step[]): number => steps.reduce((n, st) => n + (isBetween(st) ? 0 : isMoment(st) ? Math.min(st.ms, MOMENT_WEIGHT_MS) : st.ms), 0);

/**
 * The winner celebration goes first: everything queued before it is cut to its end state, except a
 * bankruptcy, which keeps its strip on screen for a moment so everyone sees who went out, and the trades
 * between turns, which can decide who wins.
 */
export function prioritize(steps: readonly Step[]): Step[] {
  const at = steps.findIndex((st) => st.kind === "celebrate");
  if (at < 0) return [...steps];
  // A sign about playing on means nothing any more.
  return steps.filter((st) => st.kind !== "fullColour" && st.kind !== "notSold" && st.kind !== "finalTurn").map((st, i, left) => {
    if (i >= left.findIndex((x) => x.kind === "celebrate")) return st;
    if (isBetween(st)) return st;
    if (st.kind === "bankrupt") return { ...st, short: true, ms: Math.min(st.ms, DUR.bankruptBeforeEnd) };
    return { ...st, ms: 0 };
  });
}

export type StepKind = Step["kind"];
export type MomentStep = Extract<Step, { kind: "celebrate" | "bankrupt" | "trade" | "tradeList" | "moves" }>;

export interface Plan {
  steps: Step[];
  /** True when an event does not match what the board shows; the board should drop its queue and show the latest state. */
  resync: boolean;
}

export type MotionLevel = "full" | "simple" | "off";

export const isNote = (st: Step): st is Note => st.kind === "fullColour" || st.kind === "freed" || st.kind === "stayed" || st.kind === "notSold" || st.kind === "finalTurn";

/** Signs that lie over the board go when their step ends. The others stay in the middle until something else happens. */
const staysUp = (n: Note | null | undefined, pub: PublicView): Note | null =>
  n && "player" in n && n.kind !== "fullColour" && pub.phase === "playing" && pub.turn?.player === n.player ? n : null;

/** The colours a player came to own in full between two states of the board. */
export function completed(before: PublicView["properties"], after: PublicView["properties"]): { player: SeatId; set: string; squares: number[]; mortgaged: number[] }[] {
  const whole = (props: PublicView["properties"], squares: number[]) => {
    const owner = props[squares[0]!]?.owner ?? null;
    return owner && squares.every((i) => props[i]?.owner === owner) ? owner : null;
  };
  return C.sets.flatMap(({ id }) => {
    const squares = C.squares.filter((q) => q.kind === "district" && q.set === id).map((q) => q.index);
    const player = whole(after, squares);
    return player && player !== whole(before, squares) ? [{ player, set: id, squares, mortgaged: squares.filter((i) => after[i]!.mortgaged) }] : [];
  });
}

export function fromPublic(pub: PublicView, prev?: Shown): Shown {
  return { pub, landed: prev?.landed ?? null, card: prev?.card ?? null, payment: prev?.payment ?? null, sold: null, note: staysUp(prev?.note, pub), moment: null };
}

const isSquare = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < BOARD_SIZE;
const mod = (n: number) => ((n % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;

/** Applies one step's change to what the board shows. Never mutates its input. */
export function applyStep(s: Shown, step: Step): Shown {
  const pub = s.pub;
  const withPlayer = (id: SeatId, f: (p: PublicView["players"][number]) => PublicView["players"][number]): Shown => ({
    ...s,
    pub: { ...pub, players: pub.players.map((p) => (p.id === id ? f(p) : p)) },
  });
  const withProperty = (i: number, f: (p: NonNullable<PublicView["properties"][number]>) => NonNullable<PublicView["properties"][number]>): Shown => {
    const prop = pub.properties[i];
    if (!prop) return s;
    return { ...s, pub: { ...pub, properties: { ...pub.properties, [i]: f(prop) } } };
  };
  switch (step.kind) {
    case "dice":
      return { ...s, card: null, payment: null, sold: null, note: null, moment: null, pub: { ...pub, turn: pub.turn ? { ...pub.turn, lastDice: step.dice } : pub.turn } };
    case "hop":
    case "jump":
      return withPlayer(step.player, (p) => ({ ...p, position: step.to }));
    case "land":
      return { ...s, landed: step.square, note: null };
    case "coins":
      return { ...s, payment: { from: step.from, to: step.to, amount: step.amount, ...(step.square !== undefined ? { square: step.square } : {}), ...(step.each ? { each: step.each } : {}), ...(step.why ? { why: step.why } : {}) } };
    case "stamp":
      return withProperty(step.square, (p) => ({ ...p, owner: step.owner }));
    case "build":
      return withProperty(step.square, (p) => ({ ...p, level: step.level }));
    case "mortgage":
      return withProperty(step.square, (p) => ({ ...p, mortgaged: step.mortgaged }));
    case "card":
      return { ...s, card: { deck: step.deck, text: step.text } };
    case "caught":
      return withPlayer(step.player, (p) => ({ ...p, detained: true }));
    case "turn":
      return { ...s, landed: null, card: null, payment: null, sold: null, note: null, moment: null, pub: { ...pub, turn: pub.turn ? { ...pub.turn, player: step.player, lastDice: null } : pub.turn } };
    case "out":
      return withPlayer(step.player, (p) => ({ ...p, inGame: false }));
    case "bankrupt": {
      const props = { ...pub.properties };
      for (const i of step.properties) {
        const prop = props[i];
        if (!prop) continue;
        props[i] = step.creditor === "bank" ? { owner: null, level: 0, mortgaged: false } : { ...prop, owner: step.creditor, level: 0 };
      }
      return { ...s, moment: step, pub: { ...pub, properties: props, players: pub.players.map((p) => (p.id === step.player ? { ...p, inGame: false, debt: null, outReason: "bankrupt" as const } : p)) } };
    }
    case "trade":
    case "tradeList": {
      const props = { ...pub.properties };
      for (const d of step.kind === "trade" ? [step] : step.deals)
        for (const [list, to] of [
          [d.aGave.properties, d.b],
          [d.bGave.properties, d.a],
        ] as const)
          for (const i of list) if (props[i]) props[i] = { ...props[i]!, owner: to };
      return { ...s, note: null, moment: step, pub: { ...pub, properties: props } };
    }
    case "moves": {
      const props = { ...pub.properties };
      for (const m of step.by.flatMap((x) => x.did)) if (props[m.square]) props[m.square] = { ...props[m.square]!, ...(m.level === undefined ? { mortgaged: m.type === "mortgaged" } : { level: m.level }) };
      return { ...s, note: null, moment: step, pub: { ...pub, properties: props } };
    }
    case "auction":
      return { ...s, sold: null, note: null, moment: null, pub: { ...pub, auction: step.auction } };
    case "bid":
      return pub.auction ? { ...s, pub: { ...pub, auction: { ...pub.auction, high: { seat: step.player, amount: step.amount }, lost: null } } } : s;
    case "sold": {
      const next = { ...s, sold: { square: step.square, player: step.player, amount: step.amount }, pub: { ...pub, auction: null } };
      const prop = pub.properties[step.square];
      return prop && step.player ? { ...next, pub: { ...next.pub, properties: { ...pub.properties, [step.square]: { ...prop, owner: step.player } } } } : next;
    }
    case "fullColour":
    case "freed":
    case "stayed":
    case "notSold":
    case "finalTurn": {
      const next = { ...s, sold: null, moment: null, note: step };
      // They stand in Presinto until they drive off; the sign takes the place of the last square's.
      if (step.kind === "freed") return { ...next, landed: null, pub: { ...pub, players: pub.players.map((p) => (p.id === step.player ? { ...p, detained: false, detentionTries: null } : p)) } };
      return step.kind === "stayed" ? { ...next, landed: null } : next;
    }
    case "celebrate":
      return { ...s, note: null, moment: step };
    default: {
      const never: never = step;
      return never;
    }
  }
}

/**
 * What the board shows while a bankruptcy, a trade or the plans between turns play: its words, with the result drawn only as far
 * as the motion has got (the squares whose badge has flipped, and whether the player's placard is out).
 */
export function duringMoment(s: Shown, step: Step, done: { squares: ReadonlySet<number>; out: boolean }): Shown {
  if ((step.kind !== "bankrupt" && step.kind !== "trade" && step.kind !== "tradeList" && step.kind !== "moves") || (step.kind === "bankrupt" && step.short)) return applyStep(s, step);
  const after = applyStep(s, step);
  const properties = { ...s.pub.properties };
  for (const i of done.squares) if (after.pub.properties[i]) properties[i] = after.pub.properties[i]!;
  return { ...after, pub: { ...after.pub, properties, players: done.out ? after.pub.players : s.pub.players } };
}

export function applySteps(s: Shown, steps: readonly Step[]): Shown {
  return steps.reduce(applyStep, s);
}

export const totalMs = (steps: readonly Step[]): number => steps.reduce((n, st) => n + st.ms, 0);

/** More than three trades between turns: two get their own scene and the rest share a list, so nobody waits long. */
function listed(steps: Step[]): Step[] {
  const all = steps.filter((st) => st.kind === "trade" && isBetween(st)) as Extract<Step, { kind: "trade" }>[];
  if (all.length <= TRADE_SCENES_MAX) return steps;
  const rest = all.slice(TRADE_SCENES_MAX - 1);
  const list: Step = { kind: "tradeList", deals: rest.map(({ a, b, aGave, bGave, fees }) => ({ a, b, aGave, bGave, fees })), ms: DUR.trade, between: true };
  const own = steps.filter((st) => !(rest as Step[]).includes(st));
  const at = steps.indexOf(rest[0]!);
  return [...own.slice(0, at), list, ...own.slice(at)];
}

/**
 * Plans the animation for one batch of public events, starting from what the board shows.
 * `level` "simple" replaces square-by-square travel with one drive along the squares.
 */
export function planTimeline(events: readonly GameEvent[], shown: Shown, level: MotionLevel = "full"): Plan {
  const steps: Step[] = [];
  let state = shown;
  const push = (st: Step) => {
    const before = state.pub.properties;
    steps.push(st);
    state = applyStep(state, st);
    // Whatever made the colour whole (a purchase, a trade, an auction or a bankruptcy), it is shown right after it.
    if (st.kind === "stamp" || st.kind === "trade" || st.kind === "sold" || st.kind === "bankrupt")
      for (const c of completed(before, state.pub.properties)) {
        const note: Note = { kind: "fullColour", ...c, ms: DUR.fullColour, ...(isBetween(st) ? { between: true } : {}) };
        steps.push(note);
        state = applyStep(state, note);
      }
  };
  const resync = (): Plan => ({ steps: [], resync: true });
  const find = (id: SeatId) => state.pub.players.find((p) => p.id === id);
  /** Undefined: unknown player (resync). False: known but out of the game (skip). */
  const active = (id: SeatId): boolean | undefined => {
    const p = find(id);
    return p ? p.inGame : undefined;
  };
  const known = (id: Party) => id === "bank" || find(id) !== undefined;
  /** A Kilometer Zero payout arrives before the move that earned it; it is shown once the token has passed. */
  const pendingPayout = new Map<SeatId, number>();

  /** All plans that happened as the turn ended go in one sign. False when they don't match the board. */
  const plansShown = (): boolean => {
    if (steps.some((st) => st.kind === "moves")) return true;
    const by: { player: SeatId; did: Move[] }[] = [];
    for (const e of events) {
      if (!("planned" in e) || !e.planned) continue;
      if (!known(e.player) || !isSquare(e.square) || !state.pub.properties[e.square]) return false;
      const move: Move = { type: e.type, square: e.square, ...("level" in e ? { level: e.level } : {}) };
      const mine = by.find((x) => x.player === e.player);
      if (mine) mine.did.push(move);
      else by.push({ player: e.player, did: [move] });
    }
    push({ kind: "moves", by, ms: DUR.moves + movesExtraMs(by.length), between: true });
    return true;
  };

  const turnOver = events.findLastIndex((e) => e.type === "turnStarted" || e.type === "ended");
  for (const [at, e] of events.entries()) {
    switch (e.type) {
      case "rolled": {
        const a = active(e.player);
        if (a === undefined) return resync();
        if (!a) break;
        push({ kind: "dice", player: e.player, dice: e.dice, ms: DUR.dice });
        break;
      }
      case "passedStart": {
        const a = active(e.player);
        if (a === undefined) return resync();
        if (a) pendingPayout.set(e.player, e.amount);
        break;
      }
      case "moved": {
        if (!isSquare(e.to)) return resync();
        const a = active(e.player);
        if (a === undefined) return resync();
        if (!a) break;
        const from = find(e.player)!.position;
        const steps = typeof e.steps === "number" && Number.isInteger(e.steps) ? e.steps : mod(e.to - from);
        if (mod(from + steps) !== e.to) return resync();
        const n = Math.abs(steps);
        if (n === 0) {
          // stays put
        } else if (level === "simple") {
          push({ kind: "jump", player: e.player, from, to: e.to, steps, ms: Math.min(DUR.driveMax, DUR.driveStart + n * DUR.driveEach) });
        } else {
          const dir = Math.sign(steps);
          const each = Math.min(DUR.hopMax, Math.floor(DUR.hopsTotalMax / n));
          for (let k = 1; k <= n; k++) push({ kind: "hop", player: e.player, from: mod(from + dir * (k - 1)), to: mod(from + dir * k), ms: each });
        }
        const payout = pendingPayout.get(e.player);
        if (payout !== undefined) {
          pendingPayout.delete(e.player);
          push({ kind: "coins", from: "bank", to: e.player, amount: payout, ms: DUR.coins });
        }
        if (e.to !== HULI_KA_SQUARE) push({ kind: "land", player: e.player, square: e.to, ms: DUR.land });
        break;
      }
      case "detained": {
        const a = active(e.player);
        if (a === undefined) return resync();
        if (!a) break;
        const from = find(e.player)!.position;
        push({ kind: "caught", player: e.player, ms: DUR.caught });
        if (from !== DETENTION_SQUARE) push({ kind: "jump", player: e.player, from, to: DETENTION_SQUARE, ms: DUR.jump });
        break;
      }
      case "rentPaid":
        if (!isSquare(e.square) || !known(e.from) || !known(e.to)) return resync();
        push({ kind: "coins", from: e.from, to: e.to, amount: e.amount, ms: DUR.coins, square: e.square, ...(e.double ? { why: "Double rent" } : e.times ? { why: `${e.times} × dice` } : {}) });
        break;
      case "fromEach":
      case "toEach": {
        const one = e.others[0];
        if (!known(e.player) || !one || !e.others.every(known)) return resync();
        const side = e.type === "fromEach" ? "from" : "to";
        const all = state.pub.players.every((p) => !p.inGame || p.id === e.player || e.others.includes(p.id));
        push({ kind: "coins", from: side === "from" ? one : e.player, to: side === "from" ? e.player : one, amount: e.amount, ms: DUR.coins, each: { side, ids: e.others, all } });
        break;
      }
      case "taxPaid":
        if (!isSquare(e.square) || !known(e.player)) return resync();
        push({ kind: "coins", from: e.player, to: "bank", amount: e.amount, ms: DUR.coins });
        break;
      case "paidBank":
        if (!known(e.player)) return resync();
        // A trade's fee is explained inside the trade moment.
        if (e.reason === "tradeFee") {
          const t = [...steps].reverse().find((st) => st.kind === "trade");
          if (t && t.kind === "trade") {
            t.fees.push({ player: e.player, amount: e.amount });
            break;
          }
        }
        push({ kind: "coins", from: e.player, to: "bank", amount: e.amount, ms: DUR.coins });
        break;
      case "gotFromBank":
        if (!known(e.player)) return resync();
        push({ kind: "coins", from: "bank", to: e.player, amount: e.amount, ms: DUR.coins });
        break;
      case "debtPaid":
        if (!known(e.player) || !known(e.creditor)) return resync();
        push({ kind: "coins", from: e.player, to: e.creditor, amount: e.amount, ms: DUR.coins });
        break;
      case "bought":
        if (!isSquare(e.square) || !state.pub.properties[e.square]) return resync();
        if (active(e.player) === undefined) return resync();
        push({ kind: "stamp", square: e.square, owner: e.player, ms: DUR.stamp });
        break;
      case "built":
      case "soldBuilding":
        if (!isSquare(e.square) || !state.pub.properties[e.square]) return resync();
        if (e.planned) {
          if (!plansShown()) return resync();
          break;
        }
        push({ kind: "build", square: e.square, level: e.level, ms: DUR.build });
        break;
      case "mortgaged":
      case "unmortgaged":
        if (!isSquare(e.square) || !state.pub.properties[e.square]) return resync();
        if (e.planned) {
          if (!plansShown()) return resync();
          break;
        }
        push({ kind: "mortgage", square: e.square, mortgaged: e.type === "mortgaged", ms: DUR.mortgage });
        break;
      case "cardDrawn":
        if (!known(e.player) || !(e.deck in C.decks)) return resync();
        push({ kind: "card", player: e.player, deck: e.deck, text: e.text, ms: DUR.card });
        break;
      case "traded":
        // Which properties moved, and whether cash was included, is public; the cash amount is not.
        if (!known(e.a) || !known(e.b)) return resync();
        for (const sq of [...e.aGave.properties, ...e.bGave.properties]) if (!isSquare(sq) || !state.pub.properties[sq]) return resync();
        push({
          kind: "trade",
          a: e.a,
          b: e.b,
          aGave: { properties: [...e.aGave.properties], releaseCards: e.aGave.releaseCards, cash: !!e.aGave.cash },
          bGave: { properties: [...e.bGave.properties], releaseCards: e.bGave.releaseCards, cash: !!e.bGave.cash },
          fees: [],
          ...(at < turnOver ? { ms: DUR.trade, between: true } : { ms: level === "simple" ? DUR.tradeSimple : DUR.trade }),
        });
        break;
      case "turnStarted":
        if (active(e.player) === undefined) return resync();
        push({ kind: "turn", player: e.player, ms: DUR.turn });
        break;
      case "out": {
        if (active(e.player) === undefined) return resync();
        if (e.reason !== "bankrupt") {
          push({ kind: "out", player: e.player, ms: DUR.out });
          break;
        }
        const creditor: Party = e.creditor ?? "bank";
        if (!known(creditor)) return resync();
        const properties = Array.isArray(e.properties) ? e.properties.filter((i) => isSquare(i) && state.pub.properties[i]) : [];
        push({ kind: "bankrupt", player: e.player, creditor, properties, owed: e.owed ?? null, couldRaise: e.couldRaise, short: false, ms: level === "simple" ? DUR.bankruptSimple : bankruptMs(properties.length) });
        break;
      }
      case "auctionStarted": {
        if (!isSquare(e.square) || !state.pub.properties[e.square] || !known(e.from)) return resync();
        // Its clock is already running, so a bankruptcy just before it keeps only its words.
        const out = steps.at(-1);
        if (out?.kind === "fullColour") steps[steps.length - 1] = { ...out, ms: DUR.fullColour / 2 };
        if (out?.kind === "bankrupt") steps[steps.length - 1] = { ...out, short: true, auctioned: true, ms: Math.min(out.ms, DUR.bankruptBeforeAuction) };
        push({ kind: "auction", auction: { square: e.square, why: e.why, from: e.from, number: e.number, of: e.of, queue: [], high: null, passed: [], lost: null, endsInMs: AUCTION_START_MS }, ms: DUR.auction });
        break;
      }
      case "bid":
        if (!known(e.player)) return resync();
        push({ kind: "bid", player: e.player, amount: e.amount, ms: DUR.bid });
        break;
      case "auctionWon":
        if (!isSquare(e.square) || !known(e.player)) return resync();
        push({ kind: "sold", square: e.square, player: e.player, amount: e.amount, ms: DUR.sold });
        break;
      case "auctionUnsold":
        if (!isSquare(e.square)) return resync();
        push({ kind: "sold", square: e.square, player: null, amount: 0, ms: DUR.sold });
        break;
      case "ended":
        if (e.reason === "newGame") break;
        for (const w of e.winners) if (!known(w)) return resync();
        push({ kind: "celebrate", winners: [...e.winners], reason: e.reason, ms: level === "simple" ? DUR.celebrateSimple : DUR.celebrate });
        break;
      case "released": {
        const a = active(e.player);
        if (a === undefined) return resync();
        if (a) push({ kind: "freed", player: e.player, how: e.how, ms: e.how === "doubles" || e.how === "forced" ? DUR.freedRolling : DUR.freed });
        break;
      }
      case "stayedDetained": {
        const a = active(e.player);
        if (a === undefined) return resync();
        if (a) push({ kind: "stayed", player: e.player, tries: e.tries ?? null, ms: DUR.stayed });
        break;
      }
      case "declined":
        if (!isSquare(e.square) || !known(e.player)) return resync();
        // With auctions on, what happens to the place is still to come.
        if (!events.some((x) => x.type === "auctionStarted")) push({ kind: "notSold", player: e.player, square: e.square, ms: DUR.notSold });
        break;
      case "finalTurn":
        // An auction's clock is running; its own screen says that this is the final turn.
        if (!state.pub.auction) push({ kind: "finalTurn", ms: DUR.finalTurn });
        break;
      // Shown straight from the latest public state once the queue is done: no motion of their own.
      case "joined":
      case "renamed":
      case "kicked":
      case "settingsChanged":
      case "started":
      case "openingBegan":
      case "openingRolled":
      case "openingTied":
      case "inDebt":
      case "debtDropped":
      case "offerOpened":
      case "offerClosed":
      case "autoPlayed":
      case "waiting":
      case "paused":
      case "resumed":
      case "hostChanged":
      case "connected":
      case "disconnected":
      case "auctionPassed":
      case "auctionRestarted":
      case "auctionsSkipped":
        break;
      default: {
        // A new event type fails the type check here until it is given a step or listed above.
        const unhandled: never = e;
        void unhandled;
        return resync();
      }
    }
  }
  return { steps: prioritize(listed(steps)), resync: false };
}
