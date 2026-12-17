import { describe, expect, it } from "vitest";
import { squareIndex as place, type ServerMessage } from "@mte/engine";
import { Client, board, control, createRoom, diceRandom, joinAs, settle, startedRoom } from "./helpers";

const cashFields = (m: unknown): number[] => {
  const found: number[] = [];
  const walk = (x: unknown, key?: string) => {
    if (Array.isArray(x)) x.forEach((v) => walk(v));
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, k);
    else if (key === "cash" && typeof x === "number") found.push(x);
  };
  walk(m);
  return found;
};

describe("projections (10.1)", () => {
  it("sends each phone only its own cash and the board none", async () => {
    const { room, players } = await startedRoom(3);
    const b = await board(room);
    await control(room.roomId, { random: diceRandom(3, 4) });
    await players[0]!.client.act({ type: "roll" });
    await players[0]!.client.act({ type: "buy", confirmed: true });
    await settle();
    const anaState = await players[0]!.client.latestState();
    expect(anaState.private).toMatchObject({ seat: players[0]!.seat, cash: 14200 });
    expect(JSON.stringify(anaState.public)).not.toMatch(/"cash"/);
    const benState = await players[1]!.client.latestState();
    expect(benState.private!.cash).toBe(15000);
    expect(cashFields(benState)).toEqual([15000]);
    const boardState = await b.latestState();
    expect(boardState.private).toBeNull();
    expect(cashFields(boardState)).toEqual([]);
  });

  it("reveals totals to everyone only after the game ends", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    await players[0]!.client.act({ type: "pause" });
    expect((await b.latestState()).public.results).toBeNull();
    await players[0]!.client.act({ type: "resume" });
    expect((await players[1]!.client.act({ type: "leave", confirmed: true })).ok).toBe(true);
    await settle();
    const st = await b.latestState();
    expect(st.public.phase).toBe("ended");
    expect(st.public.results).toEqual([{ id: players[0]!.seat, cash: 15000, netWorth: 15000 }]);
    expect(room.roomId).toBeTruthy();
  });
});

describe("board connections (10.2)", () => {
  it("is read-only", async () => {
    const { room, players } = await startedRoom(2);
    const b = await board(room);
    const ack = (await (async () => {
      b.send({ t: "act", id: "b1", action: { type: "roll" } });
      return b.next("ack");
    })()) as Extract<ServerMessage, { t: "ack" }>;
    expect(ack).toMatchObject({ ok: false, reason: "not_allowed" });
    const st = await players[0]!.client.latestState();
    expect(st.public.turn!.rolled).toBe(false);
  });

  it("cannot be opened with the join code once the game has started, or with a wrong secret", async () => {
    const { room } = await startedRoom(2);
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", board: room.joinSecret });
    expect((await c.next("error")).reason).toBe("room_not_found");
    expect(c.msgs.some((m) => m.t === "state")).toBe(false);
    const d = await Client.open(room.roomId);
    d.send({ t: "hello", join: room.joinSecret });
    await d.next("rejoinOptions");
    await settle();
    expect(d.msgs.some((m) => m.t === "state")).toBe(false);
  });
});

