import { describe, expect, it } from "vitest";
import { manilaContent as C } from "../src/content/manila";
import type { Action } from "../src/types";
import { lobby, place, started, types } from "./helpers";

const START = C.startingCash;

describe("disconnected player's turn", () => {
  it("waits without running the timer and offers the host a skip", () => {
    const g = started(3);
    const ev = g.do(null, { type: "disconnect", seat: "p1" });
    expect(types(ev)).toContain("waiting");
    g.tick(300_000);
    expect(g.turnPlayer).toBe("p1");
    expect(g.state.clocks.turnRemainingMs).toBe(90_000);
  });

  it("lets the host skip safely without counting it as an auto-played turn", () => {
    const g = started(3);
    g.do("p1", { type: "handHost", seat: "p2" });
    g.do(null, { type: "disconnect", seat: "p1" });
    g.do("p2", { type: "skipTurn" }, () => 0.5);
    expect(g.turnPlayer).toBe("p2");
    expect(Object.values(g.state.properties).some((x) => x.owner === "p1")).toBe(false);
    expect(g.p("p1").autoPlayedTurns).toBe(0);
    expect(g.p("p1").inGame).toBe(true);
  });

  it("refuses a skip from a non-host or when the player is connected", () => {
    const g = started(3);
    g.refuse("p1", { type: "skipTurn" }, "not_waiting");
    g.do(null, { type: "disconnect", seat: "p1" });
    g.refuse("p2", { type: "skipTurn" }, "not_host");
  });

  it("continues normally and starts the timer when the player returns", () => {
    const g = started(3);
    g.tick(30_000);
    g.do(null, { type: "disconnect", seat: "p1" });
    g.tick(60_000);
    g.do(null, { type: "connect", seat: "p1" });
    g.tick(10_000);
    expect(g.state.clocks.turnRemainingMs).toBe(50_000);
    g.roll(2, 3);
    expect(g.p("p1").position).toBe(place("Barangay Clearance Fee"));
  });

  it("keeps everything of a disconnected player", () => {
    const g = started(3);
    g.give("p2", place("Sampaloc"));
    g.do(null, { type: "disconnect", seat: "p2" });
    g.tick(20 * 60_000);
    expect(g.prop(place("Sampaloc")).owner).toBe("p2");
    expect(g.p("p2").cash).toBeGreaterThan(0);
    expect(g.p("p2").inGame).toBe(true);
  });
});

describe("removing and kicking", () => {
  it("removes a disconnected player and returns their properties to the bank", () => {
    const g = started(3);
    g.give("p2", place("Sampaloc"), place("Santa Mesa"));
    g.prop(place("Santa Mesa")).mortgaged = true;
    g.do(null, { type: "disconnect", seat: "p2" });
    g.refuse("p1", { type: "remove", seat: "p2" }, "needs_confirmation");
    const ev = g.do("p1", { type: "remove", seat: "p2", confirmed: true });
    expect(ev).toContainEqual(expect.objectContaining({ type: "out", player: "p2", reason: "removed", creditor: null, owed: null }));
    expect(g.prop(place("Sampaloc")).owner).toBeNull();
    expect(g.prop(place("Santa Mesa"))).toEqual({ owner: null, level: 0, mortgaged: false });
    expect(g.p("p2").inGame).toBe(false);
  });

  it("refuses removing a connected player and refuses non-hosts", () => {
    const g = started(3);
    g.refuse("p1", { type: "remove", seat: "p2", confirmed: true }, "player_connected");
    g.do(null, { type: "disconnect", seat: "p3" });
    g.refuse("p2", { type: "remove", seat: "p3", confirmed: true }, "not_host");
  });

  it("counts auto-played turns over the whole game and allows a kick at three", () => {
    const g = started(2);
    for (const p of g.state.players) p.cash = 1_000_000;
    const playOwnTurn = (id: string) => {
      while (g.turnPlayer === id) {
        const t = g.state.turn!;
        if (t.pendingBuy !== null) g.do(id, { type: "decline" });
        else if (t.rollOwed) g.roll(1, 2);
        else g.do(id, { type: "endTurn" });
      }
    };
    g.tick(90_000); // p1 timed out: 1
    expect(g.p("p1").autoPlayedTurns).toBe(1);
    playOwnTurn("p2");
    playOwnTurn("p1"); // played himself: the count does not reset
    expect(g.p("p1").autoPlayedTurns).toBe(1);
    playOwnTurn("p2");
    g.tick(90_000); // 2
    expect(g.p("p1").autoPlayedTurns).toBe(2);
    g.do("p1", { type: "handHost", seat: "p2" });
    g.refuse("p2", { type: "kick", seat: "p1", confirmed: true }, "kick_not_allowed");
    playOwnTurn("p2");
    g.tick(90_000); // 3
    expect(g.p("p1").autoPlayedTurns).toBe(3);
    g.refuse("p1", { type: "kick", seat: "p2", confirmed: true }, "not_host");
    g.refuse("p2", { type: "kick", seat: "p1" }, "needs_confirmation");
    g.do("p2", { type: "kick", seat: "p1", confirmed: true });
    expect(g.p("p1").inGame).toBe(false);
    expect(g.state.phase).toBe("ended");
  });

  it("keeps the count across reconnects", () => {
    const g = started(3);
    g.p("p2").autoPlayedTurns = 2;
    g.do(null, { type: "disconnect", seat: "p2" });
    g.do(null, { type: "connect", seat: "p2" });
    expect(g.p("p2").autoPlayedTurns).toBe(2);
    g.refuse("p1", { type: "kick", seat: "p2", confirmed: true }, "kick_not_allowed");
  });
});

