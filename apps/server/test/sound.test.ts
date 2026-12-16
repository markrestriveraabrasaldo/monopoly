import { runInDurableObject } from "cloudflare:test";
import { PROTOCOL_VERSION } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { parseClientMessage } from "../src/schema";
import { Client, board, createRoom, joinAs, settle, startedRoom, stub } from "./helpers";

const sounds = (c: Client) => c.msgs.filter((m) => m.t === "sound");

describe("sound message (add-jeepney-look-and-feel 7.1)", () => {
  it("accepts on and off", () => {
    expect(parseClientMessage('{"t":"sound","on":true}')).toEqual({ t: "sound", on: true });
    expect(parseClientMessage('{"t":"sound","on":false}')).toEqual({ t: "sound", on: false });
  });

  it("refuses a missing or non-boolean value", () => {
    expect(parseClientMessage('{"t":"sound"}')).toBeNull();
    expect(parseClientMessage('{"t":"sound","on":"yes"}')).toBeNull();
    expect(parseClientMessage('{"t":"sound","on":1}')).toBeNull();
    expect(parseClientMessage('{"t":"sound","on":null}')).toBeNull();
  });

  it("answers a malformed or oversized sound message with a bad-message error and changes nothing", async () => {
    const { room, players } = await startedRoom(2);
    const [ana] = players;
    ana!.client.clear();
    ana!.client.send({ t: "sound", on: "off" });
    expect((await ana!.client.next("error")).reason).toBe("bad_message");
    ana!.client.raw(JSON.stringify({ t: "sound", on: false, pad: "x".repeat(5000) }));
    expect((await ana!.client.next("error")).reason).toBe("bad_message");
    await settle();
    expect(sounds(ana!.client)).toHaveLength(0);
    const b = await board(room);
    expect((await b.next("sound")).on).toBe(true);
  });
});

describe("room sound setting (7.2)", () => {
  it("is on in a new room, for the board and for a seat", async () => {
    const room = await createRoom();
    const b = await board(room);
    expect((await b.next("sound")).on).toBe(true);
    const ana = await joinAs(room, "Ana", "jeepney");
    expect((await ana.client.next("sound")).on).toBe(true);
  });

  it("reaches the board and every seat when the host changes it", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const b = await board(room);
    await b.next("sound");
    for (const p of players) p.client.clear();
    ana!.client.send({ t: "sound", on: false });
    expect((await b.next("sound")).on).toBe(false);
    expect((await ana!.client.next("sound")).on).toBe(false);
    expect((await ben!.client.next("sound")).on).toBe(false);
    expect((await carla!.client.next("sound")).on).toBe(false);
  });

  it("can be changed from the board screen", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await b.next("sound");
    players[1]!.client.clear();
    b.send({ t: "sound", on: false });
    expect((await players[1]!.client.next("sound")).on).toBe(false);
    b.send({ t: "sound", on: true });
    expect((await players[1]!.client.next("sound")).on).toBe(true);
  });

  it("survives a reconnect and a restart of the room object", async () => {
    const { room, players } = await startedRoom(2);
    const [ana] = players;
    ana!.client.send({ t: "sound", on: false });
    await settle();
    // What a fresh instance would read after a restart.
    const stored = await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) =>
      state.storage.sql.exec<{ value: string }>("SELECT value FROM meta WHERE key = 'sound'").one().value,
    );
    expect(stored).toBe("0");
    const b = await board(room);
    expect((await b.next("sound")).on).toBe(false);
    ana!.client.close();
    await settle();
    const again = await Client.open(room.roomId);
    again.send({ t: "hello", seat: ana!.secret });
    expect((await again.next("sound")).on).toBe(false);
  });

  it("keeps the level for everyone, also while sound is off", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    expect(await b.next("sound")).toEqual({ t: "sound", on: true });
    players[0]!.client.send({ t: "sound", on: true, level: 8 });
    expect(await b.next("sound")).toEqual({ t: "sound", on: true, level: 8 });
    b.send({ t: "sound", on: false });
    expect(await b.next("sound")).toEqual({ t: "sound", on: false, level: 8 });
    const later = await board(room);
    expect(await later.next("sound")).toEqual({ t: "sound", on: false, level: 8 });
    for (const level of [0, 11, 2.5, "5"]) expect(parseClientMessage(JSON.stringify({ t: "sound", on: true, level }))).toBeNull();
  });

  it("notifies nobody when the same value is sent again", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    const b = await board(room);
    await b.next("sound");
    ana!.client.clear();
    ben!.client.clear();
    ana!.client.send({ t: "sound", on: true });
    b.send({ t: "sound", on: true });
    await settle();
    expect(sounds(ana!.client)).toHaveLength(0);
    expect(sounds(ben!.client)).toHaveLength(0);
    expect(sounds(b)).toHaveLength(0);
  });
});

describe("who may change sound (7.3)", () => {
  it("refuses a player who is not the host", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    ana!.client.clear();
    ben!.client.clear();
    ben!.client.send({ t: "sound", on: false, level: 9 });
    expect((await ben!.client.next("error")).reason).toBe("not_host");
    await settle();
    expect(sounds(ana!.client)).toHaveLength(0);
    const b = await board(room);
    expect((await b.next("sound")).on).toBe(true);
  });

  it("tells a page from an older build to reload instead of joining", async () => {
    const room = await createRoom();
    for (const v of [undefined, PROTOCOL_VERSION - 1]) {
      const c = await Client.open(room.roomId);
      c.send({ t: "hello", join: room.joinSecret, v });
      expect(await c.next("error")).toMatchObject({ reason: "old_version", fatal: true });
    }
  });

    it("refuses a join-link device and a connection that has not said hello", async () => {
    const room = await createRoom();
    const ana = await joinAs(room, "Ana", "jeepney");
    const joiner = await Client.open(room.roomId);
    joiner.send({ t: "hello", join: room.joinSecret });
    await joiner.next("welcome");
    joiner.send({ t: "sound", on: false });
    expect((await joiner.next("error")).reason).toBe("not_host");
    const stranger = await Client.open(room.roomId);
    stranger.send({ t: "sound", on: false });
    expect((await stranger.next("error")).reason).toBe("not_authenticated");
    await settle();
    expect(sounds(joiner)).toHaveLength(0);
    const b = await board(room);
    expect((await b.next("sound")).on).toBe(true);
    ana.client.close();
  });

  it("follows the host role after a handover", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    expect((await ana!.client.act({ type: "handHost", seat: ben!.seat })).ok).toBe(true);
    await settle();
    ana!.client.clear();
    ben!.client.clear();
    ana!.client.send({ t: "sound", on: false });
    expect((await ana!.client.next("error")).reason).toBe("not_host");
    ben!.client.send({ t: "sound", on: false });
    expect((await ben!.client.next("sound")).on).toBe(false);
    const b = await board(room);
    expect((await b.next("sound")).on).toBe(false);
  });
});
