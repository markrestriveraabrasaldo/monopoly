import { describe, expect, it } from "vitest";
import { parseClientMessage } from "../src/schema";
import { Client, board, createRoom, joinAs, settle, startedRoom } from "./helpers";

const PL = "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG";
const musics = (c: Client) => c.msgs.filter((m) => m.t === "music");

describe("music message (add-cheerful-music)", () => {
  it("accepts on/off and a playlist id or null; refuses anything that isn't a playlist id", () => {
    expect(parseClientMessage(JSON.stringify({ t: "music", on: false }))).toEqual({ t: "music", on: false });
    expect(parseClientMessage(JSON.stringify({ t: "music", playlist: PL }))).toEqual({ t: "music", playlist: PL });
    expect(parseClientMessage(JSON.stringify({ t: "music", playlist: null }))).toEqual({ t: "music", playlist: null });
    for (const bad of ["https://www.youtube.com/playlist?list=" + PL, "short", "<script>", "x".repeat(65), 5])
      expect(parseClientMessage(JSON.stringify({ t: "music", playlist: bad }))).toBeNull();
  });
});

describe("room music setting (add-cheerful-music)", () => {
  it("is on with the game's own music in a new room, for the board and for a seat", async () => {
    const room = await createRoom();
    const b = await board(room);
    expect(await b.next("music")).toEqual({ t: "music", on: true, playlist: null });
    const ana = await joinAs(room, "Ana", "jeepney");
    expect(await ana.client.next("music")).toEqual({ t: "music", on: true, playlist: null });
  });

  it("the host sets a playlist; the board and every seat are told, and it survives a reconnect", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    const b = await board(room);
    await b.next("music");
    for (const p of players) p.client.clear();
    ana!.client.send({ t: "music", playlist: PL });
    expect(await b.next("music")).toEqual({ t: "music", on: true, playlist: PL });
    expect((await ben!.client.next("music")).playlist).toBe(PL);
    const again = await board(room);
    expect((await again.next("music")).playlist).toBe(PL);
    ana!.client.send({ t: "music", playlist: null });
    expect((await b.next("music")).playlist).toBeNull();
  });

  it("the board can turn music off but cannot set a playlist", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await b.next("music");
    players[0]!.client.clear();
    b.send({ t: "music", on: false });
    expect((await players[0]!.client.next("music")).on).toBe(false);
    b.clear();
    b.send({ t: "music", playlist: PL });
    expect((await b.next("error")).reason).toBe("not_host");
    await settle();
    expect(musics(b)).toHaveLength(0);
  });

  it("refuses a player who isn't the host, and the same value again notifies nobody", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    const b = await board(room);
    await b.next("music");
    ben!.client.clear();
    ben!.client.send({ t: "music", playlist: PL });
    expect((await ben!.client.next("error")).reason).toBe("not_host");
    ben!.client.send({ t: "music", on: false });
    expect((await ben!.client.next("error")).reason).toBe("not_host");
    b.clear();
    ana!.client.send({ t: "music", on: true });
    await settle();
    expect(musics(b)).toHaveLength(0);
  });
});
