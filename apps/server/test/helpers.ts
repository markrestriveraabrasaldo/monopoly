import { env, exports } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import { PROTOCOL_VERSION, type Action, type ClientMessage, type CreatedRoom, type ServerMessage } from "@mte/engine";
import type { RoomObject } from "../src/room";

export async function createRoom(): Promise<CreatedRoom> {
  const res = await exports.default.fetch("https://example.com/api/rooms", { method: "POST" });
  if (res.status !== 201) throw new Error(`create failed ${res.status}`);
  return res.json<CreatedRoom>();
}

let ipCounter = 0;
export function freshIp(): string {
  ipCounter++;
  return `10.0.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

export class Client {
  msgs: ServerMessage[] = [];
  closed = false;
  closeCode: number | null = null;
  private waiters: { pred: (m: ServerMessage) => boolean; resolve: (m: ServerMessage) => void }[] = [];
  private actionSeq = 0;
  constructor(public ws: WebSocket) {
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data as string) as ServerMessage;
      this.msgs.push(m);
      this.waiters = this.waiters.filter((w) => {
        if (w.pred(m)) {
          w.resolve(m);
          return false;
        }
        return true;
      });
    });
    ws.addEventListener("close", (e) => {
      this.closed = true;
      this.closeCode = e.code;
    });
  }

  static async open(roomId: string, ip = freshIp()): Promise<Client> {
    const res = await exports.default.fetch(`https://example.com/api/rooms/${roomId}/ws`, {
      headers: { Upgrade: "websocket", "CF-Connecting-IP": ip },
    });
    if (!res.webSocket) throw Object.assign(new Error(`no websocket: ${res.status}`), { status: res.status });
    res.webSocket.accept();
    return new Client(res.webSocket);
  }

  /** Sends a message; a hello carries the current protocol version unless the test sets its own. */
  send(msg: ClientMessage | Record<string, unknown>): void {
    const m = msg as Record<string, unknown>;
    this.ws.send(JSON.stringify(m.t === "hello" && !("v" in m) ? { ...m, v: PROTOCOL_VERSION } : m));
  }
  raw(text: string): void {
    this.ws.send(text);
  }

  next<T extends ServerMessage["t"]>(t: T, pred: (m: Extract<ServerMessage, { t: T }>) => boolean = () => true, timeoutMs = 2000): Promise<Extract<ServerMessage, { t: T }>> {
    const already = this.msgs.find((m) => m.t === t && pred(m as Extract<ServerMessage, { t: T }>));
    if (already) {
      this.msgs.splice(this.msgs.indexOf(already), 1);
      return Promise.resolve(already as Extract<ServerMessage, { t: T }>);
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timed out waiting for ${t}; got ${JSON.stringify(this.msgs.map((m) => m.t))}`)), timeoutMs);
      this.waiters.push({
        pred: (m) => m.t === t && pred(m as Extract<ServerMessage, { t: T }>),
        resolve: (m) => {
          clearTimeout(timer);
          this.msgs.splice(this.msgs.indexOf(m), 1);
          resolve(m as Extract<ServerMessage, { t: T }>);
        },
      });
    });
  }

  /** Latest state message received so far (waits for one if none). */
  async latestState(): Promise<Extract<ServerMessage, { t: "state" }>> {
    await settle();
    const states = this.msgs.filter((m) => m.t === "state");
    if (states.length) return states.at(-1) as Extract<ServerMessage, { t: "state" }>;
    return this.next("state");
  }

  clear(): void {
    this.msgs = [];
  }

  async act(action: Action, id = `a${++this.actionSeq}`): Promise<Extract<ServerMessage, { t: "ack" }>> {
    this.send({ t: "act", id, action });
    return this.next("ack", (m) => m.id === id);
  }

  close(): void {
    this.ws.close(1000, "bye");
  }
}

export async function settle(ms = 30): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

export interface Seated {
  client: Client;
  seat: string;
  secret: string;
}

export async function joinAs(room: CreatedRoom, nickname: string, token: string, ip?: string): Promise<Seated> {
  const client = await Client.open(room.roomId, ip);
  client.send({ t: "hello", join: room.joinSecret });
  await client.next("welcome");
  client.send({ t: "join", nickname, token });
  const seated = await client.next("seated");
  await client.next("welcome", (m) => m.role === "seat");
  return { client, seat: seated.seat, secret: seated.seatSecret };
}

export async function board(room: CreatedRoom): Promise<Client> {
  const c = await Client.open(room.roomId);
  c.send({ t: "hello", board: room.boardSecret });
  await c.next("welcome");
  return c;
}

export function stub(roomId: string) {
  return env.ROOMS.getByName(roomId);
}

/** Sets the room's clock and random source. */
export async function control(roomId: string, opts: { now?: number; random?: () => number }): Promise<void> {
  await runInDurableObject(stub(roomId), async (instance: RoomObject) => {
    if (opts.now !== undefined) {
      const t = opts.now;
      instance.now = () => t;
    }
    if (opts.random) instance.random = opts.random;
  });
}

export const keepOrder = () => 0.9999;
export function diceRandom(...faces: number[]): () => number {
  const q = [...faces];
  return () => {
    const f = q.shift();
    return f === undefined ? 0.9999 : (f - 1) / 6 + 0.01;
  };
}

export async function startedRoom(n = 3): Promise<{ room: CreatedRoom; players: Seated[]; t0: number }> {
  const room = await createRoom();
  const t0 = 1_800_000_000_000;
  await control(room.roomId, { now: t0, random: keepOrder });
  const names = ["Ana", "Ben", "Carla", "Dodong"];
  const tokens = ["jeepney", "tricycle", "bangka", "kalesa"];
  const players: Seated[] = [];
  for (let i = 0; i < n; i++) players.push(await joinAs(room, names[i]!, tokens[i]!));
  const ack = await players[0]!.client.act({ type: "start" });
  if (!ack.ok) throw new Error(`start refused: ${ack.reason}`);
  // Settle who goes first: with keepOrder every roll ties, so after the last tie round players keep join order.
  for (let i = 0; i < 5; i++) {
    const r = await players[0]!.client.act({ type: "rollForRest", confirmed: true });
    if (!r.ok) break;
  }
  await settle();
  return { room, players, t0 };
}
