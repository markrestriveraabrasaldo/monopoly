import { apply, createGame, privateView, publicView, type Action, type GameEvent, type GameState, type PrivateView, type PublicView } from "@mte/engine";
import { vi } from "vitest";
import type { Ack } from "../src/lib/net";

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
  const names = ["Ana", "Ben", "Carla", "Dodong"];
  const tokens = ["jeepney", "tricycle", "bangka", "kalesa"];
  for (let i = 0; i < n; i++) f.do(null, { type: "join", seat: `s${i + 1}`, nickname: names[i]!, token: tokens[i]! });
  return f;
}

/** s1 starts; play order is s1, s2, s3. */
export function started(n = 3): Fixture {
  return lobby(n).do("s1", { type: "start" }).finishOpening();
}

export function fakeAct(result: Ack = { ok: true }) {
  return vi.fn(async (_a: Action): Promise<Ack> => result);
}
