import { runInDurableObject } from "cloudflare:test";
import { HOST_HANDOVER_MS, manilaContent, type CreatedRoom, type ServerMessage } from "@mte/engine";
import { describe, expect, it } from "vitest";
import type { RoomObject } from "../src/room";
import { parseClientMessage } from "../src/schema";
import { Client, board, control, joinAs, settle, startedRoom, stub, type Seated } from "./helpers";

type Msg<T extends ServerMessage["t"]> = Extract<ServerMessage, { t: T }>;

const ask = async (c: Client, extra: Record<string, unknown> = {}, id = "rm1") => {
  c.send({ t: "rematch", id, ...extra });
  return c.next("ack", (m) => m.id === id);
};

/** Ends the game as if time ran out, with the players still there. */
async function finish(roomId: string): Promise<void> {
  await runInDurableObject(stub(roomId), async (room: RoomObject) => {
    const r = room as unknown as { snap: { state: Record<string, unknown> & { players: { id: string }[] }; lastActivity: number }; persist: (s: unknown) => void; broadcast: (e: unknown[]) => void };
    const state = structuredClone(r.snap.state);
    Object.assign(state, { phase: "ended", endReason: "timeLimit", winners: [state.players[0]!.id], turn: null });
    r.snap = { state, lastActivity: r.snap.lastActivity };
    r.persist(r.snap);
    r.broadcast([]);
  });
}

const seatIn = async (m: Msg<"rematchSeat">): Promise<Client> => {
  const c = await Client.open(m.roomId);
  c.send({ t: "hello", seat: m.seatSecret });
  await c.next("welcome", (w) => w.role === "seat");
  return c;
};

const say = (c: Client, yes: boolean, more: Record<string, unknown> = {}) => c.send({ t: "rematchAnswer", yes, ...more });

/** A finished game of `n`, its board, and the rematch with the host's phone already in it. */
async function rematch(n = 3): Promise<{ old: CreatedRoom; players: Seated[]; tv: Client; next: CreatedRoom; newTv: Client; host: Client }> {
  const { room, players } = await startedRoom(n);
  const tv = await board(room);
  await finish(room.roomId);
  expect((await ask(players[0]!.client)).ok).toBe(true);
  const next = await tv.next("rematchBoard");
  const host = await seatIn(await players[0]!.client.next("rematchSeat"));
  return { old: room, players, tv, next, newTv: await board(next), host };
}

const invited = async (c: Client) => {
  await settle();
  return (c.msgs.filter((m) => m.t === "rematchLobby").at(-1) as Msg<"rematchLobby"> | undefined)?.invited;
};

describe("rematch messages", () => {
  it("accepts the request and the answers, and refuses malformed ones", () => {
    expect(parseClientMessage('{"t":"rematch","id":"a"}')).toEqual({ t: "rematch", id: "a" });
    expect(parseClientMessage('{"t":"rematchAnswer","yes":true}')).toEqual({ t: "rematchAnswer", yes: true });
    expect(parseClientMessage('{"t":"rematch"}')).toBeNull();
    expect(parseClientMessage('{"t":"rematchAnswer","yes":"yes"}')).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: "rematchAnswer", yes: true, nickname: "x".repeat(65) }))).toBeNull();
  });
});

