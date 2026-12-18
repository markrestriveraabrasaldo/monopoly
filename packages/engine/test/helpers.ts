import { expect } from "vitest";
import { apply, createGame } from "../src/engine";
import { MAX_PLAYERS, type Action, type GameEvent, type GameState, type Reason, type SeatId } from "../src/types";

/** The square number of a named place, so tests do not depend on where it is on the board. */
export { squareIndex as place } from "../src/engine";

export const T0 = 1_000_000;

/** A random source that keeps shuffles in their original order. */
export const keepOrder = () => 0.9999;

/** Builds a random source that produces the given dice faces in order, then falls back to keepOrder. */
export function diceSeq(...faces: number[]): () => number {
  const queue = [...faces];
  return () => {
    const f = queue.shift();
    return f === undefined ? 0.9999 : (f - 1) / 6 + 0.01;
  };
}

export class Game {
  state: GameState;
  now = T0;
  events: GameEvent[] = [];
  constructor(state?: GameState) {
    this.state = state ?? createGame(T0);
  }
  /** The host rolls for everyone left until the opening roll settles (all ties keep join order with keepOrder). */
  finishOpening(random: () => number = keepOrder): GameEvent[] {
    const all: GameEvent[] = [];
    while (this.state.opening) all.push(...this.do(this.state.host, { type: "rollForRest", confirmed: true }, random));
    return all;
  }
  do(actor: SeatId | null, action: Action, random: () => number = keepOrder): GameEvent[] {
    const r = apply(this.state, action, { actor, now: this.now, random });
    if (!r.ok) throw new Error(`refused ${action.type} by ${actor}: ${r.reason}`);
    this.state = r.state;
    this.events = r.events;
    return r.events;
  }
  refuse(actor: SeatId | null, action: Action, reason?: Reason, random: () => number = keepOrder): void {
    const before = JSON.stringify(this.state);
    const r = apply(this.state, action, { actor, now: this.now, random });
    expect(r.ok, `expected ${action.type} by ${actor} to be refused`).toBe(false);
    if (!r.ok && reason) expect(r.reason).toBe(reason);
    expect(JSON.stringify(this.state)).toBe(before);
  }
  /** Rolls specific dice for the current player. */
  roll(a: number, b: number): GameEvent[] {
    return this.do(this.turnPlayer, { type: "roll" }, diceSeq(a, b));
  }
  /** Rolls specific dice for the current player from wherever makes them stop on this square. */
  rollTo(square: number, a = 3, b = 4): GameEvent[] {
    this.setPos(this.turnPlayer, square - a - b);
    return this.roll(a, b);
  }
  /** Advances time in 10 s server ticks. */
  tick(ms: number): void {
    let left = ms;
    while (left > 0) {
      const step = Math.min(10_000, left);
      this.now += step;
      left -= step;
      this.do(null, { type: "tick" });
    }
  }
  p(id: SeatId) {
    const p = this.state.players.find((x) => x.id === id);
    if (!p) throw new Error(`no player ${id}`);
    return p;
  }
  prop(i: number) {
    return this.state.properties[i]!;
  }
  get turnPlayer(): SeatId {
    return this.state.turn!.player;
  }
  give(id: SeatId, ...squares: number[]): void {
    for (const i of squares) this.state.properties[i]!.owner = id;
  }
  setPos(id: SeatId, pos: number): void {
    this.p(id).position = pos;
  }
}

export const TOKENS = ["jeepney", "tricycle", "bangka", "kalesa", "pedicab", "bus", "taxi", "habal"];
export const NAMES = ["Ana", "Ben", "Carla", "Dodong", "Ella", "Fe", "Gabo", "Hana", "Ivan"];

export function lobby(n: number): Game {
  const g = new Game();
  for (let i = 0; i < Math.min(n, MAX_PLAYERS); i++) g.do(null, { type: "join", seat: `p${i + 1}`, nickname: NAMES[i]!, token: TOKENS[i % TOKENS.length]! });
  // More than six: a room saved before the limit was six, so its players are put in as they were then.
  for (let i = MAX_PLAYERS; i < n; i++) {
    const like = g.state.players[1]!;
    g.state.players.push({ ...JSON.parse(JSON.stringify(like)), id: `p${i + 1}`, nickname: NAMES[i]!, token: TOKENS[i % TOKENS.length]!, joinOrder: i });
  }
  return g;
}

/** A started game whose turn order is p1, p2, ... and whose decks are in content order. Without auctions unless asked. */
export function started(n = 3, settings?: { turnSeconds?: number; timeLimitMinutes?: number; auctions?: boolean }): Game {
  const g = lobby(n);
  g.do("p1", { type: "setSettings", auctions: false, ...settings });
  g.do("p1", { type: "start" });
  g.finishOpening();
  return g;
}

export function types(events: GameEvent[]): string[] {
  return events.map((e) => e.type);
}
