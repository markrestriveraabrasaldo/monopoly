import { TUTORIAL_CHAPTER_STEPS, TUTORIAL_DEFAULT, type TutorialState } from "@mte/engine";
import { describe, expect, it } from "vitest";
import { parseClientMessage } from "../src/schema";
import { Client, board, createRoom, joinAs, settle, startedRoom } from "./helpers";

const tut = async (c: Client, pred: (s: TutorialState) => boolean = () => true) => (await c.next("tutorial", (m) => pred(m.state))).state;

async function lobbyWithBoard(n = 2) {
  const room = await createRoom();
  const b = await board(room);
  await tut(b);
  const names = ["Ana", "Ben", "Carla"];
  const tokens = ["jeepney", "tricycle", "bangka"];
  const players = [];
  for (let i = 0; i < n; i++) players.push(await joinAs(room, names[i]!, tokens[i]!));
  for (const p of players) await tut(p.client);
  return { room, b, host: players[0]!, other: players[1]! };
}

describe("tutorial state in the room (add-voice-tutorial 1.1)", () => {
  it("a new room has the defaults, for the board and for a seat", async () => {
    const room = await createRoom();
    const b = await board(room);
    expect(await tut(b)).toEqual(TUTORIAL_DEFAULT);
    const ana = await joinAs(room, "Ana", "jeepney");
    expect(await tut(ana.client)).toEqual(TUTORIAL_DEFAULT);
  });

  it("a board or phone that reconnects gets the current step", async () => {
    const { room, b, host } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    await tut(b, (s) => s.playing);
    b.send({ t: "tutorialStep", chapter: 0, step: 1 });
    await tut(b, (s) => s.step === 1);
    const again = await board(room);
    expect(await tut(again)).toMatchObject({ playing: true, chapter: 0, step: 1 });
    const phone = await Client.open(room.roomId);
    phone.send({ t: "hello", seat: host.secret });
    expect(await tut(phone)).toMatchObject({ playing: true, chapter: 0, step: 1 });
  });
});

describe("host controls (1.2)", () => {
  it("the host starts, pauses, resumes, skips, goes back, sets the language and tips, and stops; everyone is told", async () => {
    const { b, host, other } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    expect(await tut(b, (s) => s.playing)).toMatchObject({ playing: true, paused: false, chapter: 0, step: 0 });
    expect((await tut(other.client, (s) => s.playing)).playing).toBe(true);
    host.client.send({ t: "tutorial", cmd: "pause" });
    expect((await tut(b, (s) => s.paused)).paused).toBe(true);
    host.client.send({ t: "tutorial", cmd: "resume" });
    await tut(b, (s) => !s.paused);
    host.client.send({ t: "tutorial", cmd: "next" });
    host.client.send({ t: "tutorial", cmd: "next" });
    host.client.send({ t: "tutorial", cmd: "next" });
    expect((await tut(b, (s) => s.chapter === 3)).step).toBe(0);
    host.client.send({ t: "tutorial", cmd: "prev" });
    await tut(b, (s) => s.chapter === 2);
    host.client.send({ t: "tutorialLang", lang: "tl" });
    expect((await tut(b, (s) => s.lang === "tl")).chapter).toBe(2);
    host.client.send({ t: "tutorialTips", on: false });
    await tut(b, (s) => !s.tips);
    host.client.send({ t: "tutorial", cmd: "stop" });
    expect(await tut(b, (s) => !s.playing)).toMatchObject({ playing: false, chapter: 0, step: 0, lang: "tl", langChosen: true, tips: false });
  });

  it("next on the last chapter ends the tour", async () => {
    const { b, host } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    for (let i = 0; i < TUTORIAL_CHAPTER_STEPS.length - 1; i++) host.client.send({ t: "tutorial", cmd: "next" });
    await tut(b, (s) => s.chapter === TUTORIAL_CHAPTER_STEPS.length - 1);
    host.client.send({ t: "tutorial", cmd: "next" });
    expect((await tut(b, (s) => !s.playing)).chapter).toBe(0);
  });

  it("a player who isn't the host is refused, for every command", async () => {
    const { b, host, other } = await lobbyWithBoard();
    for (const m of [{ t: "tutorial", cmd: "start" }, { t: "tutorialLang", lang: "tl" }, { t: "tutorialTips", on: false }] as const) {
      other.client.send(m);
      expect((await other.client.next("error")).reason).toBe("not_host");
    }
    host.client.send({ t: "tutorial", cmd: "start" });
    await tut(b, (s) => s.playing);
    other.client.send({ t: "tutorial", cmd: "stop" });
    expect((await other.client.next("error")).reason).toBe("not_host");
    await settle();
    expect(b.msgs.filter((m) => m.t === "tutorial")).toHaveLength(0);
  });

  it("a device on the join link without a seat, and the board, cannot control it", async () => {
    const { room, b } = await lobbyWithBoard();
    const joiner = await Client.open(room.roomId);
    joiner.send({ t: "hello", join: room.joinSecret });
    await joiner.next("welcome");
    joiner.send({ t: "tutorial", cmd: "start" });
    expect((await joiner.next("error")).reason).toBe("not_host");
    b.send({ t: "tutorial", cmd: "start" });
    expect((await b.next("error")).reason).toBe("not_host");
  });

  it("unknown commands, chapters and languages are refused", () => {
    for (const bad of [
      { t: "tutorial", cmd: "rewind" },
      { t: "tutorialLang", lang: "fil" },
      { t: "tutorialLang", lang: "" },
      { t: "tutorialTips", on: "yes" },
      { t: "tutorialStep", chapter: 99, step: 0 },
      { t: "tutorialStep", chapter: -1, step: 0 },
      { t: "tutorialStep", chapter: 1.5, step: 0 },
      { t: "tutorialTipPlayed", tip: "everything" },
    ])
      expect(parseClientMessage(JSON.stringify(bad))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: "tutorial", cmd: "next" }))).toEqual({ t: "tutorial", cmd: "next" });
  });

  it("start is refused during a game, and the game is unchanged", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await tut(b);
    const before = (await b.latestState()).public;
    players[0]!.client.send({ t: "tutorial", cmd: "start" });
    expect((await players[0]!.client.next("error")).reason).toBe("wrong_phase");
    await settle();
    expect(b.msgs.filter((m) => m.t === "tutorial")).toHaveLength(0);
    const again = await board(room);
    expect((await again.latestState()).public).toEqual(before);
  });
});

