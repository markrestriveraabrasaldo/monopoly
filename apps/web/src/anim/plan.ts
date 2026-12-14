import { manilaContent as C, type DeckId, type GameEvent, type PublicView, type SeatId } from "@mte/engine";

/**
 * Turns public game events into timed animation steps. Pure: no timers, no DOM.
 * Everything here comes from the public view and public events, so a step can never
 * carry anything a screen is not already allowed to show.
 */

export const BOARD_SIZE = 36;
export const DETENTION_SQUARE = 9;
export const HULI_KA_SQUARE = 27;

/** Durations in milliseconds at normal speed. */
export const DUR = {
  dice: 700,
  hopMax: 180,
  hopsTotalMax: 1500,
  jump: 500,
  land: 450,
  coins: 700,
  stamp: 450,
  build: 400,
  mortgage: 400,
  card: 900,
  caught: 600,
  turn: 400,
  out: 300,
} as const;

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
  payment: { from: Party; to: Party; amount: number } | null;
}

export type Step =
  | { kind: "dice"; player: SeatId; dice: [number, number]; ms: number }
  | { kind: "hop"; player: SeatId; from: number; to: number; ms: number }
  | { kind: "jump"; player: SeatId; from: number; to: number; ms: number }
  | { kind: "land"; player: SeatId; square: number; ms: number }
  | { kind: "coins"; from: Party; to: Party; amount: number; ms: number }
  | { kind: "stamp"; square: number; owner: SeatId | null; ms: number }
  | { kind: "build"; square: number; level: number; ms: number }
  | { kind: "mortgage"; square: number; mortgaged: boolean; ms: number }
  | { kind: "card"; player: SeatId; deck: DeckId; text: string; ms: number }
  | { kind: "caught"; player: SeatId; ms: number }
  | { kind: "turn"; player: SeatId; ms: number }
  | { kind: "out"; player: SeatId; ms: number };

export type StepKind = Step["kind"];

export interface Plan {
  steps: Step[];
  /** True when an event does not match what the board shows; the board should drop its queue and show the latest state. */
  resync: boolean;
}

export type MotionLevel = "full" | "simple" | "off";

export function fromPublic(pub: PublicView, prev?: Shown): Shown {
  return { pub, landed: prev?.landed ?? null, card: prev?.card ?? null, payment: prev?.payment ?? null };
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
      return { ...s, card: null, payment: null, pub: { ...pub, turn: pub.turn ? { ...pub.turn, lastDice: step.dice } : pub.turn } };
    case "hop":
    case "jump":
      return withPlayer(step.player, (p) => ({ ...p, position: step.to }));
    case "land":
      return { ...s, landed: step.square };
    case "coins":
      return { ...s, payment: { from: step.from, to: step.to, amount: step.amount } };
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
      return { ...s, landed: null, card: null, payment: null, pub: { ...pub, turn: pub.turn ? { ...pub.turn, player: step.player, lastDice: null } : pub.turn } };
    case "out":
      return withPlayer(step.player, (p) => ({ ...p, inGame: false }));
    default: {
      const never: never = step;
      return never;
    }
  }
}

export function applySteps(s: Shown, steps: readonly Step[]): Shown {
  return steps.reduce(applyStep, s);
}

export const totalMs = (steps: readonly Step[]): number => steps.reduce((n, st) => n + st.ms, 0);

/**
 * Plans the animation for one batch of public events, starting from what the board shows.
 * `level` "simple" replaces square-by-square travel with a single jump.
 */
export function planTimeline(events: readonly GameEvent[], shown: Shown, level: MotionLevel = "full"): Plan {
  const steps: Step[] = [];
  let state = shown;
  const push = (st: Step) => {
    steps.push(st);
    state = applyStep(state, st);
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

  for (const e of events) {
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
          push({ kind: "jump", player: e.player, from, to: e.to, ms: DUR.jump });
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
        push({ kind: "coins", from: e.from, to: e.to, amount: e.amount, ms: DUR.coins });
        break;
      case "taxPaid":
        if (!isSquare(e.square) || !known(e.player)) return resync();
        push({ kind: "coins", from: e.player, to: "bank", amount: e.amount, ms: DUR.coins });
        break;
      case "paidBank":
        if (!known(e.player)) return resync();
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
        push({ kind: "build", square: e.square, level: e.level, ms: DUR.build });
        break;
      case "mortgaged":
      case "unmortgaged":
        if (!isSquare(e.square) || !state.pub.properties[e.square]) return resync();
        push({ kind: "mortgage", square: e.square, mortgaged: e.type === "mortgaged", ms: DUR.mortgage });
        break;
      case "cardDrawn":
        if (!known(e.player) || !(e.deck in C.decks)) return resync();
        push({ kind: "card", player: e.player, deck: e.deck, text: e.text, ms: DUR.card });
        break;
      case "traded":
        // Which properties moved is public; any cash in the deal is not, so no coins and no amount.
        if (!known(e.a) || !known(e.b)) return resync();
        for (const [gave, to] of [
          [e.aGave.properties, e.b],
          [e.bGave.properties, e.a],
        ] as const) {
          for (const sq of gave) {
            if (!isSquare(sq) || !state.pub.properties[sq]) return resync();
            push({ kind: "stamp", square: sq, owner: to, ms: DUR.stamp });
          }
        }
        break;
      case "turnStarted":
        if (active(e.player) === undefined) return resync();
        push({ kind: "turn", player: e.player, ms: DUR.turn });
        break;
      case "out":
        if (active(e.player) === undefined) return resync();
        push({ kind: "out", player: e.player, ms: DUR.out });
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
      case "declined":
      case "released":
      case "stayedDetained":
      case "inDebt":
      case "offerOpened":
      case "offerClosed":
      case "autoPlayed":
      case "waiting":
      case "paused":
      case "resumed":
      case "hostChanged":
      case "connected":
      case "disconnected":
      case "finalTurn":
      case "ended":
        break;
      default: {
        // A new event type fails the type check here until it is given a step or listed above.
        const unhandled: never = e;
        void unhandled;
        return resync();
      }
    }
  }
  return { steps, resync: false };
}