describe("host role", () => {
  it("hands the role over", () => {
    const g = started(3);
    g.do("p1", { type: "handHost", seat: "p3" });
    expect(g.state.host).toBe("p3");
    g.refuse("p1", { type: "pause" }, "not_host");
  });

  it("passes the role after two minutes offline to the next connected player", () => {
    const g = started(3, { turnSeconds: 0 });
    g.do(null, { type: "disconnect", seat: "p1" });
    g.do(null, { type: "disconnect", seat: "p2" });
    g.tick(110_000);
    expect(g.state.host).toBe("p1");
    g.tick(10_000);
    expect(g.state.host).toBe("p3");
    g.do(null, { type: "connect", seat: "p1" });
    expect(g.state.host).toBe("p3");
    g.refuse("p1", { type: "pause" }, "not_host");
  });

  it("also passes the role in the lobby", () => {
    const g = lobby(2);
    g.do(null, { type: "disconnect", seat: "p1" });
    g.now += 121_000;
    g.do(null, { type: "tick" });
    expect(g.state.host).toBe("p2");
  });

  it("refuses a player who is offline or out of the game, and a confirmation that comes too late", () => {
    const g = started(4);
    g.do(null, { type: "disconnect", seat: "p2" });
    g.refuse("p1", { type: "handHost", seat: "p2" }, "player_offline");
    g.do("p4", { type: "leave", confirmed: true });
    g.refuse("p1", { type: "handHost", seat: "p4" }, "not_allowed");
    g.refuse("p1", { type: "handHost", seat: "p1" }, "not_allowed");
    expect(g.state.host).toBe("p1");
    g.do("p1", { type: "handHost", seat: "p3" });
    g.do(null, { type: "connect", seat: "p2" });
    g.refuse("p1", { type: "handHost", seat: "p2" }, "not_host");
    expect(g.state.host).toBe("p3");
  });

  it("can be passed while paused, and the new host resumes the game", () => {
    const g = started(3);
    g.do("p1", { type: "pause" });
    g.do("p1", { type: "handHost", seat: "p2" });
    g.refuse("p1", { type: "resume" }, "not_host");
    g.do("p2", { type: "resume" });
    expect(g.state.paused).toBe(false);
  });

  it("refuses a non-host taking the role", () => {
    const g = started(3);
    g.refuse("p2", { type: "handHost", seat: "p2" }, "not_host");
    g.refuse("p2", { type: "handHost", seat: "p3" }, "not_host");
  });
});

describe("leaving", () => {
  it("counts as bankruptcy to the bank after confirmation", () => {
    const g = started(3);
    g.give("p2", place("Sampaloc"));
    g.refuse("p2", { type: "leave" }, "needs_confirmation");
    g.do("p2", { type: "leave", confirmed: true });
    expect(g.p("p2").inGame).toBe(false);
    expect(g.prop(place("Sampaloc")).owner).toBeNull();
    expect(g.turnPlayer).toBe("p1");
    g.refuse("p2", { type: "roll" }, "not_allowed");
  });

  it("passes the host role first when the host leaves on their turn", () => {
    const g = started(3);
    const ev = g.do("p1", { type: "leave", confirmed: true });
    expect(types(ev)).toContain("hostChanged");
    expect(g.state.host).toBe("p2");
    expect(g.turnPlayer).toBe("p2");
  });

  it("only ever affects the sender's own seat", () => {
    const g = started(3);
    g.do("p2", { type: "leave", seat: "p3", confirmed: true } as unknown as Action);
    expect(g.p("p3").inGame).toBe(true);
    expect(g.p("p2").inGame).toBe(false);
    expect(g.p("p3").cash).toBe(START);
  });
});
