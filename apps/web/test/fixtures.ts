import { apply, createGame, MAX_PLAYERS, privateView, publicView, squareIndex as place, type Action, type GameEvent, type GameState, type PrivateView, type PublicView } from "@mte/engine";
import { vi } from "vitest";
import type { Ack } from "../src/lib/net";

/** The square number of a named place, so tests do not depend on where it is on the board. */
export { place };

export const keepOrder = () => 0.9999;
export function dice(...faces: number[]): () => number {
  const q = [...faces];
  return () => {
    const f = q.shift();
    return f === undefined ? 0.9999 : (f - 1) / 6 + 0.01;
  };
}

/** A real engine game, so the views under test are the ones the server would send. */
export class Fixture {
  state: GameState = createGame(1_000);
  now = 1_000;
  /** Events from the last action. */
  events: GameEvent[] = [];
  do(actor: string | null, action: Action, random: () => number = keepOrder): this {
    const r = apply(this.state, action, { actor, now: this.now, random });
    if (!r.ok) throw new Error(`refused ${action.type}: ${r.reason}`);
    this.state = r.state;
    this.events = r.events;
    return this;
  }
  /** Puts a player 7 squares (or a + b) before this place and rolls, so they stop on it. */
  rollTo(seat: string, name: string, a = 3, b = 4): this {
    this.standBefore(seat, name, a + b);
    return this.do(seat, { type: "roll" }, dice(a, b));
  }
  standBefore(seat: string, name: string, steps = 7): this {
    this.player(seat).position = place(name) - steps;
    return this;
  }
  /** The host rolls for everyone left until who goes first is settled (with keepOrder, ties keep join order). */
  finishOpening(random: () => number = keepOrder): this {
    while (this.state.opening) this.do(this.state.host, { type: "rollForRest", confirmed: true }, random);
    return this;
  }
  pub(): PublicView {
    return publicView(this.state);
  }
  priv(seat: string): PrivateView {
    return privateView(this.state, seat)!;
  }
  player(id: string) {
    return this.state.players.find((p) => p.id === id)!;
  }
}

export function lobby(n = 3): Fixture {
  const f = new Fixture();
  const names = ["Ana", "Ben", "Carla", "Dodong", "Ella", "Fe", "Gabo", "Hana"];
  const tokens = ["jeepney", "tricycle", "bangka", "kalesa", "pedicab", "bus", "taxi", "habal"];
  for (let i = 0; i < Math.min(n, MAX_PLAYERS); i++) f.do(null, { type: "join", seat: `s${i + 1}`, nickname: names[i]!, token: tokens[i]! });
  // More than six: a room saved before the limit was six. The board still has to draw it.
  for (let i = MAX_PLAYERS; i < n; i++) f.state.players.push({ ...structuredClone(f.state.players[1]!), id: `s${i + 1}`, nickname: names[i]!, token: tokens[i]!, joinOrder: i });
  return f;
}

/** s1 starts; play order is s1, s2, s3. Places nobody buys stay unowned unless a test asks for auctions. */
export function started(n = 3, auctions = false): Fixture {
  return lobby(n).do("s1", { type: "setSettings", auctions }).do("s1", { type: "start" }).finishOpening();
}

export function fakeAct(result: Ack = { ok: true }) {
  return vi.fn(async (_a: Action): Promise<Ack> => result);
}
