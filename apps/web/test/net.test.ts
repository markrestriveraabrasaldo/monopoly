import { place } from "./fixtures";
import { PROTOCOL_VERSION } from "@mte/engine";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { ANSWER_WAIT_MS, RoomConnection, WAKE_WAIT_MS, type SocketFactory } from "../src/lib/net";
import { useRoom } from "../src/lib/useRoom";

class FakeSocket {
  static all: FakeSocket[] = [];
  readyState: 0 | 1 | 2 | 3 = 0;
  sent: unknown[] = [];
  onopen: ((ev: Event) => unknown) | null = null;
  onmessage: ((ev: MessageEvent) => unknown) | null = null;
  onclose: ((ev: CloseEvent) => unknown) | null = null;
  onerror: ((ev: Event) => unknown) | null = null;
  constructor(public url: string) {
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.drop();
  }
  open() {
    this.readyState = 1;
    this.onopen?.(new Event("open"));
  }
  receive(msg: unknown) {
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify(msg) }));
  }
  drop() {
    this.readyState = 3;
    this.onclose?.(new CloseEvent("close"));
  }
}

const factory: SocketFactory = (url) => new FakeSocket(url);

describe("connection layer (11.1)", () => {
  beforeEach(() => {
    FakeSocket.all = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("says hello with its credentials and reconnects after a dropped socket", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const statuses: string[] = [];
    conn.subscribe({ status: (s) => statuses.push(s) });
    const first = FakeSocket.all[0]!;
    first.open();
    expect(first.sent[0]).toEqual({ t: "hello", seat: "secret", v: PROTOCOL_VERSION });
    first.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(conn.status).toBe("open");

    first.drop();
    expect(conn.status).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(600);
    const second = FakeSocket.all[1]!;
    expect(second).toBeDefined();
    second.open();
    expect(second.sent[0]).toEqual({ t: "hello", seat: "secret", v: PROTOCOL_VERSION });
    second.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(statuses).toEqual(["open", "reconnecting", "open"]);
    conn.close();
  });

  it("a tutorial press made while offline is sent once the phone is back, only the latest of each kind", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(conn.sendWhenBack({ t: "tutorial", cmd: "pause" })).toBe(true);
    expect(first.sent.at(-1)).toEqual({ t: "tutorial", cmd: "pause" });
    first.drop();
    expect(conn.sendWhenBack({ t: "tutorial", cmd: "next" })).toBe(false);
    expect(conn.sendWhenBack({ t: "tutorial", cmd: "resume" })).toBe(false);
    expect(conn.sendWhenBack({ t: "tutorialTips", on: true })).toBe(false);
    await vi.advanceTimersByTimeAsync(600);
    const second = FakeSocket.all[1]!;
    second.open();
    expect(second.sent).toEqual([{ t: "hello", seat: "secret", v: PROTOCOL_VERSION }]);
    second.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(second.sent.slice(1)).toEqual([{ t: "tutorial", cmd: "resume" }, { t: "tutorialTips", on: true }]);
    // Sent once: another reconnect does not send it again.
    second.drop();
    await vi.advanceTimersByTimeAsync(600);
    const third = FakeSocket.all[2]!;
    third.open();
    third.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(third.sent.filter((m) => (m as { t: string }).t.startsWith("tutorial"))).toEqual([]);
    conn.close();
  });

  it("resends an unacknowledged action with the same id after reconnecting", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    const result = conn.act({ type: "roll" });
    const sent = first.sent[1] as { t: string; id: string };
    expect(sent.t).toBe("act");

    first.drop();
    await vi.advanceTimersByTimeAsync(600);
    const second = FakeSocket.all[1]!;
    second.open();
    second.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    const resent = second.sent[1] as { t: string; id: string };
    expect(resent).toEqual(sent);
    second.receive({ t: "ack", id: sent.id, ok: true });
    await expect(result).resolves.toEqual({ ok: true });
    conn.close();
  });

  it("a roll without an answer on a dead connection gets a new one, and is sent again with the same id", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    const result = conn.act({ type: "roll" });
    const sent = first.sent[1] as { id: string };
    await vi.advanceTimersByTimeAsync(ANSWER_WAIT_MS - 10);
    expect(conn.status).toBe("open");
    await vi.advanceTimersByTimeAsync(600);
    expect(FakeSocket.all).toHaveLength(2);
    const second = FakeSocket.all[1]!;
    second.open();
    second.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(second.sent[1]).toEqual(sent);
    second.receive({ t: "ack", id: sent.id, ok: true });
    await expect(result).resolves.toEqual({ ok: true });
    conn.close();
  });

  it("a late answer on a living connection keeps it: the same action is asked again, less and less often", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const ws = FakeSocket.all[0]!;
    // The network answers pings, but the room is busy.
    const send = ws.send.bind(ws);
    ws.send = (data) => {
      send(data);
      if ((JSON.parse(data) as { t: string }).t === "ping") ws.receive({ t: "pong" });
    };
    ws.open();
    ws.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    const result = conn.act({ type: "roll" });
    const acts = () => ws.sent.filter((m) => (m as { t: string }).t === "act") as { id: string }[];
    await vi.advanceTimersByTimeAsync(ANSWER_WAIT_MS * 3 + 100);
    expect(FakeSocket.all).toHaveLength(1);
    expect(acts()).toHaveLength(3);
    expect(new Set(acts().map((m) => m.id)).size).toBe(1);
    ws.receive({ t: "ack", id: acts()[0]!.id, ok: true });
    await expect(result).resolves.toEqual({ ok: true });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(acts()).toHaveLength(3);
    conn.close();
  });

  it("says which state it got last when it reconnects, and passes on what it missed as news", async () => {
    const conn = new RoomConnection("room", { board: "b" }, factory, "ws://x");
    const seen: { events: unknown[]; fresh: boolean; missed?: boolean }[] = [];
    conn.subscribe({ state: (s) => seen.push(s) });
    const open = (ws: FakeSocket) => {
      ws.open();
      ws.receive({ t: "welcome", role: "board", roomId: "room" });
    };
    const first = FakeSocket.all[0]!;
    open(first);
    first.receive({ t: "state", public: {}, private: null, events: [], serverNow: 0, seq: 7 });
    first.drop();
    await vi.advanceTimersByTimeAsync(600);
    const second = FakeSocket.all[1]!;
    open(second);
    expect(second.sent[0]).toEqual({ t: "hello", board: "b", v: PROTOCOL_VERSION, since: 7 });
    const roll = { type: "rolled", player: "s1", dice: [1, 2] };
    second.receive({ t: "state", public: {}, private: null, events: [roll], serverNow: 0, seq: 8, missed: true });
    expect(seen.at(-1)).toMatchObject({ events: [roll], fresh: false, missed: true });
    second.drop();
    await vi.advanceTimersByTimeAsync(600);
    const third = FakeSocket.all[2]!;
    open(third);
    expect(third.sent[0]).toMatchObject({ since: 8 });
    // Too long ago: the room only sends the game as it is.
    third.receive({ t: "state", public: {}, private: null, events: [], serverNow: 0, seq: 50 });
    expect(seen.at(-1)).toMatchObject({ events: [], fresh: true });
    conn.close();
  });

  it("stops reconnecting after a fatal error and fails pending actions", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const fatal = vi.fn();
    conn.subscribe({ fatal });
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    const pending = conn.act({ type: "roll" });
    first.receive({ t: "error", reason: "seat_invalid", fatal: true });
    first.drop();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(FakeSocket.all).toHaveLength(1);
    expect(fatal).toHaveBeenCalledWith("seat_invalid");
    await expect(pending).resolves.toEqual({ ok: false, reason: "seat_invalid" });
  });

  it("reports the game as unreachable after repeated failed tries, and keeps trying", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    for (let i = 0; i < 3; i++) {
      const s = FakeSocket.all.at(-1)!;
      s.drop();
      await vi.advanceTimersByTimeAsync(10_000);
    }
    expect(conn.status).toBe("unreachable");
    const s = FakeSocket.all.at(-1)!;
    s.open();
    s.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    expect(conn.status).toBe("open");
    expect(conn.failures).toBe(0);
    conn.close();
  });

  it("replaces a connection that has gone silent", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "room" });
    first.close = () => {}; // a dead socket never reports closing
    await vi.advanceTimersByTimeAsync(15_000);
    expect(first.sent.at(-1)).toEqual({ t: "ping" });
    await vi.advanceTimersByTimeAsync(31_000);
    expect(conn.status).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(FakeSocket.all.length).toBe(2);
    conn.close();
  });

  it("asks at once when the page is looked at again, and replaces a connection that died while it was hidden", async () => {
    const c = new RoomConnection("r", { seat: "x" }, factory, "ws://t");
    const n = FakeSocket.all.length;
    const ws = FakeSocket.all.at(-1)!;
    ws.open();
    ws.receive({ t: "welcome", role: "seat", seat: "s1", roomId: "r" });
    await vi.advanceTimersByTimeAsync(10);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(ws.sent.at(-1)).toEqual({ t: "ping" });
    ws.receive({ t: "pong" });
    await vi.advanceTimersByTimeAsync(WAKE_WAIT_MS + 1000);
    expect(FakeSocket.all.length).toBe(n);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(WAKE_WAIT_MS + 1000);
    expect(FakeSocket.all.length).toBe(n + 1);
    // Waiting for its next try: coming back does not wait for it.
    FakeSocket.all.at(-1)!.drop();
    document.dispatchEvent(new Event("visibilitychange"));
    expect(FakeSocket.all.length).toBe(n + 2);
    c.close();
    document.dispatchEvent(new Event("visibilitychange"));
    expect(FakeSocket.all.length).toBe(n + 2);
  });

  it("gives up on a connection that never opens and tries again", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const first = FakeSocket.all[0]!;
    first.close = () => {}; // hangs: never opens, never fails
    await vi.advanceTimersByTimeAsync(8_000);
    expect(conn.status).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(FakeSocket.all.length).toBe(2);
    expect(conn.attempts).toBe(2);
    conn.close();
  });

  it("delivers state messages to subscribers", () => {
    const conn = new RoomConnection("room", { board: "b" }, factory, "ws://x");
    const states: unknown[] = [];
    conn.subscribe({ state: (s) => states.push(s.public) });
    const s = FakeSocket.all[0]!;
    s.open();
    s.receive({ t: "welcome", role: "board", roomId: "room" });
    s.receive({ t: "state", public: { phase: "lobby" }, private: null, events: [], serverNow: 1 });
    expect(states).toEqual([{ phase: "lobby" }]);
    conn.close();
  });

  it("marks only the first state after each connection as fresh (add-jeepney-look-and-feel 6.4)", async () => {
    const conn = new RoomConnection("room", { board: "b" }, factory, "ws://x");
    const fresh: boolean[] = [];
    conn.subscribe({ state: (s) => fresh.push(s.fresh) });
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "board", roomId: "room" });
    first.receive({ t: "state", public: { phase: "lobby" }, private: null, events: [], serverNow: 1 });
    first.receive({ t: "state", public: { phase: "lobby" }, private: null, events: [], serverNow: 2 });
    first.close();
    await vi.advanceTimersByTimeAsync(1_000);
    const second = FakeSocket.all[1]!;
    second.open();
    second.receive({ t: "welcome", role: "board", roomId: "room" });
    second.receive({ t: "state", public: { phase: "lobby" }, private: null, events: [], serverNow: 3 });
    expect(fresh).toEqual([true, false, true]);
    conn.close();
  });
});

