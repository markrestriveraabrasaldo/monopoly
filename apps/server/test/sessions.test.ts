import { describe, expect, it } from "vitest";
import { Client, control, joinAs, settle, startedRoom } from "./helpers";

describe("seats and reconnecting (9.2)", () => {
  it("reconnects to the same seat with its state intact", async () => {
    const { room, players } = await startedRoom(3);
    const [ana] = players;
    const before = await ana!.client.latestState();
    ana!.client.close();
    await settle();
    const again = await Client.open(room.roomId);
    again.send({ t: "hello", seat: ana!.secret });
    const w = await again.next("welcome");
    expect(w).toMatchObject({ role: "seat", seat: ana!.seat });
    const st = await again.latestState();
    expect(st.private!.cash).toBe(before.private!.cash);
    expect(st.public.players.find((p) => p.id === ana!.seat)!.connected).toBe(true);
  });

  it("refuses an invalid seat secret without sending game data", async () => {
    const { room } = await startedRoom(2);
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", seat: "not-a-real-secret-at-all" });
    expect((await c.next("error")).reason).toBe("seat_invalid");
    expect(c.msgs.some((m) => m.t === "state")).toBe(false);
  });

  it("refuses a removed player", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    ben!.client.close();
    await settle();
    expect((await ana!.client.act({ type: "remove", seat: ben!.seat, confirmed: true })).ok).toBe(true);
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", seat: ben!.secret });
    expect((await c.next("error")).reason).toBe("seat_invalid");
  });

  it("moves a seat to a new device and invalidates the old secret", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    ana!.client.send({ t: "transfer", seat: ben!.seat });
    const code = await ana!.client.next("transferCode");
    expect(code.seat).toBe(ben!.seat);
    // only the host's phone got it
    await settle();
    expect(carla!.client.msgs.some((m) => m.t === "transferCode")).toBe(false);
    expect(ben!.client.msgs.some((m) => m.t === "transferCode")).toBe(false);

    const newPhone = await Client.open(room.roomId);
    newPhone.send({ t: "hello", transfer: code.code });
    const seated = await newPhone.next("seated");
    expect(seated.seat).toBe(ben!.seat);
    expect((await ben!.client.next("error")).reason).toBe("seat_invalid");

    const old = await Client.open(room.roomId);
    old.send({ t: "hello", seat: ben!.secret });
    expect((await old.next("error")).reason).toBe("seat_invalid");

    const reuse = await Client.open(room.roomId);
    reuse.send({ t: "hello", transfer: code.code });
    expect((await reuse.next("error")).reason).toBe("transfer_invalid");
  });

  it("refuses an expired transfer code and a transfer requested by a non-host", async () => {
    const { room, players, t0 } = await startedRoom(3);
    const [ana, ben] = players;
    ben!.client.send({ t: "transfer", seat: ana!.seat });
    expect((await ben!.client.next("error")).reason).toBe("not_host");

    ana!.client.send({ t: "transfer", seat: ben!.seat });
    const code = await ana!.client.next("transferCode");
    await control(room.roomId, { now: t0 + 2 * 60_000 + 1 });
    const late = await Client.open(room.roomId);
    late.send({ t: "hello", transfer: code.code });
    expect((await late.next("error")).reason).toBe("transfer_invalid");
  });

  it("refuses an action that names another player's seat", async () => {
    const { players } = await startedRoom(3);
    const [ana, ben] = players;
    const before = (await ana!.client.latestState()).private!.cash;
    const ack = await ben!.client.act({ type: "leave", seat: ana!.seat, confirmed: true } as never);
    expect(ack.ok).toBe(true);
    const after = await ana!.client.latestState();
    expect(after.public.players.find((p) => p.id === ana!.seat)!.inGame).toBe(true);
    expect(after.private!.cash).toBe(before);
  });
});

describe("kicked lobby players", () => {
  it("disconnects a kicked player and refuses their secret", async () => {
    const { createRoom } = await import("./helpers");
    const room = await createRoom();
    const ana = await joinAs(room, "Ana", "jeepney");
    const ben = await joinAs(room, "Ben", "bangka");
    expect((await ana.client.act({ type: "kick", seat: ben.seat })).ok).toBe(true);
    expect((await ben.client.next("error")).reason).toBe("seat_invalid");
    const c = await Client.open(room.roomId);
    c.send({ t: "hello", seat: ben.secret });
    expect((await c.next("error")).reason).toBe("seat_invalid");
  });
});

describe("reconnect when saving fails", () => {
  it("still sends the game to a reconnecting phone", async () => {
    const { runInDurableObject } = await import("cloudflare:test");
    const { stub, startedRoom: started } = await import("./helpers");
    const { room, players } = await started(2);
    const [, ben] = players;
    ben!.client.close();
    await settle();
    await runInDurableObject(stub(room.roomId), (instance: import("../src/room").RoomObject) => {
      instance.persist = () => {
        throw new Error("database is locked");
      };
    });
    const again = await Client.open(room.roomId);
    again.send({ t: "hello", seat: ben!.secret });
    await again.next("welcome");
    const st = await again.next("state");
    expect(st.private!.seat).toBe(ben!.seat);
  });
});
