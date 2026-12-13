import type { Action, ClientMessage, PrivateView, PublicView, ServerError, ServerMessage, GameEvent } from "@mte/engine";

export type Hello = Omit<Extract<ClientMessage, { t: "hello" }>, "t">;

export interface Ack {
  ok: boolean;
  reason?: ServerError;
}

export interface RoomSnapshot {
  public: PublicView;
  private: PrivateView | null;
  events: GameEvent[];
  /** Local time when the state arrived, for counting clocks down between messages. */
  receivedAt: number;
}

export type ConnectionStatus = "connecting" | "open" | "reconnecting" | "closed";

export interface Listener {
  state?: (s: RoomSnapshot) => void;
  status?: (s: ConnectionStatus) => void;
  message?: (m: ServerMessage) => void;
  fatal?: (reason: ServerError) => void;
}

type SocketLike = Pick<WebSocket, "send" | "close" | "readyState"> & {
  onopen: ((ev: Event) => unknown) | null;
  onmessage: ((ev: MessageEvent) => unknown) | null;
  onclose: ((ev: CloseEvent) => unknown) | null;
  onerror: ((ev: Event) => unknown) | null;
};

export type SocketFactory = (url: string) => SocketLike;

const OPEN = 1;

let idCounter = 0;
export function newActionId(): string {
  idCounter = (idCounter + 1) % 1_000_000;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${rand}-${idCounter}`;
}

/**
 * One WebSocket to a room that reconnects on its own. Actions carry a client id and are
 * resent with the same id after a reconnect until the server acknowledges them.
 */
export class RoomConnection {
  private ws: SocketLike | null = null;
  private pending = new Map<string, { msg: ClientMessage; resolve: (a: Ack) => void }>();
  private listeners = new Set<Listener>();
  private retry = 0;
  private stopped = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  status: ConnectionStatus = "connecting";
  last: RoomSnapshot | null = null;
  authenticated = false;

  constructor(
    private roomId: string,
    private hello: Hello,
    private factory: SocketFactory = (url) => new WebSocket(url) as unknown as SocketLike,
    private url: string = defaultUrl(roomId),
  ) {
    this.connect();
  }

  /** Changes the credentials used on the next (re)connect, e.g. after taking a seat. */
  setHello(hello: Hello): void {
    this.hello = hello;
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === OPEN) this.ws.send(JSON.stringify(msg));
  }

  act(action: Action, id = newActionId()): Promise<Ack> {
    return new Promise((resolve) => {
      const msg: ClientMessage = { t: "act", id, action };
      this.pending.set(id, { msg, resolve });
      if (this.authenticated) this.send(msg);
    });
  }

  close(): void {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.ws?.close(1000, "bye");
    this.setStatus("closed");
  }

  private setStatus(s: ConnectionStatus): void {
    this.status = s;
    for (const l of this.listeners) l.status?.(s);
  }

  private connect(): void {
    if (this.stopped) return;
    const ws = this.factory(this.url);
    this.ws = ws;
    this.authenticated = false;
    ws.onopen = () => {
      this.retry = 0;
      ws.send(JSON.stringify({ t: "hello", ...this.hello }));
    };
    ws.onmessage = (ev) => this.onMessage(JSON.parse(String(ev.data)) as ServerMessage);
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.authenticated = false;
      if (this.stopped) return;
      this.setStatus("reconnecting");
      const delay = Math.min(10_000, 500 * 2 ** this.retry++);
      this.timer = setTimeout(() => this.connect(), delay);
    };
    ws.onerror = () => {
      // onclose follows
    };
  }

  private onMessage(m: ServerMessage): void {
    for (const l of this.listeners) l.message?.(m);
    switch (m.t) {
      case "welcome":
        if (m.role !== "joiner" || !this.authenticated) {
          this.authenticated = true;
          this.setStatus("open");
          for (const p of this.pending.values()) this.send(p.msg);
        }
        return;
      case "state":
        this.last = { public: m.public, private: m.private, events: m.events, receivedAt: Date.now() };
        for (const l of this.listeners) l.state?.(this.last);
        return;
      case "ack": {
        const p = this.pending.get(m.id);
        if (p) {
          this.pending.delete(m.id);
          p.resolve(m.reason ? { ok: m.ok, reason: m.reason } : { ok: m.ok });
        }
        return;
      }
      case "error":
        if (m.fatal) {
          this.stopped = true;
          for (const p of this.pending.values()) p.resolve({ ok: false, reason: m.reason });
          this.pending.clear();
          for (const l of this.listeners) l.fatal?.(m.reason);
          this.setStatus("closed");
        }
        return;
      default:
        return;
    }
  }
}

function defaultUrl(roomId: string): string {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${location.host}/api/rooms/${encodeURIComponent(roomId)}/ws`;
}
