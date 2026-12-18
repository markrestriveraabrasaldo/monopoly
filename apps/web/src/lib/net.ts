import { PROTOCOL_VERSION, type Action, type ClientMessage, type PrivateView, type PublicView, type ServerError, type ServerMessage, type GameEvent, type PointAt } from "@mte/engine";

export type Hello = Omit<Extract<ClientMessage, { t: "hello" }>, "t" | "since">;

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
  /** The first state after a connection opened: show it as it is, replay nothing from before. */
  fresh: boolean;
  /** Back after a short gap: the events are everything that happened meanwhile. */
  missed?: boolean;
}

/** "unreachable": several tries in a row failed before the server answered; still retrying. */
export type ConnectionStatus = "connecting" | "open" | "reconnecting" | "unreachable" | "closed";

/** How often an open connection is checked, and how long silence means it is dead. */
export const HEARTBEAT_MS = 15_000;
export const DEAD_AFTER_MS = 40_000;
/** How long a connection may take to answer once the page is looked at again. */
export const WAKE_WAIT_MS = 2_500;
/** An action without an answer for this long is looked into. The wait doubles with each try, up to the longest. */
export const ANSWER_WAIT_MS = 3_000;
const ANSWER_WAIT_MAX_MS = 24_000;
const WAKE_EVENTS = ["pageshow", "online"] as const;
export const UNREACHABLE_AFTER_FAILURES = 3;
/** A connection that is not welcomed by the server in this time is abandoned and retried. */
export const CONNECT_TIMEOUT_MS = 8_000;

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
  private pending = new Map<string, { msg: ClientMessage; resolve: (a: Ack) => void; once?: boolean; wait?: number }>();
  private listeners = new Set<Listener>();
  private retry = 0;
  private stopped = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private lastHeard = 0;
  /** Messages heard so far, to see whether anything came since a moment in the same millisecond. */
  private heard = 0;
  /** The number of the last state that arrived, so the server can tell what this page missed. */
  private seq: number | null = null;
  /** Connection attempts in a row that ended before the server welcomed us. */
  failures = 0;
  /** Connection attempts since the page opened, shown on the connecting screen to help diagnose problems. */
  attempts = 0;
  status: ConnectionStatus = "connecting";
  last: RoomSnapshot | null = null;
  authenticated = false;
  /** Set when the server welcomes a connection; the next state is a fresh snapshot. */
  private freshState = true;

  constructor(
    private roomId: string,
    private hello: Hello,
    private factory: SocketFactory = (url) => new WebSocket(url) as unknown as SocketLike,
    private url: string = defaultUrl(roomId),
  ) {
    this.connect();
    for (const e of WAKE_EVENTS) globalThis.addEventListener?.(e, this.wake);
    globalThis.document?.addEventListener("visibilitychange", this.wake);
  }

  /**
   * Someone is looking at the page again, or the network is back. A phone stops a hidden page, and its connection can
   * be gone without a word, so ask at once instead of finding out many seconds later.
   */
  private wake = (): void => {
    if (this.stopped || globalThis.document?.visibilityState === "hidden") return;
    this.retry = 0;
    const ws = this.ws;
    if (!ws) {
      if (this.timer) clearTimeout(this.timer);
      this.connect();
    } else if (this.authenticated) {
      const asked = Date.now();
      this.send({ t: "ping" });
      setTimeout(() => {
        if (this.ws !== ws || this.lastHeard >= asked) return;
        this.abandon(ws);
      }, WAKE_WAIT_MS);
    }
  };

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

  /** Presses that have no answer of their own (the tutorial's buttons), kept while the phone is offline. */
  private later: ClientMessage[] = [];

  /**
   * Sends now, or keeps it until the phone is connected again, so a press is never lost. Of each kind only the
   * latest is kept: the room should do what was pressed last, not replay every press. Says whether it went now.
   */
  sendWhenBack(msg: ClientMessage): boolean {
    if (this.authenticated && this.ws?.readyState === OPEN) {
      this.send(msg);
      return true;
    }
    this.later = [...this.later.filter((m) => m.t !== msg.t), msg];
    return false;
  }

  act(action: Action, id = newActionId()): Promise<Ack> {
    return new Promise((resolve) => {
      const msg: ClientMessage = { t: "act", id, action };
      this.pending.set(id, { msg, resolve, wait: ANSWER_WAIT_MS });
      if (this.authenticated) {
        this.send(msg);
        this.expectAnswer(id);
      }
    });
  }

  /**
   * A phone's connection can die without a word, and the roll would wait for the heartbeat to notice. So an action
   * without an answer is sent again: on a new connection when this one has gone silent. The server counts an id once.
   */
  private expectAnswer(id: string): void {
    const p = this.pending.get(id);
    const ws = this.ws;
    if (!p?.wait || !ws) return;
    const wait = p.wait;
    const heard = this.heard;
    const waiting = () => this.ws === ws && this.authenticated && this.pending.get(id) === p;
    // Something a living connection answers at once, even while the room is busy.
    setTimeout(() => waiting() && this.send({ t: "ping" }), wait / 2);
    setTimeout(() => {
      if (!waiting()) return;
      p.wait = Math.min(ANSWER_WAIT_MAX_MS, wait * 2);
      if (this.heard === heard) return this.abandon(ws);
      this.send(p.msg);
      this.expectAnswer(id);
    }, wait);
  }

  /** Host only: call everyone to a new game. Resent after a reconnect like an action; the room makes only one. */
  rematch(confirmed = false, id = newActionId()): Promise<Ack> {
    return new Promise((resolve) => {
      const msg: ClientMessage = { t: "rematch", id, ...(confirmed ? { confirmed } : {}) };
      this.pending.set(id, { msg, resolve });
      if (this.authenticated) this.send(msg);
    });
  }

  /** Pings the board. Unlike an action it is sent once or not at all: a ping that arrives late would only confuse. */
  point(at: PointAt, id = newActionId()): Promise<Ack> {
    if (!this.authenticated) return Promise.resolve({ ok: false, reason: "try_again" });
    return new Promise((resolve) => {
      const msg: ClientMessage = { t: "point", id, at };
      this.pending.set(id, { msg, resolve, once: true });
      this.send(msg);
    });
  }

  close(): void {
    this.stopped = true;
    for (const e of WAKE_EVENTS) globalThis.removeEventListener?.(e, this.wake);
    globalThis.document?.removeEventListener("visibilitychange", this.wake);
    if (this.timer) clearTimeout(this.timer);
    this.stopHeartbeat();
    this.ws?.close(1000, "bye");
    this.setStatus("closed");
  }

  private stopHeartbeat(): void {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
  }

  /** Pings while open; if nothing comes back for a while the connection is treated as dead and replaced. */
  private startHeartbeat(ws: SocketLike): void {
    this.stopHeartbeat();
    this.lastHeard = Date.now();
    this.heartbeat = setInterval(() => {
      if (this.ws !== ws) return;
      if (Date.now() - this.lastHeard > DEAD_AFTER_MS) {
        this.abandon(ws);
        return;
      }
      if (ws.readyState === OPEN) ws.send(JSON.stringify({ t: "ping" }));
    }, HEARTBEAT_MS);
  }

  /** Gives up on a connection that no longer answers, and opens a new one. */
  private abandon(ws: SocketLike): void {
    this.dropped(ws);
    try {
      ws.close();
    } catch {
      // already closed
    }
  }

  /** Handles the end of a socket exactly once, then schedules the next attempt. */
  private dropped(ws: SocketLike): void {
    if (this.ws !== ws) return;
    this.ws = null;
    this.stopHeartbeat();
    if (!this.authenticated) this.failures++;
    this.authenticated = false;
    for (const [id, p] of this.pending)
      if (p.once) {
        this.pending.delete(id);
        p.resolve({ ok: false, reason: "try_again" });
      }
    if (this.stopped) return;
    this.setStatus(this.failures >= UNREACHABLE_AFTER_FAILURES ? "unreachable" : "reconnecting");
    const delay = Math.min(10_000, 500 * 2 ** Math.min(this.retry++, 5));
    this.timer = setTimeout(() => this.connect(), delay);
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
    this.attempts++;
    // Some phones leave a socket hanging without ever opening or failing; give up on it and try again.
    const guard = setTimeout(() => {
      if (this.ws === ws && !this.authenticated) {
        this.dropped(ws);
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    }, CONNECT_TIMEOUT_MS);
    const clear = () => clearTimeout(guard);
    ws.onopen = () => {
      ws.send(JSON.stringify({ t: "hello", ...this.hello, v: PROTOCOL_VERSION, ...(this.seq === null ? {} : { since: this.seq }) }));
      this.startHeartbeat(ws);
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.lastHeard = Date.now();
      this.heard++;
      this.onMessage(JSON.parse(String(ev.data)) as ServerMessage);
    };
    ws.onclose = () => {
      clear();
      this.dropped(ws);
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
          this.freshState = true;
          this.retry = 0;
          this.failures = 0;
          this.setStatus("open");
          for (const [id, p] of this.pending) {
            this.send(p.msg);
            this.expectAnswer(id);
          }
          const later = this.later;
          this.later = [];
          for (const m of later) this.send(m);
        }
        return;
      case "state":
        this.last = { public: m.public, private: m.private, events: m.events, receivedAt: Date.now(), fresh: this.freshState && !m.missed, ...(m.missed ? { missed: true } : {}) };
        this.seq = m.seq ?? null;
        this.freshState = false;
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
          this.stopHeartbeat();
          for (const p of this.pending.values()) p.resolve({ ok: false, reason: m.reason });
          this.pending.clear();
          // This page is older than the server: load the new one once (same address, so the seat is kept).
          if (m.reason === "old_version" && reloadOnce()) return;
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

const RELOAD_KEY = "mte:reloaded-for-version";

/** Reloads the page unless it already did so in the last minute (a guard against a reload loop). */
function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    location.reload();
    return true;
  } catch {
    return false;
  }
}
