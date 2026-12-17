import { runInDurableObject } from "cloudflare:test";
import { squareIndex as place, type Action, type GameState } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { board, control, diceRandom, settle, startedRoom, stub } from "./helpers";

const saved = (roomId: string) =>
  runInDurableObject(stub(roomId), (_i: RoomObject, state) => JSON.parse(state.storage.sql.exec<{ state: string }>("SELECT state FROM snapshot").one().state) as GameState);

describe("planning while you wait", () => {
  it("takes plans from a waiting phone, saves them, tells only that phone, and does them when the turn ends", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const b = await board(room);
    await runInDurableObject(stub(room.roomId), (i: RoomObject) => i.setupForTest({ owners: { [place("Paco")]: "Ben", [place("Tondo")]: "Ben" } }));
    const plan = (square: number): Action => ({ type: "plan", kind: "mortgage", square, confirmed: true });
    expect(await ben!.client.act(plan(place("Paco")))).toMatchObject({ ok: true });
    expect(await ben!.client.act(plan(place("Tondo")))).toMatchObject({ ok: true });
    await settle();
    const mine = (await ben!.client.latestState()).private!.plans;
    expect(mine.map((x) => x.square)).toEqual([place("Paco"), place("Tondo")]);
    expect((await saved(room.roomId)).plans).toEqual(mine);
    expect((await carla!.client.latestState()).private!.plans).toEqual([]);
    for (const c of [b, carla!.client, ana!.client]) expect(JSON.stringify((await c.latestState()).public)).not.toMatch(/"plans"|"missedPlans"/);

    expect(await carla!.client.act({ type: "takeBackPlan", plan: mine[0]!.id })).toMatchObject({ ok: false });
    expect(await ben!.client.act({ type: "takeBackPlan", plan: mine[0]!.id })).toMatchObject({ ok: true });

    await control(room.roomId, { random: diceRandom(4, 6) });
    expect((await ana!.client.act({ type: "roll" })).ok).toBe(true);
    expect((await ana!.client.act({ type: "endTurn" })).ok).toBe(true);
    await settle();
    const after = await saved(room.roomId);
    expect(after.properties[place("Paco")]!.mortgaged).toBe(false);
    expect(after.properties[place("Tondo")]!.mortgaged).toBe(true);
    expect(after.plans).toEqual([]);
  });

  it("refuses a plan that makes no sense", async () => {
    const { players } = await startedRoom(2);
    const c = players[1]!.client;
    c.send({ t: "act", id: "x1", action: { type: "plan", kind: "explode", square: 3 } as never });
    expect(await c.next("error")).toMatchObject({ reason: "bad_message" });
    expect(await players[0]!.client.act({ type: "plan", kind: "mortgage", square: place("Paco"), confirmed: true })).toMatchObject({ ok: false, reason: "your_turn" });
  });
});