describe("the host starts a rematch", () => {
  it("after a game: opens one room with the host in it, and invites everyone else", async () => {
    const { players, newTv, host } = await rematch();
    const [, ben, carla] = players;
    for (const p of [ben!, carla!]) expect(await p.client.next("rematchInvite")).toMatchObject({ from: "Ana", answer: "deciding", started: false });
    const st = await host.latestState();
    expect(st.public.phase).toBe("lobby");
    expect(st.public.players.map((p) => [p.nickname, p.token, p.connected])).toEqual([["Ana", "jeepney", true]]);
    expect(st.public.host).toBe(st.private!.seat);
    expect(await invited(newTv)).toEqual([
      { nickname: "Ben", token: "tricycle", answer: "deciding" },
      { nickname: "Carla", token: "bangka", answer: "deciding" },
    ]);
  });

  it("in the middle of a game: needs the confirmation, then ends the game without a winner", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    const [ana, ben] = players;
    expect(await ask(ana!.client)).toMatchObject({ ok: false, reason: "needs_confirmation" });
    expect((await ben!.client.latestState()).public.phase).toBe("playing");
    expect((await ask(ana!.client, { confirmed: true }, "rm2")).ok).toBe(true);
    expect((await ben!.client.latestState()).public).toMatchObject({ phase: "ended", endReason: "newGame", winners: [] });
    expect(await ben!.client.next("rematchInvite")).toMatchObject({ from: "Ana" });
    await tv.next("rematchBoard");
  });

  it("tells the board and phones where to go before it says the game closed", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    await settle();
    tv.clear();
    players[1]!.client.clear();
    await ask(players[0]!.client, { confirmed: true });
    await settle();
    expect(tv.msgs.map((m) => m.t).indexOf("rematchBoard")).toBeLessThan(tv.msgs.map((m) => m.t).indexOf("state"));
    const t = players[1]!.client.msgs.map((m) => m.t);
    expect(t.indexOf("rematchInvite")).toBeLessThan(t.indexOf("state"));
  });

  it("asked twice at once, opens only one room", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    await finish(room.roomId);
    const [a, b] = await Promise.all([ask(players[0]!.client, {}, "x1"), ask(players[0]!.client, {}, "x2")]);
    expect([a.ok, b.ok]).toEqual([true, true]);
    expect((await ask(players[0]!.client, {}, "x3")).ok).toBe(true);
    await settle();
    expect(new Set(tv.msgs.filter((m) => m.t === "rematchBoard").map((m) => (m as Msg<"rematchBoard">).roomId)).size).toBe(1);
    const seats = players[0]!.client.msgs.filter((m) => m.t === "rematchSeat") as Msg<"rematchSeat">[];
    expect(new Set(seats.map((m) => m.seatSecret)).size).toBe(1);
  });

  it("is refused for another player, the board and a lobby, and changes nothing", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    expect(await ask(players[1]!.client, { confirmed: true })).toMatchObject({ ok: false, reason: "not_host" });
    expect(await ask(tv, { confirmed: true })).toMatchObject({ ok: false, reason: "not_allowed" });
    expect((await players[0]!.client.latestState()).public.phase).toBe("playing");
    expect(players[0]!.client.msgs.some((m) => m.t === "rematchInvite")).toBe(false);
    const { host } = await rematch(2);
    expect(await ask(host, { confirmed: true })).toMatchObject({ ok: false, reason: "wrong_phase" });
  });

  it("is refused once the board has opened another game", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    await finish(room.roomId);
    tv.send({ t: "closeForNewGame" });
    await settle();
    expect(await ask(players[0]!.client)).toMatchObject({ ok: false, reason: "game_over" });
  });

  it("keeps a running game going when the new room cannot be made, and can be tried again", async () => {
    const { room, players } = await startedRoom(2);
    await runInDurableObject(stub(room.roomId), (r: RoomObject) => {
      const env = (r as unknown as { env: Env }).env;
      (r as unknown as { realEnv: Env }).realEnv = env;
      (r as unknown as { env: unknown }).env = { ...env, LIMITER: env.LIMITER, ROOMS: { getByName: () => ({ createRematch: () => Promise.reject(new Error("down")) }) } };
    });
    expect(await ask(players[0]!.client, { confirmed: true })).toMatchObject({ ok: false, reason: "try_again" });
    expect((await players[1]!.client.latestState()).public.phase).toBe("playing");
    expect(players[1]!.client.msgs.some((m) => m.t === "rematchInvite")).toBe(false);
    await runInDurableObject(stub(room.roomId), (r: RoomObject) => {
      (r as unknown as { env: Env }).env = (r as unknown as { realEnv: Env }).realEnv;
    });
    expect((await ask(players[0]!.client, { confirmed: true }, "again")).ok).toBe(true);
  });

  it("carries over the timers, sound, music and motion", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    const ana = players[0]!.client;
    ana.send({ t: "sound", on: false, level: 3 });
    ana.send({ t: "music", playlist: "PLabcdefghij1234", level: 7 });
    ana.send({ t: "motion", level: "simple" });
    ana.send({ t: "tutorialLang", lang: "tl" });
    await settle();
    await runInDurableObject(stub(room.roomId), (r: RoomObject) => {
      (r as unknown as { snap: { state: { settings: unknown } } }).snap.state.settings = { turnSeconds: 0, timeLimitMinutes: 60, auctions: false };
    });
    await ask(ana, { confirmed: true });
    const c = await board(await tv.next("rematchBoard"));
    expect((await c.latestState()).public.settings).toEqual({ turnSeconds: 0, timeLimitMinutes: 60, auctions: false });
    expect(await c.next("sound")).toEqual({ t: "sound", on: false, level: 3 });
    expect(await c.next("music")).toMatchObject({ playlist: "PLabcdefghij1234", level: 7 });
    expect((await c.next("motion")).level).toBe("simple");
    expect((await c.next("tutorial")).state).toMatchObject({ lang: "tl", langChosen: true, playing: false });
  });

  it("refuses to make a room with settings that are not allowed", async () => {
    const id = "r".repeat(24);
    const made = await runInDurableObject(stub(id), async (r: RoomObject) => {
      try {
        return await r.createRematch(
          { roomId: id, joinSecret: "j".repeat(20), boardSecret: "b".repeat(20) },
          { from: "x", settings: { turnSeconds: 7, timeLimitMinutes: 60, auctions: true }, prefs: {}, host: { nickname: "Ana", token: "jeepney", secret: "s".repeat(20) }, invited: [] },
        );
      } catch (e) {
        return String(e);
      }
    });
    expect(made).toContain("invalid_setting");
    const c = await Client.open(id);
    c.send({ t: "hello", join: "j".repeat(20) });
    expect((await c.next("error")).reason).toBe("room_not_found");
  });

  it("gives an invitation to bankrupt players, not to ones who left", async () => {
    const { room, players } = await startedRoom(4);
    const [ana, ben, carla, dodong] = players;
    await ben!.client.act({ type: "leave", confirmed: true });
    await runInDurableObject(stub(room.roomId), (r: RoomObject) => {
      const p = (r as unknown as { snap: { state: { players: { id: string; inGame: boolean; outReason: string | null }[] } } }).snap.state.players.find((x) => x.id === carla!.seat)!;
      p.inGame = false;
      p.outReason = "bankrupt";
    });
    await ask(ana!.client, { confirmed: true });
    await carla!.client.next("rematchInvite");
    await dodong!.client.next("rematchInvite");
    expect(ben!.client.msgs.some((m) => m.t === "rematchInvite")).toBe(false);
  });

  it("reaches a phone and a board that connect later", async () => {
    const { room, players } = await startedRoom(2);
    const ben = players[1]!;
    ben.client.close();
    await settle();
    await ask(players[0]!.client, { confirmed: true });
    const back = await Client.open(room.roomId);
    back.send({ t: "hello", seat: ben.secret });
    expect(await back.next("rematchInvite")).toMatchObject({ from: "Ana", answer: "deciding" });
    expect((await (await board(room)).next("rematchBoard")).roomId).toHaveLength(24);
  });
});