describe("history and trade privacy (10.3)", () => {
  it("shows rent amounts, hides trade cash and keeps the open offer between its parties", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const b = await board(room);
    await control(room.roomId, { random: diceRandom(3, 4) });
    await ana!.client.act({ type: "roll" });
    await ana!.client.act({ type: "buy", confirmed: true });
    await settle();
    b.clear();
    carla!.client.clear();
    expect((await ana!.client.act({ type: "offer", to: ben!.seat, give: { properties: [place("Baclaran")], cash: 0, releaseCards: [] }, get: { properties: [], cash: 777, releaseCards: [] } })).ok).toBe(true);
    await settle();
    const benState = await ben!.client.latestState();
    expect(benState.private!.offers).toMatchObject([{ from: ana!.seat, get: { cash: 777 } }]);
    const carlaState = await carla!.client.latestState();
    expect(carlaState.private!.offers).toEqual([]);
    expect(JSON.stringify(carla!.client.msgs)).not.toContain("777");
    expect(JSON.stringify(b.msgs)).not.toContain("777");

    expect((await ben!.client.act({ type: "acceptOffer", offer: 1, confirmed: true })).ok).toBe(true);
    await settle();
    const boardMsgs = JSON.stringify(b.msgs);
    expect(boardMsgs).toContain('"type":"traded"');
    expect(boardMsgs).not.toContain("777");
    // Everyone learns that cash was part of the deal, never how much.
    expect(boardMsgs).toMatch(/"bGave":\{[^}]*"cash":true/);
    expect(JSON.stringify(carla!.client.msgs)).not.toContain("777");

    // rent is public with its amount
    await ana!.client.act({ type: "endTurn" });
    await control(room.roomId, { random: diceRandom(3, 4) });
    b.clear();
    await ben!.client.act({ type: "roll" });
    await ben!.client.act({ type: "endTurn" });
    await control(room.roomId, { random: diceRandom(3, 4) });
    await carla!.client.act({ type: "roll" });
    await settle();
    const rent = b.msgs
      .flatMap((m) => (m.t === "state" ? m.events : []))
      .find((e) => e.type === "rentPaid");
    expect(rent).toMatchObject({ from: carla!.seat, to: ben!.seat, amount: 60 });
  });

  it("refuses a third party acting on the open offer", async () => {
    const { players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    await ana!.client.act({ type: "offer", to: ben!.seat, give: { properties: [], cash: 10, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } });
    expect(await carla!.client.act({ type: "acceptOffer", offer: 1, confirmed: true })).toMatchObject({ ok: false, reason: "not_party" });
  });

  it("two offers at once: each sender sees only their own, and the closing reason reaches only its two players", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const b = await board(room);
    const offer = (cash: number) => ({ type: "offer" as const, to: ana!.seat, give: { properties: [], cash, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } });
    expect((await ben!.client.act(offer(1111))).ok).toBe(true);
    expect((await carla!.client.act(offer(2222))).ok).toBe(true);
    await settle();
    expect((await ana!.client.latestState()).private!.offers.map((o) => o.give.cash)).toEqual([1111, 2222]);
    expect((await b.latestState()).public.openOffers).toHaveLength(2);
    expect((await ana!.client.act({ type: "declineOffer", offer: 1 })).ok).toBe(true);
    expect(await ana!.client.act({ type: "acceptOffer", offer: 1, confirmed: true })).toMatchObject({ ok: false, reason: "no_offer" });
    await settle();
    expect((await ben!.client.latestState()).private!.closedOffers).toMatchObject([{ why: "declined" }]);
    expect((await carla!.client.latestState()).private!.closedOffers).toEqual([]);
    expect(JSON.stringify(ben!.client.msgs)).not.toContain("2222");
    expect(JSON.stringify(carla!.client.msgs)).not.toContain("1111");
    expect(JSON.stringify(b.msgs)).not.toMatch(/1111|2222|closedOffers/);
  });

  it("a trade between two waiting players: agreed once however often it is accepted, and others learn only who", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const b = await board(room);
    expect((await ben!.client.act({ type: "offer", to: carla!.seat, give: { properties: [], cash: 3333, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } })).ok).toBe(true);
    const accept = { type: "acceptOffer" as const, offer: 1, confirmed: true };
    const both = await Promise.all([carla!.client.act(accept), carla!.client.act(accept)]);
    expect(both.map((r) => r.ok).sort()).toEqual([false, true]);
    await settle();
    expect((await b.latestState()).public.agreed).toEqual([{ from: ben!.seat, to: carla!.seat }]);
    expect((await carla!.client.latestState()).private!.agreed).toMatchObject([{ give: { cash: 3333 } }]);
    expect((await ana!.client.latestState()).private!.agreed).toEqual([]);
    expect(JSON.stringify(b.msgs) + JSON.stringify(ana!.client.msgs)).not.toContain("3333");
  });

  it("refuses an answer with no offer number, or one that is not a whole number above zero", async () => {
    const { players } = await startedRoom(2);
    const c = players[0]!.client;
    for (const offer of [undefined, null, 0, -1, 1.5, "1"]) {
      c.clear();
      c.send({ t: "act", id: 1, action: { type: "declineOffer", offer } } as never);
      expect((await c.next("error")).reason).toBe("bad_message");
    }
  });

  it("never puts secrets or codes into the history", async () => {
    const room = await createRoom();
    const b = await board(room);
    const ana = await joinAs(room, "Ana", "jeepney");
    await joinAs(room, "Ben", "bangka");
    await ana.client.act({ type: "start" });
    await settle();
    const all = JSON.stringify(b.msgs);
    expect(all).not.toContain(room.joinSecret);
    expect(all).not.toContain(room.boardSecret);
    expect(all).not.toContain(ana.secret);
  });
});

describe("rooms are separate (10.4)", () => {
  it("does not accept a seat from one room in another", async () => {
    const a = await startedRoom(2);
    const other = await startedRoom(2);
    const c = await Client.open(other.room.roomId);
    c.send({ t: "hello", seat: a.players[0]!.secret });
    expect((await c.next("error")).reason).toBe("seat_invalid");
    const d = await Client.open(other.room.roomId);
    d.send({ t: "hello", board: a.room.boardSecret });
    expect((await d.next("error")).reason).toBe("room_not_found");
  });
});