describe("the room's motion level (game-animation)", () => {
  beforeEach(() => {
    FakeSocket.all = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("tells the saved level that arrives on connecting from one someone chooses, even the same one again", async () => {
    const hello = { board: "b" };
    const { result } = renderHook(() => useRoom("room", hello, factory));
    const greet = (level: string | null) =>
      act(() => {
        const s = FakeSocket.all.at(-1)!;
        s.open();
        s.receive({ t: "welcome", role: "board", roomId: "room" });
        s.receive({ t: "motion", level });
      });
    greet("full");
    expect([result.current.motion, result.current.motionChosen]).toEqual(["full", 0]);
    act(() => FakeSocket.all.at(-1)!.receive({ t: "motion", level: "full" }));
    expect([result.current.motion, result.current.motionChosen]).toEqual(["full", 1]);
    // Dropped and back: the same saved level is not a new choice, a different one is.
    const reconnect = () =>
      act(async () => {
        FakeSocket.all.at(-1)!.drop();
        await vi.advanceTimersByTimeAsync(20_000);
      });
    await reconnect();
    greet("full");
    expect(result.current.motionChosen).toBe(1);
    await reconnect();
    greet("simple");
    expect([result.current.motion, result.current.motionChosen]).toEqual(["simple", 2]);
  });
});

describe("pinging the board (board-ping)", () => {
  beforeEach(() => {
    FakeSocket.all = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("sends a ping once, gets its answer, and never sends it again after a reconnect", async () => {
    const conn = new RoomConnection("room", { seat: "secret" }, factory, "ws://x");
    const sent = (s: FakeSocket) => s.sent.filter((m) => (m as { t: string }).t === "point") as { id: string; at: unknown }[];
    await expect(conn.point("token")).resolves.toEqual({ ok: false, reason: "try_again" });
    const first = FakeSocket.all[0]!;
    first.open();
    first.receive({ t: "welcome", role: "seat", seat: "s1" });
    const answered = conn.point(place("Sampaloc"));
    expect(sent(first)).toMatchObject([{ at: place("Sampaloc") }]);
    first.receive({ t: "ack", id: sent(first)[0]!.id, ok: false, reason: "too_fast" });
    await expect(answered).resolves.toEqual({ ok: false, reason: "too_fast" });
    const lost = conn.point("token");
    first.drop();
    await expect(lost).resolves.toEqual({ ok: false, reason: "try_again" });
    vi.advanceTimersByTime(2000);
    const second = FakeSocket.all[1]!;
    second.open();
    second.receive({ t: "welcome", role: "seat", seat: "s1" });
    expect(sent(second)).toEqual([]);
    conn.close();
  });

  it("the board hears each ping, even the same place twice", () => {
    const { result } = renderHook(() => useRoom("room", { board: "b" }, factory));
    const ws = FakeSocket.all.at(-1)!;
    act(() => ws.open());
    expect(result.current.pointed).toBeNull();
    act(() => ws.receive({ t: "pointed", seat: "s1", at: place("Sampaloc") }));
    act(() => ws.receive({ t: "pointed", seat: "s1", at: place("Sampaloc") }));
    expect(result.current.pointed).toEqual({ seat: "s1", at: place("Sampaloc"), n: 2 });
  });
});

describe("a busy screen", () => {
  it("handles every state on its own, also when two arrive before it has drawn the first", () => {
    FakeSocket.all = [];
    const seen: unknown[][] = [];
    const { unmount } = renderHook(() => {
      const { snap } = useRoom("room", { board: "b" }, factory);
      useEffect(() => void (snap && seen.push(snap.events)), [snap]);
    });
    const ws = FakeSocket.all.at(-1)!;
    const state = (events: unknown[], seq: number) => ws.receive({ t: "state", public: {}, private: null, events, serverNow: 0, seq });
    ws.open();
    ws.receive({ t: "welcome", role: "board", roomId: "room" });
    act(() => {
      state([], 1);
      state(["roll"], 2);
      state(["buy"], 3);
    });
    expect(seen).toEqual([[], ["roll"], ["buy"]]);
    unmount();
  });
});
