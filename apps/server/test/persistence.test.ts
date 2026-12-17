import { runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { squareIndex as place, type GameState } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RoomObject } from "../src/room";
import { Client, board, control, createRoom, diceRandom, joinAs, keepOrder, settle, startedRoom, stub } from "./helpers";

describe("saving after every action (9.3)", () => {
  it("keeps the game after the room object restarts", async () => {
    const { room, players } = await startedRoom(3);
    const [ana] = players;
    await control(room.roomId, { random: diceRandom(3, 4) });
    expect((await ana!.client.act({ type: "roll" })).ok).toBe(true);
    expect((await ana!.client.act({ type: "buy", confirmed: true })).ok).toBe(true);
    const before = await ana!.client.latestState();
    // A fresh instance reads only what was stored.
    const stored = await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => {
      const row = state.storage.sql.exec<{ state: string }>("SELECT state FROM snapshot").one();
      return JSON.parse(row.state);
    });
    expect(stored.properties[place("Baclaran")].owner).toBe(ana!.seat);
    expect(stored.turn.player).toBe(before.public.turn!.player);
    expect(stored.players.find((p: { id: string }) => p.id === ana!.seat).cash).toBe(before.private!.cash);
  });

  it("reports 'try again' and broadcasts nothing when saving fails", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    await settle();
    ben!.client.clear();
    await runInDurableObject(stub(room.roomId), (instance: RoomObject) => {
      instance.persist = () => {
        throw new Error("disk full");
      };
    });
    const ack = await ana!.client.act({ type: "roll" });
    expect(ack).toMatchObject({ ok: false, reason: "try_again" });
    await settle();
    expect(ben!.client.msgs.some((m) => m.t === "state")).toBe(false);
  });
});

describe("a room saved on the 36-square board (add-28-place-board 2.2)", () => {
  it("reopens with everyone on their places and the next turn can be played", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    await settle();
    // Put back what the older version stored: Ana on Quiapo (10 then), Ben owning Forbes Park with 2 houses (35 then).
    await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => {
      const row = state.storage.sql.exec<{ state: string }>("SELECT state FROM snapshot").one();
      const s = JSON.parse(row.state) as GameState;
      delete s.board;
      const owned = [1, 3, 4, 6, 7, 8, 10, 11, 12, 13, 15, 16, 17, 19, 21, 22, 23, 24, 25, 26, 28, 29, 31, 32, 34, 35];
      s.properties = Object.fromEntries(owned.map((i) => [i, { owner: null, level: 0, mortgaged: false }]));
      s.properties[35] = { owner: ben!.seat, level: 2, mortgaged: false };
      s.players.find((p) => p.id === ana!.seat)!.position = 10;
      state.storage.sql.exec("UPDATE snapshot SET state = ?", JSON.stringify(s));
    });
    // The update restarts the room, which drops every connection.
    await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => state.abort("restart")).catch(() => {});
    const again = await Client.open(room.roomId);
    again.send({ t: "hello", seat: ana!.secret });
    const st = await again.latestState();
    expect(st.public.players.find((p) => p.id === ana!.seat)!.position).toBe(place("Quiapo"));
    expect(st.public.properties[place("Forbes Park")]).toEqual({ owner: ben!.seat, level: 2, mortgaged: false });
    expect(st.public.turn!.player).toBe(ana!.seat);
    await control(room.roomId, { random: diceRandom(1, 2) });
    expect((await again.act({ type: "roll" }, "after-1")).ok).toBe(true);
    expect((await again.act({ type: "buy", confirmed: true }, "after-2")).ok).toBe(true);
    await settle();
    const after = await again.latestState();
    expect(after.public.properties[place("Intramuros")]!.owner).toBe(ana!.seat);
  });
});

describe("each action counts once (9.4)", () => {
  it("applies a repeated roll and buy once and returns the first result", async () => {
    const { room, players } = await startedRoom(3);
    const [ana] = players;
    await control(room.roomId, { random: diceRandom(3, 4, 6, 6) });
    const first = await ana!.client.act({ type: "roll" }, "roll-1");
    const again = await ana!.client.act({ type: "roll" }, "roll-1");
    expect(first.ok).toBe(true);
    expect(again.ok).toBe(true);
    const st = await ana!.client.latestState();
    expect(st.public.players.find((p) => p.id === ana!.seat)!.position).toBe(place("Baclaran"));

    await ana!.client.act({ type: "buy", confirmed: true }, "buy-1");
    await ana!.client.act({ type: "buy", confirmed: true }, "buy-1");
    const after = await ana!.client.latestState();
    expect(after.private!.cash).toBe(15000 - 800);
  });

  it("applies the first of two conflicting actions and refuses the other", async () => {
    const { room, players } = await startedRoom(3);
    const [ana] = players;
    await control(room.roomId, { random: diceRandom(3, 4) });
    await ana!.client.act({ type: "roll" });
    ana!.client.send({ t: "act", id: "x1", action: { type: "buy", confirmed: true } });
    ana!.client.send({ t: "act", id: "x2", action: { type: "decline" } });
    const a1 = await ana!.client.next("ack", (m) => m.id === "x1");
    const a2 = await ana!.client.next("ack", (m) => m.id === "x2");
    expect(a1.ok).toBe(true);
    expect(a2).toMatchObject({ ok: false, reason: "nothing_to_buy" });
  });
});

