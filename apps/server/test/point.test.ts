import { runInDurableObject } from "cloudflare:test";
import { squareIndex as place, POINT_GAP_MS, type ClientMessage, type PointAt } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { parseClientMessage } from "../src/schema";
import { board, control, settle, startedRoom, stub, type Client } from "./helpers";

let n = 0;
async function point(c: Client, at: PointAt) {
  const id = `p${++n}`;
  c.send({ t: "point", id, at } satisfies ClientMessage);
  return c.next("ack", (m) => m.id === id);
}
const pointed = (c: Client) => c.msgs.filter((m) => m.t === "pointed");
const saved = (roomId: string) => runInDurableObject(stub(roomId), (i: RoomObject) => JSON.stringify((i as unknown as { snap: unknown }).snap));

describe("pinging the board (board-ping)", () => {
  it("the current player points at their token and at a property; only the board is told, and nothing is saved", async () => {
    const { room, players, t0 } = await startedRoom(3);
    const [ana, ben] = players;
    const b = await board(room);
    await settle();
    const before = await saved(room.roomId);
    for (const c of [b, ana!.client, ben!.client]) c.clear();
    expect(await point(ana!.client, "token")).toMatchObject({ ok: true });
    expect(await b.next("pointed")).toEqual({ t: "pointed", seat: ana!.seat, at: "token" });
    await control(room.roomId, { now: t0 + POINT_GAP_MS });
    expect(await point(ana!.client, 7)).toMatchObject({ ok: true });
    expect(await b.next("pointed")).toEqual({ t: "pointed", seat: ana!.seat, at: 7 });
    await settle();
    expect(ben!.client.msgs).toEqual([]);
    expect(ana!.client.msgs).toEqual([]);
    expect(b.msgs.filter((m) => m.t === "state")).toEqual([]);
    expect(await saved(room.roomId)).toBe(before);
    // A board that opens later is not shown it.
    const late = await board(room);
    await late.latestState();
    expect(pointed(late)).toEqual([]);
  });

  it("refuses a second ping within 2 seconds", async () => {
    const { room, players, t0 } = await startedRoom(2);
    const b = await board(room);
    await point(players[0]!.client, "token");
    await control(room.roomId, { now: t0 + POINT_GAP_MS - 1 });
    expect(await point(players[0]!.client, 7)).toMatchObject({ ok: false, reason: "too_fast" });
    await settle();
    expect(pointed(b)).toHaveLength(1);
  });

  it("refuses the wrong player, a place that isn't a property, the board, and a paused or finished game", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const b = await board(room);
    expect(await point(ben!.client, "token")).toMatchObject({ ok: false, reason: "not_your_turn" });
    for (const at of [0, place("Presinto"), 99, -1]) expect(await point(ana!.client, at)).toMatchObject({ ok: false, reason: "not_property" });
    b.send({ t: "point", id: "b", at: "token" });
    expect((await b.next("error")).reason).toBe("not_allowed");
    await ana!.client.act({ type: "pause" });
    expect(await point(ana!.client, "token")).toMatchObject({ ok: false, reason: "paused" });
    await ana!.client.act({ type: "resume" });
    await carla!.client.act({ type: "leave", confirmed: true });
    // Someone who left has no seat any more, so they are turned away before anything else.
    carla!.client.clear();
    carla!.client.send({ t: "point", id: "gone", at: "token" });
    expect((await carla!.client.next("error")).reason).toBe("seat_invalid");
    await ben!.client.act({ type: "leave", confirmed: true });
    expect(await point(ana!.client, "token")).toMatchObject({ ok: false, reason: "wrong_phase" });
    expect(pointed(b)).toEqual([]);
  });

  it("a malformed ping is not read at all", () => {
    for (const at of ["everyone", 1.5, null, { x: 1 }]) expect(parseClientMessage(JSON.stringify({ t: "point", id: "a", at }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: "point", at: "token" }))).toBeNull();
  });
});

describe("square numbers (add-28-place-board 2.1)", () => {
  it("accepts the last square of the board and nothing past it, below 0 or between two squares", () => {
    const build = (square: number) => parseClientMessage(JSON.stringify({ t: "act", id: "a1", action: { type: "build", square, confirmed: true } }));
    expect(build(39)).not.toBeNull();
    for (const square of [40, -1, 1.5]) expect(build(square), String(square)).toBeNull();
    const offer = (square: number) => parseClientMessage(JSON.stringify({ t: "act", id: "a1", action: { type: "offer", to: "x", give: { properties: [square], cash: 0, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } } }));
    expect(offer(39)).not.toBeNull();
    expect(offer(40)).toBeNull();
  });
});

describe("a player raising the rent (phone-presentation, other screens)", () => {
  it("the board and other phones are told of each sale, never that the player now has enough", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    const b = await board(room);
    await runInDurableObject(stub(room.roomId), (i: RoomObject) => {
      i.setupForTest({ cash: { Ana: 0 }, owners: { [place("Baclaran")]: "Ben", [place("Salcedo Village")]: "Ana", [place("Bonifacio Global City")]: "Ana", [place("Forbes Park")]: "Ana" }, levels: { [place("Baclaran")]: 5 } });
      i.setDiceForTest([3, 4]);
    });
    await ana!.client.act({ type: "roll" });
    const owed = (await ana!.client.latestState()).public.turn!.debt!;
    expect(owed.for).toBe("rent");
    /** What others get when Ana mortgages this square, without the square itself or the clocks. */
    const others = async (square: number) => {
      await settle();
      b.clear();
      ben!.client.clear();
      expect(await ana!.client.act({ type: "mortgage", square, confirmed: true })).toMatchObject({ ok: true });
      const strip = (c: Client) =>
        c.msgs.map((m) => {
          if (m.t !== "state") return m;
          const { properties, clocks, ...pub } = m.public;
          void properties;
          void clocks;
          return { pub, private: m.private, events: m.events.map((e) => ({ ...e, square: 0 })) };
        });
      await settle();
      return { board: strip(b), ben: strip(ben!.client), cash: (await ana!.client.latestState()).private!.cash };
    };
    const short = await others(place("Salcedo Village"));
    expect(short.cash).toBeLessThan(owed.amount);
    await runInDurableObject(stub(room.roomId), (i: RoomObject) => i.setupForTest({ cash: { Ana: owed.amount } }));
    const enough = await others(place("Forbes Park"));
    expect(enough.cash).toBeGreaterThan(owed.amount);
    expect(short.board).toHaveLength(1);
    expect(enough.board).toEqual(short.board);
    expect(enough.ben).toEqual(short.ben);
    expect(await ben!.client.act({ type: "payDebt" })).toMatchObject({ ok: false, reason: "not_your_turn" });
    expect(await ana!.client.act({ type: "payDebt" })).toMatchObject({ ok: true });
    expect((await ben!.client.latestState()).private!.cash).toBe(15000 + owed.amount);
  });
});