describe("answering", () => {
  it("yes: takes a seat with the same name and vehicle, and everyone sees it", async () => {
    const { players, newTv } = await rematch();
    say(players[1]!.client, true);
    const ben = await seatIn(await players[1]!.client.next("rematchSeat"));
    const st = await ben.latestState();
    expect(st.public.players.map((p) => [p.nickname, p.token])).toEqual([["Ana", "jeepney"], ["Ben", "tricycle"]]);
    expect(st.private!.seat).not.toBe(players[1]!.seat);
    expect(await invited(newTv)).toEqual([{ nickname: "Carla", token: "bangka", answer: "deciding" }]);
    // The old seat's secret is not a key to the new room.
    const c = await Client.open(st.public.players.length ? (await rematchRoom(players[1]!.client, ben)) : "");
    c.send({ t: "hello", seat: players[1]!.secret });
    expect((await c.next("error")).reason).toBe("seat_invalid");
  });

  it("yes twice leads to the same seat", async () => {
    const { players, host } = await rematch(2);
    const ben = players[1]!.client;
    say(ben, true);
    say(ben, true);
    const a = await ben.next("rematchSeat");
    const b = await ben.next("rematchSeat");
    expect(b.seatSecret).toBe(a.seatSecret);
    expect((await host.latestState()).public.players).toHaveLength(2);
  });

  it("no: shows on the board, frees the vehicle, and can become a yes", async () => {
    const { players, newTv, next } = await rematch(2);
    const ben = players[1]!.client;
    say(ben, false);
    await ben.next("rematchInvite", (m) => m.answer === "no");
    expect(await invited(newTv)).toEqual([{ nickname: "Ben", token: "tricycle", answer: "no" }]);
    await joinAs(next, "Elena", "tricycle");
    say(ben, true);
    const refused = await ben.next("rematchRefused");
    expect(refused).toMatchObject({ reason: "token_taken", taken: { tokens: ["jeepney", "tricycle"] } });
    say(ben, true, { nickname: "Ben", token: "kalesa" });
    const seated = await seatIn(await ben.next("rematchSeat"));
    expect((await seated.latestState()).public.players.map((p) => p.token)).toEqual(["jeepney", "tricycle", "kalesa"]);
    expect(await invited(newTv)).toEqual([]);
  });

  it("keeps an undecided player's name and vehicle from someone who scans", async () => {
    const { next } = await rematch(2);
    const c = await Client.open(next.roomId);
    c.send({ t: "hello", join: next.joinSecret });
    expect((await c.next("rematchLobby")).invited).toHaveLength(1);
    c.send({ t: "join", nickname: " ben ", token: "kalesa" });
    expect((await c.next("error")).reason).toBe("nickname_taken");
    c.send({ t: "join", nickname: "Elena", token: "tricycle" });
    expect((await c.next("error")).reason).toBe("token_taken");
  });

  it("is refused for the host, the board and a game without a rematch", async () => {
    const { players, tv } = await rematch(2);
    for (const c of [players[0]!.client, tv]) {
      say(c, true);
      expect((await c.next("error")).reason).toBe("not_allowed");
    }
    const other = await startedRoom(2);
    say(other.players[1]!.client, true);
    expect((await other.players[1]!.client.next("error")).reason).toBe("not_allowed");
  });

  it("someone removed from the lobby counts as a no and may come back", async () => {
    const { players, host, newTv } = await rematch(2);
    const ben = players[1]!.client;
    say(ben, true);
    const first = await seatIn(await ben.next("rematchSeat"));
    const seat = (await first.latestState()).private!.seat;
    expect((await host.act({ type: "kick", seat })).ok).toBe(true);
    expect(await invited(newTv)).toEqual([{ nickname: "Ben", token: "tricycle", answer: "no" }]);
    say(ben, true);
    await seatIn(await ben.next("rematchSeat"));
    expect((await host.latestState()).public.players).toHaveLength(2);
  });

  it("a full room says so, and the invited player can still decline", async () => {
    const { players, next } = await rematch(2);
    // The last vehicle left is Ben's: it goes to whoever comes first, so an invitation never blocks a seat.
    const others = manilaContent.tokens.map((t) => t.id).filter((t) => t !== "jeepney" && t !== "tricycle");
    for (const [i, t] of [...others, "tricycle"].entries()) await joinAs(next, `P${i}`, t);
    const ben = players[1]!.client;
    say(ben, true);
    expect((await ben.next("rematchRefused")).reason).toBe("room_full");
    say(ben, false);
    await ben.next("rematchInvite", (m) => m.answer === "no");
  });
});

