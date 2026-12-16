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

  it("keeps the song a link starts with, tells the board when only the song changes, and forgets it with the next link", async () => {
    const { room, players } = await startedRoom(2);
    const ana = players[0]!.client;
    const b = await board(room);
    await b.next("music");
    ana.send({ t: "music", playlist: PL, song: "dQw4w9WgXcQ" });
    expect(await b.next("music")).toEqual({ t: "music", on: true, playlist: PL, song: "dQw4w9WgXcQ" });
    ana.send({ t: "music", playlist: PL, song: "5FiRcHM5wL4" });
    expect((await b.next("music")).song).toBe("5FiRcHM5wL4");
    expect((await (await board(room)).next("music")).song).toBe("5FiRcHM5wL4");
    ana.send({ t: "music", playlist: PL });
    expect((await b.next("music")).song).toBeUndefined();
    for (const song of ["short", "<script>xx", 5]) expect(parseClientMessage(JSON.stringify({ t: "music", playlist: PL, song }))).toBeNull();
  });

  it("the board and the host choose how loud it is, and off keeps the level and the song", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await b.next("music");
    const ana = players[0]!.client;
    ana.send({ t: "music", playlist: PL, song: "dQw4w9WgXcQ", level: 7 });
    expect(await b.next("music")).toEqual({ t: "music", on: true, playlist: PL, song: "dQw4w9WgXcQ", level: 7 });
    b.send({ t: "music", on: false });
    expect(await b.next("music")).toEqual({ t: "music", on: false, playlist: PL, song: "dQw4w9WgXcQ", level: 7 });
    b.send({ t: "music", on: true, level: 1 });
    expect(await b.next("music")).toEqual({ t: "music", on: true, playlist: PL, song: "dQw4w9WgXcQ", level: 1 });
    expect(parseClientMessage(JSON.stringify({ t: "music", level: 11 }))).toBeNull();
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

describe("host music controls and now playing", () => {
  const np = { title: "Your Song", artist: "Parokya Ni Edgar", playing: true, needsTap: false };

  it("the host's play, pause and next reach the board; other players and the board itself are refused", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    const b = await board(room);
    await b.next("music");
    ana!.client.send({ t: "musicControl", cmd: "pause" });
    expect(await b.next("musicControl")).toEqual({ t: "musicControl", cmd: "pause" });
    ana!.client.send({ t: "musicControl", cmd: "next" });
    expect((await b.next("musicControl")).cmd).toBe("next");
    ana!.client.send({ t: "musicControl", cmd: "previous" });
    expect((await b.next("musicControl")).cmd).toBe("previous");
    ben!.client.send({ t: "musicControl", cmd: "pause" });
    expect((await ben!.client.next("error")).reason).toBe("not_host");
    b.clear();
    b.send({ t: "musicControl", cmd: "play" });
    expect((await b.next("error")).reason).toBe("not_host");
  });

  it("what the board plays goes to the host's phone only", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    const b = await board(room);
    await b.next("music");
    ben!.client.clear();
    b.send({ t: "nowPlaying", ...np });
    expect(await ana!.client.next("nowPlaying")).toEqual({ t: "nowPlaying", ...np });
    await settle();
    expect(ben!.client.msgs.filter((m) => m.t === "nowPlaying")).toHaveLength(0);
    ben!.client.send({ t: "nowPlaying", ...np });
    expect((await ben!.client.next("error")).reason).toBe("not_allowed");
  });

  it("refuses a now-playing title that is too long", () => {
    expect(parseClientMessage(JSON.stringify({ t: "nowPlaying", ...np, title: "x".repeat(201) }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: "musicControl", cmd: "stop" }))).toBeNull();
  });
});

describe("board motion setting", () => {
  it("is the board's own choice until set; the board or host sets it and everyone is told", async () => {
    const { room, players } = await startedRoom(2);
    const [ana, ben] = players;
    const b = await board(room);
    expect(await b.next("motion")).toEqual({ t: "motion", level: null });
    ben!.client.clear();
    ana!.client.send({ t: "motion", level: "simple" });
    expect(await b.next("motion")).toEqual({ t: "motion", level: "simple" });
    expect((await ben!.client.next("motion")).level).toBe("simple");
    ana!.client.clear();
    b.send({ t: "motion", level: "off" });
    expect((await ana!.client.next("motion", (m) => m.level === "off")).level).toBe("off");
    const again = await board(room);
    expect((await again.next("motion")).level).toBe("off");
  });

  it("passes on the host's choice even when it is the level already saved, so a board that reduced itself can go back", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await b.next("motion");
    players[0]!.client.send({ t: "motion", level: "full" });
    expect((await b.next("motion")).level).toBe("full");
    players[0]!.client.send({ t: "motion", level: "full" });
    expect((await b.next("motion")).level).toBe("full");
  });

  it("refuses a player who isn't the host, and anything that isn't a motion level", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await b.next("motion");
    players[1]!.client.send({ t: "motion", level: "off" });
    expect((await players[1]!.client.next("error")).reason).toBe("not_host");
    expect(parseClientMessage(JSON.stringify({ t: "motion", level: "wild" }))).toBeNull();
  });
});
