import { runInDurableObject } from "cloudflare:test";
import { squareIndex as place, type GameState } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { board, Client, settle, startedRoom, stub } from "./helpers";

const inRoom = <T>(roomId: string, f: (i: RoomObject) => T | Promise<T>) => runInDurableObject(stub(roomId), f);

describe("the test sandbox's hooks", () => {
  it("put another game in the room, with its own seats, and tell every screen", async () => {
    const { room } = await startedRoom(2);
    const b = await board(room);
    const state = (await inRoom(room.roomId, (i) => i.stateForTest())) as GameState;
    state.players[1]!.cash = 77;
    const ben = state.players[1]!.id;
    b.msgs = [];
    expect(await inRoom(room.roomId, (i) => i.loadForTest(state, [{ id: ben, secret: "bens-test-secret" }]))).toBe(true);
    expect((await b.latestState()).events).toEqual([]);
    const phone = await Client.open(room.roomId);
    phone.send({ t: "hello", seat: "bens-test-secret" });
    expect((await phone.next("state")).private).toMatchObject({ seat: ben, cash: 77 });
  });

  it("play one action by the game's rules with chosen dice, and say why a wrong one is refused", async () => {
    const { room } = await startedRoom(2);
    const b = await board(room);
    const state = (await inRoom(room.roomId, (i) => i.stateForTest())) as GameState;
    const [ana, ben] = state.players.map((p) => p.id);
    state.players[0]!.position = place("Tondo");
    await inRoom(room.roomId, (i) => i.loadForTest(state, []));
    expect(await inRoom(room.roomId, (i) => i.actForTest(ben!, { type: "roll" }, [1, 2]))).toEqual({ ok: false, reason: "not_your_turn" });
    b.msgs = [];
    const done = await inRoom(room.roomId, (i) => i.actForTest(ana!, { type: "roll" }, [1, 2]));
    expect(done).toMatchObject({ ok: true });
    await settle();
    const shown = await b.latestState();
    expect(shown.events).toContainEqual(expect.objectContaining({ type: "rolled", dice: [1, 2] }));
    expect(shown.public.players[0]!.position).toBe(place("Tondo") + 3);
  });
});