describe("the new game starts", () => {
  it("without someone who never answered; their phone is told, and it is too late to join", async () => {
    const { players, host, newTv } = await rematch(3);
    const [, ben, carla] = players;
    say(ben!.client, true);
    await ben!.client.next("rematchSeat");
    expect((await host.act({ type: "start" })).ok).toBe(true);
    expect(await carla!.client.next("rematchInvite", (m) => m.started)).toMatchObject({ answer: "deciding" });
    expect(await invited(newTv)).toBeNull();
    say(carla!.client, true);
    expect((await carla!.client.next("rematchRefused")).reason).toBe("game_in_progress");
    expect((await host.latestState()).public.players).toHaveLength(2);
    // Ben's old page still leads to Ben's seat.
    say(ben!.client, true);
    expect((await ben!.client.next("rematchSeat")).roomId).toHaveLength(24);
  });

  it("needs a second player", async () => {
    const { host } = await rematch(2);
    expect((await host.act({ type: "start" })).ok).toBe(false);
  });
});

describe("the host role after the game", () => {
  it("passes on after 2 minutes, so someone else can start the rematch", async () => {
    const { room, players, t0 } = await startedRoom(2);
    await finish(room.roomId);
    players[0]!.client.close();
    await settle();
    await control(room.roomId, { now: t0 + HOST_HANDOVER_MS + 1000 });
    await runInDurableObject(stub(room.roomId), (r: RoomObject) => r.alarm());
    expect((await players[1]!.client.latestState()).public.host).toBe(players[1]!.seat);
    expect((await ask(players[1]!.client)).ok).toBe(true);
  });

  it("an empty room does not keep waking up", async () => {
    const { room, players } = await startedRoom(2);
    await finish(room.roomId);
    for (const p of players) p.client.close();
    await settle();
    const next = await runInDurableObject(stub(room.roomId), (r: RoomObject) => {
      const x = r as unknown as { nextAlarm: () => number; now: () => number };
      return x.nextAlarm() - x.now();
    });
    expect(next).toBeGreaterThan(60 * 60_000);
  });
});

