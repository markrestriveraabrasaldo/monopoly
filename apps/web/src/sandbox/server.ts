import { PROTOCOL_VERSION, type Action, type ClientMessage, type CreatedRoom, type GameEvent, type GameState } from "@mte/engine";
import { MAX_SEATS, type TestSeat } from "./game";

export interface TestRoom extends CreatedRoom {
  seats: TestSeat[];
}

const KEY = "mte.sandbox.room";
const random = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("the test server does not answer. Is `pnpm sandbox` still running?");
  }
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error ?? `the server answered ${res.status}`);
  return json;
}

/** The same room as before when there is one, so a real TV or phone that opened it stays in. */
export async function openRoom(fresh = false): Promise<TestRoom> {
  if (!fresh) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as TestRoom | null;
      if (saved && (await call<{ state: GameState | null }>(hook(saved, "state"))).state) return saved;
    } catch {
      // Gone, or from an older run: make another.
    }
  }
  const room: TestRoom = { ...(await call<CreatedRoom>("/api/rooms", {})), seats: Array.from({ length: MAX_SEATS }, (_, i) => ({ id: `sandbox${i}${random(8)}`, secret: random(40) })) };
  localStorage.setItem(KEY, JSON.stringify(room));
  return room;
}

const hook = (room: CreatedRoom, name: string) => `/api/test/rooms/${room.roomId}/${name}`;

export const getState = async (room: TestRoom): Promise<GameState> => {
  const { state } = await call<{ state: GameState | null }>(hook(room, "state"));
  if (!state) throw new Error("the test game is gone");
  return state;
};
export const loadState = (room: TestRoom, state: GameState) => call(hook(room, "state"), { state, seats: room.seats });
export const setDice = (room: TestRoom, faces: number[]) => call(hook(room, "dice"), { faces });
export const passTime = (room: TestRoom, ms: number) => call(hook(room, "advance"), { ms });
export type Done = { ok: true; events: GameEvent[]; state: GameState } | { ok: false; reason: string };
export const act = (room: TestRoom, actor: string | null, action: Action, faces: number[] = []) => call<Done>(hook(room, "act"), { actor, action, faces });

export const boardPath = (r: TestRoom) => `/?as=tv#/board/${r.roomId}/${r.boardSecret}/${r.joinSecret}`;
export const phonePath = (r: TestRoom, i: number) => `/?as=p${i}#/seat/${r.roomId}/${r.seats[i]!.secret}`;

/** One quiet connection for each seat, so nobody goes offline when their phone is not on the page. */
export class SeatLines {
  private lines: (WebSocket | null)[] = [];
  constructor(private room: TestRoom) {}
  async open(count: number): Promise<void> {
    await Promise.all(Array.from({ length: count }, (_, i) => this.line(i)));
  }
  private line(i: number): Promise<WebSocket> {
    const old = this.lines[i];
    if (old && old.readyState === WebSocket.OPEN) return Promise.resolve(old);
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/api/rooms/${this.room.roomId}/ws`);
      this.lines[i] = ws;
      ws.onopen = () => ws.send(JSON.stringify({ t: "hello", seat: this.room.seats[i]!.secret, v: PROTOCOL_VERSION } satisfies ClientMessage));
      ws.onmessage = (e) => {
        const m = JSON.parse(String(e.data)) as { t: string; reason?: string; fatal?: boolean };
        if (m.t === "welcome") resolve(ws);
        if (m.t === "error" && m.fatal) reject(new Error(`player ${i + 1} could not connect: ${m.reason}`));
      };
      ws.onerror = () => reject(new Error("the test server does not answer"));
      ws.onclose = () => {
        if (this.lines[i] === ws) this.lines[i] = null;
      };
    });
  }
  async send(i: number, msg: ClientMessage): Promise<void> {
    (await this.line(i)).send(JSON.stringify(msg));
  }
  close(): void {
    for (const ws of this.lines.splice(0)) ws?.close();
  }
}
