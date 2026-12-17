import { runInDurableObject } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { MISSED_MS, type RoomObject } from "../src/room";
import { board, Client, control, diceRandom, settle, startedRoom, stub } from "./helpers";

type Started = Awaited<ReturnType<typeof startedRoom>>;

const states = (c: Client) => c.msgs.filter((m) => m.t === "state");
const types = (events: readonly { type: string }[]) => events.map((e) => e.type);

async function back(room: Started["room"], hello: Record<string, unknown>): Promise<Client> {
  const c = await Client.open(room.roomId);
  c.send({ t: "hello", ...hello });
  await c.next("welcome");
  await settle();
  return c;
}

/** The board leaves, and the first player rolls 3 and 4 and buys. */
async function rollWhileAway(): Promise<Started & { since: number }> {
  const game = await startedRoom(3);
  const b = await board(game.room);
  const since = (await b.latestState()).seq;
  b.close();
  await settle();
  await control(game.room.roomId, { random: diceRandom(3, 4) });
  const ana = game.players[0]!;
  expect((await ana.client.act({ type: "roll" })).ok).toBe(true);
  expect((await ana.client.act({ type: "buy", confirmed: true })).ok).toBe(true);
  return { ...game, since };
}

describe("what a screen missed while its connection was gone", () => {
  it("gives a board that is back every event since its last state, once", async () => {
    const { room, since } = await rollWhileAway();
    const b = await back(room, { board: room.boardSecret, since });
    const [first, ...rest] = states(b);
    expect(rest).toEqual([]);
    expect(first!.missed).toBe(true);
    expect(types(first!.events)).toEqual(expect.arrayContaining(["rolled", "moved", "bought"]));
    expect(types(first!.events).filter((t) => t === "rolled")).toHaveLength(1);
    expect(first!.private).toBeNull();
    const again = await back(room, { board: room.boardSecret, since: first!.seq });
    expect(states(again)[0]).toMatchObject({ missed: true, events: [] });
  });

  it("still has them after the room slept", async () => {
    const { room, since } = await rollWhileAway();
    await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => state.abort("sleep")).catch(() => {});
    const b = await back(room, { board: room.boardSecret, since });
    expect(types(states(b)[0]!.events)).toContain("rolled");
  });

  it("gives a phone what it missed, and only the public part of it", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    const since = (await ben!.client.latestState()).seq;
    const other = await board(room);
    ben!.client.close();
    await settle();
    other.clear();
    await control(room.roomId, { random: diceRandom(3, 4) });
    await ana!.client.act({ type: "roll" });
    await settle();
    const seen = states(other).flatMap((s) => s.events);
    const again = await back(room, { seat: ben!.secret, since });
    const first = states(again)[0]!;
    expect(first.missed).toBe(true);
    expect(types(first.events)).toContain("rolled");
    // The same events every screen got: nothing more.
    for (const e of first.events.filter((x) => x.type !== "disconnected")) expect(seen).toContainEqual(e);
    expect(states(again).at(-1)!.public.players.find((p) => p.id === ben!.seat)!.connected).toBe(true);
  });

  it("replays nothing after a long gap, on a first visit, or for a number that makes no sense", async () => {
    const { room, since, t0 } = await rollWhileAway();
    for (const hello of [{}, { since: 9999 }]) {
      const s = states(await back(room, { board: room.boardSecret, ...hello }));
      expect(s).toHaveLength(1);
      expect(s[0]!.events).toEqual([]);
      expect(s[0]!.missed).toBeUndefined();
    }
    await control(room.roomId, { now: t0 + MISSED_MS + 5_000 });
    const late = states(await back(room, { board: room.boardSecret, since }));
    expect(late[0]!.events).toEqual([]);
    expect(late[0]!.missed).toBeUndefined();
    expect(late[0]!.public.players[0]!.position).toBeGreaterThan(0);
  });

  it("refuses a hello with a broken number", async () => {
    const { room } = await startedRoom(2);
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", board: room.boardSecret, since: -1 });
    await settle();
    expect(c.msgs.some((m) => m.t === "state")).toBe(false);
  });

  it("opens a room saved before missed events were kept", async () => {
    const { room, players } = await startedRoom(2);
    await settle();
    await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => {
      state.storage.sql.exec("ALTER TABLE snapshot DROP COLUMN recent");
    });
    await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => state.abort("update")).catch(() => {});
    const ana = await back(room, { seat: players[0]!.secret, since: 5 });
    expect(states(ana).at(-1)!.public.phase).toBe("playing");
    expect((await ana.act({ type: "roll" }, "after-update")).ok).toBe(true);
  });

  it("counts a roll once when the phone sends it again on a new connection", async () => {
    const { room, players } = await startedRoom(2);
    const ana = players[0]!;
    const since = (await ana.client.latestState()).seq;
    await control(room.roomId, { random: diceRandom(3, 4, 1, 1) });
    await ana.client.act({ type: "roll" }, "roll-1");
    ana.client.close();
    const again = await back(room, { seat: ana.secret, since });
    const at = states(again).at(-1)!.public.players.find((p) => p.id === ana.seat)!.position;
    expect((await again.act({ type: "roll" }, "roll-1")).ok).toBe(true);
    expect((await again.latestState()).public.players.find((p) => p.id === ana.seat)!.position).toBe(at);
    expect(types(states(again)[0]!.events)).toContain("rolled");
  });
});
