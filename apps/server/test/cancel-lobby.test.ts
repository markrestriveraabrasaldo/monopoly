import { runInDurableObject } from "cloudflare:test";
import type { ServerMessage } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { Client, board, createRoom, joinAs, settle, startedRoom, stub } from "./helpers";

const rows = (roomId: string) => runInDurableObject(stub(roomId), (_r: RoomObject, s) => s.storage.sql.exec("SELECT name FROM sqlite_master WHERE name = 'snapshot'").toArray().length);
const reasons = (c: Client) => c.msgs.filter((m): m is Extract<ServerMessage, { t: "error" }> => m.t === "error").map((m) => m.reason);

describe("cancelling from the QR page (easier-tv-use 2.1)", () => {
  it("tells every phone, deletes the room at once, and the QR code stops working", async () => {
    const room = await createRoom();
    const tv = await board(room);
    const ana = await joinAs(room, "Ana", "jeepney");
    const ben = await joinAs(room, "Ben", "tricycle");
    tv.send({ t: "cancelLobby" });
    for (const c of [tv, ana.client, ben.client]) expect(await c.next("error")).toMatchObject({ reason: "game_cancelled", fatal: true });
    await settle();
    expect(ana.client.closed).toBe(true);
    expect(await rows(room.roomId)).toBe(0);
    const late = await Client.open(room.roomId);
    late.send({ t: "hello", join: room.joinSecret });
    expect(await late.next("error")).toMatchObject({ reason: "room_not_found", fatal: true });
  });

  it("is refused from a phone, from someone who has not said who they are, and once the game has started", async () => {
    const room = await createRoom();
    const ana = await joinAs(room, "Ana", "jeepney");
    ana.client.send({ t: "cancelLobby" });
    expect(await ana.client.next("error")).toMatchObject({ reason: "not_allowed" });
    const stranger = await Client.open(room.roomId);
    stranger.send({ t: "cancelLobby" });
    expect(await stranger.next("error")).toMatchObject({ reason: "not_authenticated" });
    expect((await ana.client.latestState()).public.phase).toBe("lobby");

    const { room: begun, players } = await startedRoom(2);
    const tv = await board(begun);
    tv.send({ t: "cancelLobby" });
    expect(await tv.next("error")).toMatchObject({ reason: "wrong_phase" });
    expect(reasons(players[0]!.client)).not.toContain("game_cancelled");
    expect((await tv.latestState()).public.phase).toBe("playing");
  });
});
