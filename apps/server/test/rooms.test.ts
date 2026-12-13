import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { Client, board, createRoom, freshIp, joinAs, settle } from "./helpers";

describe("room creation and joining (9.1)", () => {
  it("creates a room with separate id, join secret and board secret", async () => {
    const room = await createRoom();
    expect(room.roomId).toMatch(/^[a-z0-9]{24}$/);
    expect(room.joinSecret.length).toBeGreaterThanOrEqual(40);
    expect(room.boardSecret).not.toBe(room.joinSecret);
    const b = await board(room);
    const st = await b.next("state");
    expect(st.public.phase).toBe("lobby");
    expect(st.public.players).toEqual([]);
  });

  it("tells a phone that an unknown room does not exist", async () => {
    const c = await Client.open("abcdefghijklmnopqrstuvwx");
    c.send({ t: "hello", join: "x".repeat(43) });
    const err = await c.next("error");
    expect(err.reason).toBe("room_not_found");
  });

  it("treats a wrong join secret like an unknown room", async () => {
    const room = await createRoom();
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", join: "y".repeat(43) });
    expect((await c.next("error")).reason).toBe("room_not_found");
  });

  it("refuses malformed and oversized messages", async () => {
    const room = await createRoom();
    const c = await Client.open(room.roomId);
    c.raw("not json");
    expect((await c.next("error")).reason).toBe("bad_message");
    c.raw(JSON.stringify({ t: "act", id: "1", action: { type: "roll" }, pad: "x".repeat(5000) }));
    expect((await c.next("error")).reason).toBe("bad_message");
    c.send({ t: "act", id: "1", action: { type: "fly" } });
    expect((await c.next("error")).reason).toBe("bad_message");
  });

  it("refuses actions before the client has said who it is", async () => {
    const room = await createRoom();
    const c = await Client.open(room.roomId);
    c.send({ t: "act", id: "1", action: { type: "roll" } });
    expect((await c.next("error")).reason).toBe("not_authenticated");
  });

  it("slows down a client after repeated bad join codes", async () => {
    const room = await createRoom();
    const ip = freshIp();
    for (let i = 0; i < 10; i++) {
      const c = await Client.open(room.roomId, ip);
      c.send({ t: "hello", join: `wrong-code-${i}-xxxxxxxxxx` });
      await c.next("error");
    }
    await settle();
    const res = await exports.default.fetch(`https://example.com/api/rooms/${room.roomId}/ws`, {
      headers: { Upgrade: "websocket", "CF-Connecting-IP": ip },
    });
    expect(res.status).toBe(429);
    // Another client is not affected.
    const other = await joinAs(room, "Ana", "jeepney");
    expect(other.seat).toBeTruthy();
  });

  it("seats players, makes the first one host and shows them on the board", async () => {
    const room = await createRoom();
    const b = await board(room);
    const ana = await joinAs(room, "Ana", "jeepney");
    await joinAs(room, "Ben", "bangka");
    await settle();
    const st = await b.latestState();
    expect(st.public.players.map((p) => p.nickname)).toEqual(["Ana", "Ben"]);
    expect(st.public.host).toBe(ana.seat);
  });

  it("refuses a duplicate nickname with a message", async () => {
    const room = await createRoom();
    await joinAs(room, "Ana", "jeepney");
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", join: room.joinSecret });
    await c.next("welcome");
    c.send({ t: "join", nickname: "ANA", token: "bangka" });
    expect((await c.next("error")).reason).toBe("nickname_taken");
  });

  it("gives the join link no seat and no game view after the start", async () => {
    const room = await createRoom();
    const ana = await joinAs(room, "Ana", "jeepney");
    const waiting = await Client.open(room.roomId);
    waiting.send({ t: "hello", join: room.joinSecret });
    await waiting.next("welcome");
    await joinAs(room, "Ben", "bangka");
    expect((await ana.client.act({ type: "start" })).ok).toBe(true);
    expect((await waiting.next("rejoinOptions")).players).toEqual([]);
    const late = await Client.open(room.roomId);
    late.send({ t: "hello", join: room.joinSecret });
    expect((await late.next("welcome")).role).toBe("joiner");
    expect((await late.next("rejoinOptions")).players).toEqual([]);
    late.send({ t: "join", nickname: "Carla", token: "kalesa" });
    expect((await late.next("error")).reason).toBe("wrong_phase");
    await settle();
    expect(late.msgs.some((m) => m.t === "state" || m.t === "seated")).toBe(false);
  });
});
