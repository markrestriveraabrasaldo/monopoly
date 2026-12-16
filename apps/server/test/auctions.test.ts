import { runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { squareIndex as place } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { board, Client, control, diceRandom, settle, startedRoom, stub } from "./helpers";

const BACLARAN = place("Baclaran");

/** Ana didn't buy Baclaran, so it is being auctioned. */
async function auctionRoom(n = 3) {
  const r = await startedRoom(n);
  await control(r.room.roomId, { random: diceRandom(3, 4) });
  await r.players[0]!.client.act({ type: "roll" });
  expect((await r.players[0]!.client.act({ type: "decline" })).ok).toBe(true);
  await settle();
  return r;
}
const alarmIn = (roomId: string) => runInDurableObject(stub(roomId), async (_i: RoomObject, state) => (await state.storage.getAlarm())!);

describe("auctions (add-auctions 3.1)", () => {
  it("two players send the same bid: the first is taken, the other is told and sees the new amount", async () => {
    const { players } = await auctionRoom();
    const [, ben, carla] = players;
    const [a, b] = await Promise.all([ben!.client.act({ type: "bid", square: BACLARAN, amount: 500 }), carla!.client.act({ type: "bid", square: BACLARAN, amount: 500 })]);
    expect([a, b].filter((x) => x.ok)).toHaveLength(1);
    expect([a, b].find((x) => !x.ok)).toMatchObject({ reason: "bid_taken" });
    const high = (await carla!.client.latestState()).public.auction!.high!;
    expect(high.amount).toBe(500);
    expect([ben!.seat, carla!.seat]).toContain(high.seat);
  });

  it("ends on time, not at the next 10-second tick", async () => {
    const { room, players, t0 } = await auctionRoom();
    const [, ben] = players;
    await control(room.roomId, { now: t0 + 10_000 });
    await ben!.client.act({ type: "bid", square: BACLARAN, amount: 300 });
    expect(await alarmIn(room.roomId)).toBe(t0 + 18_000);
    await control(room.roomId, { now: t0 + 18_000 });
    await runDurableObjectAlarm(stub(room.roomId));
    const st = await ben!.client.latestState();
    expect(st.public.auction).toBeNull();
    expect(st.public.properties[BACLARAN]!.owner).toBe(ben!.seat);
    expect(st.private!.cash).toBe(15000 - 300);
  });

  it("keeps the highest bid and the time left after a restart", async () => {
    const { room, players, t0 } = await auctionRoom();
    const [ana, ben] = players;
    await control(room.roomId, { now: t0 + 5_000 });
    await ben!.client.act({ type: "bid", square: BACLARAN, amount: 300 });
    const before = (await ana!.client.latestState()).public.auction;
    await runInDurableObject(stub(room.roomId), (_i: RoomObject, state) => state.abort("restart")).catch(() => {});
    const again = await Client.open(room.roomId);
    again.send({ t: "hello", seat: ana!.secret });
    expect((await again.latestState()).public.auction).toEqual(before);
  });

  it("refuses bids from the board, from a device without a seat and with malformed amounts", async () => {
    const { room, players } = await auctionRoom();
    const tv = await board(room);
    const guest = await Client.open(room.roomId);
    guest.send({ t: "hello", join: room.joinSecret });
    for (const c of [tv, guest]) {
      c.send({ t: "act", id: "b1", action: { type: "bid", square: BACLARAN, amount: 100 } });
      c.send({ t: "act", id: "b2", action: { type: "skipAuctions", confirmed: true } });
    }
    const ben = players[1]!.client;
    for (const amount of [-100, 0, 100.5, "100", null, 1e12]) ben.raw(JSON.stringify({ t: "act", id: `m${String(amount)}`, action: { type: "bid", square: BACLARAN, amount } }));
    await settle();
    expect((await ben.latestState()).public.auction).toMatchObject({ high: null });
  });

  it("tells nobody else that a bid was above a player's cash", async () => {
    const { players } = await auctionRoom();
    const [ana, ben] = players;
    ana!.client.clear();
    expect(await ben!.client.act({ type: "bid", square: BACLARAN, amount: 15_100 })).toMatchObject({ ok: false, reason: "not_enough_cash" });
    await settle();
    expect(ana!.client.msgs).toEqual([]);
  });
});