/** The room a seated client is in, from the invitation its old page got. */
async function rematchRoom(oldPage: Client, _seated: Client): Promise<string> {
  return (await oldPage.next("rematchInvite")).roomId;
}

describe("changing a name or vehicle in the rematch's lobby", () => {
  const change = async (c: Client, nickname: string, token: string, id: string) => {
    c.send({ t: "act", id, action: { type: "changeMe", nickname, token } });
    return c.next("ack", (m) => m.id === id);
  };

  it("works for the host and for someone who said yes, but not with what is kept for an undecided player", async () => {
    const { players, newTv, host } = await rematch();
    const [, ben] = players;
    say(ben!.client, true);
    const newBen = await seatIn(await ben!.client.next("rematchSeat"));
    expect(await change(host, "Annie", "taxi", "c1")).toMatchObject({ ok: true });
    // Ana's old vehicle is free again.
    expect(await change(newBen, "Ben", "jeepney", "c2")).toMatchObject({ ok: true });
    expect(await change(newBen, "Ben", "bangka", "c3")).toMatchObject({ ok: false, reason: "token_taken" });
    expect(await change(newBen, "carla", "jeepney", "c4")).toMatchObject({ ok: false, reason: "nickname_taken" });
    await settle();
    expect((await newTv.latestState()).public.players.map((p) => [p.nickname, p.token])).toEqual([["Annie", "taxi"], ["Ben", "jeepney"]]);
  });

  it("is refused from the board", async () => {
    const { newTv } = await rematch();
    expect(await change(newTv, "Tv", "taxi", "c1")).toMatchObject({ ok: false, reason: "not_allowed" });
  });
});

describe("New game with same players, pressed on the board", () => {
  const askedNow = async (c: Client, waiting: boolean) => expect(await c.next("rematchAsked")).toEqual({ t: "rematchAsked", waiting });

  it("asks and starts nothing, and the host's no is shown on the board", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    tv.send({ t: "askRematch" });
    await askedNow(tv, true);
    await askedNow(players[0]!.client, true);
    expect((await players[1]!.client.latestState()).public.phase).toBe("playing");
    expect(tv.msgs.some((m) => m.t === "rematchBoard")).toBe(false);
    players[0]!.client.send({ t: "keepPlaying" });
    await askedNow(tv, false);
  });

  it("waits for a host whose phone is away, and for a board that is refreshed, until it is answered", async () => {
    const { room, players } = await startedRoom(2);
    const tv = await board(room);
    const [ana] = players;
    ana!.client.close();
    await settle();
    tv.send({ t: "askRematch" });
    await askedNow(tv, true);
    const back = await Client.open(room.roomId);
    back.send({ t: "hello", seat: ana!.secret });
    await askedNow(back, true);
    await askedNow(await board(room), true);
    expect((await ask(back, { confirmed: true })).ok).toBe(true);
    const later = await board(room);
    await later.next("rematchBoard");
    expect(later.msgs.some((m) => m.t === "rematchAsked")).toBe(false);
  });

  it("is refused from a phone, and only the host may answer", async () => {
    const { room, players } = await startedRoom(2);
    const ben = players[1]!.client;
    ben.send({ t: "askRematch" });
    expect(await ben.next("error")).toMatchObject({ reason: "not_allowed" });
    const tv = await board(room);
    tv.send({ t: "askRematch" });
    await askedNow(tv, true);
    ben.clear();
    ben.send({ t: "keepPlaying" });
    expect(await ben.next("error")).toMatchObject({ reason: "not_host" });
    await askedNow(await board(room), true);
  });
});

describe("cancelling a rematch from its QR page (easier-tv-use 2.1)", () => {
  it("tells those who have not answered, and nobody is led to the deleted room", async () => {
    const { old, players, next, newTv, host } = await rematch(3);
    newTv.send({ t: "cancelLobby" });
    expect(await host.next("error")).toMatchObject({ reason: "game_cancelled", fatal: true });
    expect(await players[1]!.client.next("rematchInvite", (m) => m.cancelled === true)).toMatchObject({ roomId: next.roomId });
    say(players[1]!.client, true);
    expect(await players[1]!.client.next("error")).toMatchObject({ reason: "not_allowed" });
    expect(await ask(players[0]!.client, {}, "again")).toMatchObject({ ok: false, reason: "game_cancelled" });
    const tv = await board(old);
    await settle();
    expect(tv.msgs.some((m) => m.t === "rematchBoard")).toBe(false);
  });
});