describe("steps come from the board (1.3)", () => {
  it("a phone's step is refused; a repeated or skipped step is refused; two boards move it on once", async () => {
    const { room, b, host } = await lobbyWithBoard();
    const b2 = await board(room);
    await tut(b2);
    host.client.send({ t: "tutorial", cmd: "start" });
    await tut(b, (s) => s.playing);
    await tut(b2, (s) => s.playing);
    host.client.send({ t: "tutorialStep", chapter: 0, step: 1 });
    expect((await host.client.next("error")).reason).toBe("not_allowed");
    b.send({ t: "tutorialStep", chapter: 0, step: 2 });
    expect((await b.next("error")).reason).toBe("not_allowed");
    b.send({ t: "tutorialStep", chapter: 0, step: 1 });
    b2.send({ t: "tutorialStep", chapter: 0, step: 1 });
    await tut(b, (s) => s.step === 1);
    expect((await b2.next("error")).reason).toBe("not_allowed");
    await settle();
    const again = await board(room);
    expect(await tut(again)).toMatchObject({ chapter: 0, step: 1 });
  });

  it("after a chapter's last line the next chapter starts; after the last line the tour ends", async () => {
    const { b, host } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    await tut(b, (s) => s.playing);
    const n = TUTORIAL_CHAPTER_STEPS[0]!;
    for (let i = 1; i < n; i++) {
      b.send({ t: "tutorialStep", chapter: 0, step: i });
      await tut(b, (s) => s.step === i);
    }
    b.send({ t: "tutorialStep", chapter: 1, step: 0 });
    await tut(b, (s) => s.chapter === 1);
    const last = TUTORIAL_CHAPTER_STEPS.length - 1;
    for (let i = 0; i < last - 1; i++) host.client.send({ t: "tutorial", cmd: "next" });
    await tut(b, (s) => s.chapter === last);
    for (let i = 1; i < TUTORIAL_CHAPTER_STEPS[last]!; i++) {
      b.send({ t: "tutorialStep", chapter: last, step: i });
      await tut(b, (s) => s.step === i);
    }
    b.send({ t: "tutorialStep", chapter: last + 1, step: 0 });
    expect((await tut(b, (s) => !s.playing)).chapter).toBe(0);
  });

  it("a paused tour does not move on", async () => {
    const { b, host } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    host.client.send({ t: "tutorial", cmd: "pause" });
    await tut(b, (s) => s.paused);
    b.send({ t: "tutorialStep", chapter: 0, step: 1 });
    expect((await b.next("error")).reason).toBe("not_allowed");
  });
});

describe("the game and the host (1.4)", () => {
  it("starting the game ends the tour at once", async () => {
    const { b, host } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    await tut(b, (s) => s.playing);
    expect((await host.client.act({ type: "start" })).ok).toBe(true);
    expect((await tut(b, (s) => !s.playing)).playing).toBe(false);
  });

  it("the host leaving stops the tour; the new host can start it again", async () => {
    const { b, host, other } = await lobbyWithBoard();
    host.client.send({ t: "tutorial", cmd: "start" });
    await tut(b, (s) => s.playing);
    expect((await host.client.act({ type: "leave", confirmed: true })).ok).toBe(true);
    await tut(b, (s) => !s.playing);
    other.client.send({ t: "tutorial", cmd: "start" });
    expect((await tut(b, (s) => s.playing)).playing).toBe(true);
  });
});

describe("first-time tips are remembered for the game", () => {
  it("the board records a tip once; a phone cannot; tips off records nothing", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await tut(b);
    b.send({ t: "tutorialTipPlayed", tip: "doubles" });
    expect((await tut(b, (s) => s.tipsPlayed.length > 0)).tipsPlayed).toEqual(["doubles"]);
    b.send({ t: "tutorialTipPlayed", tip: "doubles" });
    players[0]!.client.send({ t: "tutorialTipPlayed", tip: "offer" });
    expect((await players[0]!.client.next("error")).reason).toBe("not_allowed");
    players[0]!.client.send({ t: "tutorialTips", on: false });
    await tut(b, (s) => !s.tips);
    b.send({ t: "tutorialTipPlayed", tip: "presinto" });
    await settle();
    const again = await board(room);
    expect((await tut(again)).tipsPlayed).toEqual(["doubles"]);
  });
});
