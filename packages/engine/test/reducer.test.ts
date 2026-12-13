import { describe, expect, it } from "vitest";
import { apply, createGame } from "../src/engine";
import type { Action } from "../src/types";
import { T0, diceSeq, started } from "./helpers";

describe("engine reducer", () => {
  it("is deterministic: the same inputs give the same outputs", () => {
    const g = started(3);
    const ctx = () => ({ actor: "p1", now: T0, random: diceSeq(3, 4) });
    const a = apply(g.state, { type: "roll" }, ctx());
    const b = apply(g.state, { type: "roll" }, ctx());
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("does not modify the state it is given", () => {
    const g = started(3);
    const before = JSON.stringify(g.state);
    apply(g.state, { type: "roll" }, { actor: "p1", now: T0, random: diceSeq(3, 4) });
    expect(JSON.stringify(g.state)).toBe(before);
  });

  it("refuses an unknown action type with a reason code", () => {
    const r = apply(createGame(T0), { type: "teleport" } as unknown as Action, { actor: null, now: T0, random: Math.random });
    expect(r).toEqual({ ok: false, reason: "unknown_action" });
  });

  it("refuses system actions sent by a player", () => {
    const g = started(2);
    g.refuse("p1", { type: "tick" }, "not_allowed");
    g.refuse("p1", { type: "connect", seat: "p2" }, "not_allowed");
  });

  it("refuses actions from someone who is not seated", () => {
    const g = started(2);
    g.refuse("stranger", { type: "roll" }, "unknown_player");
  });
});
