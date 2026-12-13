import { describe, expect, it } from "vitest";
import { Client, control, settle, startedRoom } from "./helpers";

async function joinLinkDevice(roomId: string, joinSecret: string): Promise<Client> {
  const c = await Client.open(roomId);
  c.send({ t: "hello", join: joinSecret });
  await c.next("welcome");
  return c;
}

describe("rejoin from the board's QR with host approval (14.2)", () => {
  it("offers only disconnected players and seats the device when the host allows", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    const before = (await carla!.client.latestState()).private!.cash;
    carla!.client.close();
    await settle();

    const phone = await joinLinkDevice(room.roomId, room.joinSecret);
    const options = await phone.next("rejoinOptions");
    expect(options.players).toEqual([{ seat: carla!.seat, nickname: "Carla", token: "bangka" }]);

    phone.send({ t: "rejoin", seat: carla!.seat });
    const pending = await phone.next("rejoinPending");
    expect(pending.seat).toBe(carla!.seat);
    const req = await ana!.client.next("rejoinRequest");
    expect(req.seat).toBe(carla!.seat);
    await settle();
    expect(ben!.client.msgs.some((m) => m.t === "rejoinRequest")).toBe(false);
    expect(phone.msgs.some((m) => m.t === "state")).toBe(false);

    ana!.client.send({ t: "rejoinAnswer", requestId: req.requestId, allow: true });
    const seated = await phone.next("seated");
    expect(seated.seat).toBe(carla!.seat);
    await phone.next("welcome", (m) => m.role === "seat");
    const st = await phone.latestState();
    expect(st.private!.cash).toBe(before);
    expect(st.public.players.find((p) => p.id === carla!.seat)!.connected).toBe(true);
    await ana!.client.next("rejoinClosed", (m) => m.requestId === req.requestId);

    const old = await Client.open(room.roomId);
    old.send({ t: "hello", seat: carla!.secret });
    expect((await old.next("error")).reason).toBe("seat_invalid");
    const again = await Client.open(room.roomId);
    again.send({ t: "hello", seat: seated.seatSecret });
    expect((await again.next("welcome")).seat).toBe(carla!.seat);
  });

  it("tells the device when the host denies, and leaves the seat alone", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, , carla] = players;
    carla!.client.close();
    await settle();
    const phone = await joinLinkDevice(room.roomId, room.joinSecret);
    await phone.next("rejoinOptions");
    phone.send({ t: "rejoin", seat: carla!.seat });
    const req = await ana!.client.next("rejoinRequest");
    ana!.client.send({ t: "rejoinAnswer", requestId: req.requestId, allow: false });
    expect((await phone.next("error")).reason).toBe("rejoin_denied");
    await settle();
    expect(phone.msgs.some((m) => m.t === "state" || m.t === "seated")).toBe(false);
    const back = await Client.open(room.roomId);
    back.send({ t: "hello", seat: carla!.secret });
    expect((await back.next("welcome")).seat).toBe(carla!.seat);
  });

  it("refuses a request for a connected player without asking the host", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben] = players;
    const phone = await joinLinkDevice(room.roomId, room.joinSecret);
    expect((await phone.next("rejoinOptions")).players).toEqual([]);
    phone.send({ t: "rejoin", seat: ben!.seat });
    expect((await phone.next("error")).reason).toBe("player_connected");
    await settle();
    expect(ana!.client.msgs.some((m) => m.t === "rejoinRequest")).toBe(false);
  });

  it("lets a request lapse after 2 minutes", async () => {
    const { room, players, t0 } = await startedRoom(3);
    const [ana, , carla] = players;
    carla!.client.close();
    await settle();
    const phone = await joinLinkDevice(room.roomId, room.joinSecret);
    await phone.next("rejoinOptions");
    phone.send({ t: "rejoin", seat: carla!.seat });
    const req = await ana!.client.next("rejoinRequest");
    await control(room.roomId, { now: t0 + 2 * 60_000 + 1 });
    ana!.client.send({ t: "rejoinAnswer", requestId: req.requestId, allow: true });
    expect((await phone.next("error")).reason).toBe("rejoin_expired");
    expect((await ana!.client.next("error")).reason).toBe("rejoin_expired");
    await settle();
    expect(phone.msgs.some((m) => m.t === "seated")).toBe(false);
    // The device can ask again.
    phone.send({ t: "rejoin", seat: carla!.seat });
    expect((await phone.next("rejoinPending")).seat).toBe(carla!.seat);
  });

  it("refuses an answer from a player who is not the host", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, ben, carla] = players;
    carla!.client.close();
    await settle();
    const phone = await joinLinkDevice(room.roomId, room.joinSecret);
    await phone.next("rejoinOptions");
    phone.send({ t: "rejoin", seat: carla!.seat });
    const req = await ana!.client.next("rejoinRequest");
    ben!.client.send({ t: "rejoinAnswer", requestId: req.requestId, allow: true });
    expect((await ben!.client.next("error")).reason).toBe("not_host");
    await settle();
    expect(phone.msgs.some((m) => m.t === "seated")).toBe(false);
    // Still open for the host.
    ana!.client.send({ t: "rejoinAnswer", requestId: req.requestId, allow: true });
    expect((await phone.next("seated")).seat).toBe(carla!.seat);
  });

  it("shows open requests to the host after the host reconnects", async () => {
    const { room, players } = await startedRoom(3);
    const [ana, , carla] = players;
    carla!.client.close();
    await settle();
    const phone = await joinLinkDevice(room.roomId, room.joinSecret);
    await phone.next("rejoinOptions");
    phone.send({ t: "rejoin", seat: carla!.seat });
    await ana!.client.next("rejoinRequest");
    ana!.client.close();
    await settle();
    const host = await Client.open(room.roomId);
    host.send({ t: "hello", seat: ana!.secret });
    expect((await host.next("rejoinRequest")).seat).toBe(carla!.seat);
  });
});