describe("timers, handover and expiry (9.5)", () => {
  it("finishes a turn when the turn timer runs out, after the auction of the place it stopped on", async () => {
    const { room, players, t0 } = await startedRoom(3);
    const [ana] = players;
    for (let t = 10_000; t <= 150_000; t += 10_000) {
      await control(room.roomId, { now: t0 + t });
      await runDurableObjectAlarm(stub(room.roomId));
    }
    const st = await ana!.client.latestState();
    expect(st.public.turn!.player).not.toBe(ana!.seat);
    expect(st.public.players.find((p) => p.id === ana!.seat)!.autoPlayedTurns).toBe(1);
  });

  it("waits for every player to roll for the first turn, however long it takes (add-first-player-roll)", async () => {
    const room = await createRoom();
    const t0 = 1_800_000_000_000;
    await control(room.roomId, { now: t0, random: keepOrder });
    const ana = await joinAs(room, "Ana", "jeepney");
    const ben = await joinAs(room, "Ben", "bangka");
    await ana.client.act({ type: "start" });
    expect((await ana.client.act({ type: "roll" })).ok).toBe(true);
    await control(room.roomId, { now: t0 + 10 * 60_000 });
    await runDurableObjectAlarm(stub(room.roomId));
    expect((await ana.client.latestState()).public.opening).toMatchObject({ waiting: [ben.seat] });
  });

  it("the board can close the game for a new one; every phone is told", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await b.next("state");
    b.send({ t: "closeForNewGame" });
    await settle();
    const st = await players[1]!.client.latestState();
    expect(st.public).toMatchObject({ phase: "ended", endReason: "newGame", closedBy: "board" });
    players[0]!.client.send({ t: "closeForNewGame" });
    expect((await players[0]!.client.next("error")).reason).toBe("not_allowed");

    // Scanning the old QR code no longer gets anyone in: they're pointed to the new game.
    const late = await Client.open(room.roomId);
    late.send({ t: "hello", join: room.joinSecret });
    expect(await late.next("error")).toMatchObject({ reason: "game_over", fatal: true });
  });

  it("does not charge an outage to the clocks", async () => {
    const { room, players, t0 } = await startedRoom(3);
    const [ana] = players;
    await control(room.roomId, { now: t0 + 10_000 });
    await runDurableObjectAlarm(stub(room.roomId));
    await control(room.roomId, { now: t0 + 10_000 + 5 * 60_000 }); // server was away for 5 minutes
    await runDurableObjectAlarm(stub(room.roomId));
    const stored = await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) =>
      JSON.parse(state.storage.sql.exec<{ state: string }>("SELECT state FROM snapshot").one().state),
    );
    expect(stored.turn.player).toBe(ana!.seat);
    expect(stored.clocks.turnRemainingMs).toBe(80_000);
    expect(stored.clocks.gameRemainingMs).toBe(90 * 60_000 - 10_000);
  });

  it("passes the host role after two minutes offline", async () => {
    const { room, players, t0 } = await startedRoom(3);
    const [ana, ben] = players;
    await control(room.roomId, { now: t0 });
    ana!.client.close();
    await settle();
    for (let t = 10_000; t <= 130_000; t += 10_000) {
      await control(room.roomId, { now: t0 + t });
      await runDurableObjectAlarm(stub(room.roomId));
    }
    const st = await ben!.client.latestState();
    expect(st.public.host).toBe(ben!.seat);
  });

  it("deletes an idle room after 24 hours and keeps an active one", async () => {
    const room = await createRoom();
    const t0 = 1_800_000_000_000;
    await control(room.roomId, { now: t0 });
    const ana = await joinAs(room, "Ana", "jeepney");
    await control(room.roomId, { now: t0 + 23 * 3_600_000 });
    expect((await ana.client.act({ type: "setSettings", timeLimitMinutes: 60 })).ok).toBe(true);
    await control(room.roomId, { now: t0 + 24 * 3_600_000 + 1 });
    await runDurableObjectAlarm(stub(room.roomId));
    const still = await Client.open(room.roomId);
    still.send({ t: "hello", seat: ana.secret });
    expect((await still.next("welcome")).role).toBe("seat");

    await control(room.roomId, { now: t0 + 47 * 3_600_000 + 1 });
    await runDurableObjectAlarm(stub(room.roomId));
    for (const hello of [{ seat: ana.secret }, { join: room.joinSecret }, { board: room.boardSecret }]) {
      const c = await Client.open(room.roomId);
      c.send({ t: "hello", ...hello });
      expect((await c.next("error")).reason).toBe("room_not_found");
    }
    const empty = await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) =>
      state.storage.sql.exec<{ n: number }>("SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'seats'").one().n,
    );
    if (empty > 0) {
      const rows = await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => state.storage.sql.exec("SELECT * FROM seats").toArray().length);
      expect(rows).toBe(0);
    }
  });
});

describe("logging (9.6)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("never logs nicknames, codes or secrets", async () => {
    const lines: string[] = [];
    const capture = (...args: unknown[]) => lines.push(args.map(String).join(" "));
    vi.spyOn(console, "warn").mockImplementation(capture);
    vi.spyOn(console, "error").mockImplementation(capture);
    vi.spyOn(console, "log").mockImplementation(capture);

    const room = await createRoom();
    const ana = await joinAs(room, "Anastasia", "jeepney");
    const bad = await Client.open(room.roomId);
    bad.send({ t: "hello", seat: "wrong-secret-value-123" });
    await bad.next("error");
    await runInDurableObject(stub(room.roomId), (instance: RoomObject) => {
      instance.persist = () => {
        throw new Error(`boom ${room.joinSecret}`);
      };
    });
    await ana.client.act({ type: "setSettings", timeLimitMinutes: 60 });
    await board(room);
    await settle();

    expect(lines.length).toBeGreaterThan(0);
    const all = lines.join("\n");
    for (const secret of [room.joinSecret, room.boardSecret, ana.secret, "Anastasia", "wrong-secret-value-123"]) {
      expect(all).not.toContain(secret);
    }
    expect(all).toContain(room.roomId);
  });
});
