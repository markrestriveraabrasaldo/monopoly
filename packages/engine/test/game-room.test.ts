import { describe, expect, it } from "vitest";
import { manilaContent } from "../src/content/manila";
import { Game, lobby, types } from "./helpers";

describe("joining the lobby", () => {
  it("seats a player and makes the first player host", () => {
    const g = new Game();
    const ev = g.do(null, { type: "join", seat: "a", nickname: "Ana", token: "jeepney" });
    expect(types(ev)).toEqual(["joined", "hostChanged"]);
    expect(g.state.host).toBe("a");
    g.do(null, { type: "join", seat: "b", nickname: "Ben", token: "bangka" });
    expect(g.state.host).toBe("a");
    expect(g.state.players.map((p) => p.nickname)).toEqual(["Ana", "Ben"]);
  });

  it("trims the nickname", () => {
    const g = new Game();
    g.do(null, { type: "join", seat: "a", nickname: "  Ana  ", token: "jeepney" });
    expect(g.p("a").nickname).toBe("Ana");
  });

  it("refuses blank, whitespace-only and over-long nicknames", () => {
    const g = new Game();
    g.refuse(null, { type: "join", seat: "a", nickname: "", token: "jeepney" }, "nickname_invalid");
    g.refuse(null, { type: "join", seat: "a", nickname: "    ", token: "jeepney" }, "nickname_invalid");
    g.refuse(null, { type: "join", seat: "a", nickname: "x".repeat(17), token: "jeepney" }, "nickname_invalid");
    g.do(null, { type: "join", seat: "a", nickname: "x".repeat(16), token: "jeepney" });
  });

  it("refuses a duplicate nickname regardless of case", () => {
    const g = lobby(1);
    g.refuse(null, { type: "join", seat: "b", nickname: "ana", token: "bangka" }, "nickname_taken");
  });

  it("gives a contested token to exactly one player", () => {
    const g = lobby(1);
    g.do(null, { type: "join", seat: "b", nickname: "Ben", token: "bangka" });
    g.refuse(null, { type: "join", seat: "c", nickname: "Carla", token: "bangka" }, "token_taken");
    g.refuse(null, { type: "join", seat: "c", nickname: "Carla", token: "spaceship" }, "token_invalid");
  });

  it("refuses a ninth player", () => {
    const g = lobby(8);
    g.refuse(null, { type: "join", seat: "p9", nickname: "Ivan", token: "jeepney" }, "room_full");
    expect(g.state.players).toHaveLength(8);
  });
});

describe("lobby settings and moderation", () => {
  it("defaults to a 90 second turn timer and a 90 minute time limit", () => {
    const g = new Game();
    expect(g.state.settings).toEqual({ turnSeconds: 90, timeLimitMinutes: 90, auctions: true });
  });

  it("lets the host change settings", () => {
    const g = lobby(2);
    g.do("p1", { type: "setSettings", timeLimitMinutes: 60, turnSeconds: 0, auctions: false });
    expect(g.state.settings).toEqual({ turnSeconds: 0, timeLimitMinutes: 60, auctions: false });
  });

  it("refuses settings from a non-host and invalid values", () => {
    const g = lobby(2);
    g.refuse("p2", { type: "setSettings", timeLimitMinutes: 60 }, "not_host");
    g.refuse("p1", { type: "setSettings", timeLimitMinutes: 45 }, "invalid_setting");
    g.refuse("p1", { type: "setSettings", auctions: "yes" as unknown as boolean }, "invalid_setting");
    g.refuse("p2", { type: "setSettings", auctions: false }, "not_host");
    g.refuse("p1", { type: "setSettings", turnSeconds: 5 }, "invalid_setting");
    g.refuse("p1", { type: "setSettings", turnSeconds: 1.5 }, "invalid_setting");
  });

  it("lets players change their own name and vehicle until the start", () => {
    const g = lobby(3);
    g.do("p2", { type: "changeMe", nickname: " Benjie ", token: "taxi" });
    expect(g.p("p2")).toMatchObject({ nickname: "Benjie", token: "taxi" });
    g.do("p2", { type: "changeMe", nickname: "benjie", token: "taxi" });
    expect(g.p("p2").nickname).toBe("benjie");
    g.do("p1", { type: "changeMe", nickname: "Ana", token: "tricycle" });
    g.refuse("p2", { type: "changeMe", nickname: "carla", token: "taxi" }, "nickname_taken");
    g.refuse("p2", { type: "changeMe", nickname: "Ben", token: "bangka" }, "token_taken");
    g.refuse("p2", { type: "changeMe", nickname: " ", token: "taxi" }, "nickname_invalid");
    g.refuse("p2", { type: "changeMe", nickname: "Ben", token: "spaceship" }, "token_invalid");
    expect(g.p("p2")).toMatchObject({ nickname: "benjie", token: "taxi" });
    g.do("p1", { type: "start" });
    g.refuse("p2", { type: "changeMe", nickname: "Ben", token: "bus" }, "wrong_phase");
  });

  it("lets the host rename and kick, frees the token, and refuses non-hosts", () => {
    const g = lobby(3);
    g.refuse("p2", { type: "kick", seat: "p3" }, "not_host");
    g.refuse("p2", { type: "rename", seat: "p3", nickname: "X" }, "not_host");
    g.do("p1", { type: "rename", seat: "p2", nickname: "Benjie" });
    expect(g.p("p2").nickname).toBe("Benjie");
    g.refuse("p1", { type: "rename", seat: "p2", nickname: "" }, "nickname_invalid");
    g.refuse("p1", { type: "rename", seat: "p2", nickname: "carla" }, "nickname_taken");
    g.do("p1", { type: "kick", seat: "p3" });
    expect(g.state.players.map((p) => p.id)).toEqual(["p1", "p2"]);
    g.do(null, { type: "join", seat: "p4", nickname: "Carla", token: "bangka" });
  });
});

describe("starting and locking", () => {
  it("starts a 4-player game with a turn order and starting cash", () => {
    const g = lobby(4);
    const ev = [...g.do("p1", { type: "start" }, Math.random), ...g.finishOpening(Math.random)];
    expect(g.state.phase).toBe("playing");
    expect([...g.state.order].sort()).toEqual(["p1", "p2", "p3", "p4"]);
    expect(g.state.players.every((p) => p.cash === manilaContent.startingCash)).toBe(true);
    expect(g.state.turn!.player).toBe(g.state.order[0]);
    expect(types(ev)).toContain("started");
  });

  it("refuses to start with one player or from a non-host", () => {
    const g = lobby(1);
    g.refuse("p1", { type: "start" }, "not_enough_players");
    const h = lobby(2);
    h.refuse("p2", { type: "start" }, "not_host");
  });

  it("refuses joins after the start", () => {
    const g = lobby(2);
    g.do("p1", { type: "start" });
    g.refuse(null, { type: "join", seat: "late", nickname: "Late", token: "bus" }, "wrong_phase");
  });

  it("refuses game actions while still in the lobby", () => {
    const g = lobby(2);
    g.refuse("p1", { type: "roll" }, "wrong_phase");
  });
});
