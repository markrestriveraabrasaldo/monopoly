import { describe, expect, it, vi } from "vitest";
import type { Shown, Step } from "../src/anim/plan";
import { Animator, MAX_BEHIND_MS, type Stage } from "../src/anim/player";
import { dice, started, place } from "./fixtures";

/** A stage that records steps and finishes each one when told to (or at once). */
class FakeStage implements Stage {
  played: { step: Step; rate: number }[] = [];
  private waiting: (() => void)[] = [];
  constructor(private auto = true) {}
  play(step: Step, rate: number): Promise<void> {
    this.played.push({ step, rate });
    if (this.auto) return Promise.resolve();
    return new Promise((r) => this.waiting.push(r));
  }
  finishOne(): void {
    this.waiting.shift()?.();
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const pos = (s: Shown | null, id: string) => s!.pub.players.find((p) => p.id === id)!.position;

function setup(auto = true) {
  const stage = new FakeStage(auto);
  const seen: Shown[] = [];
  const onStep = vi.fn();
  const a = new Animator(stage, (s) => seen.push(s), { onStep });
  return { stage, seen, onStep, a };
}

describe("animation player (add-jeepney-look-and-feel 6.1)", () => {
  it("plays steps in order, updating what the board shows after each, and ends on the latest state", async () => {
    const { stage, seen, a } = setup(false);
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    expect(stage.played.map((p) => p.step.kind)).toEqual(["dice"]);
    const start = place("Sampaloc") - 7;
    expect(pos(a.shown, "s1")).toBe(start);
    stage.finishOne();
    await flush();
    expect(stage.played.at(-1)!.step).toMatchObject({ kind: "hop", to: start + 1 });
    expect(pos(a.shown, "s1")).toBe(start + 1);
    for (let i = 0; i < 20; i++) {
      stage.finishOne();
      await flush();
    }
    expect(stage.played.filter((p) => p.step.kind === "hop")).toHaveLength(7);
    expect(a.pending).toBe(0);
    expect(seen.at(-1)!.pub).toEqual(f.pub());
    expect(seen.at(-1)!.landed).toBe(place("Sampaloc"));
  });

  it("calls the step hook only for steps that play", async () => {
    const { onStep, a } = setup();
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    await flush();
    expect(onStep.mock.calls.map((c) => (c[0] as Step).kind)).toContain("dice");
  });

  it("skipped steps play no sound: with motion off, or on a hidden tab, the hook is never called", async () => {
    for (const mode of ["off", "hidden"] as const) {
      const { onStep, a, seen } = setup();
      const f = started(3);
      f.standBefore("s1", "Sampaloc");
      a.receive(f.pub(), [], true);
      if (mode === "off") a.setLevel("off");
      else a.setHidden(true);
      f.rollTo("s1", "Sampaloc");
      a.receive(f.pub(), f.events);
      await flush();
      expect(onStep).not.toHaveBeenCalled();
      expect(seen.at(-1)!.pub).toEqual(f.pub());
      // The centre stage still says what happened.
      expect(seen.at(-1)!.landed).toBe(place("Sampaloc"));
    }
  });
});

describe("catching up (6.2)", () => {
  it("speeds up a long queue, then skips it when it would fall more than 6 seconds behind", async () => {
    const { stage, a, seen } = setup(false);
    const f = started(3);
    a.receive(f.pub(), [], true);
    // Many turns arrive within a second: roll, decline, end turn, for everyone, again and again.
    for (let i = 0; i < 10; i++) {
      const who = f.state.turn!.player;
      f.do(who, { type: "roll" }, dice(1, 2));
      a.receive(f.pub(), f.events);
      if (f.state.turn!.pendingBuy !== null) {
        f.do(who, { type: "decline" });
        a.receive(f.pub(), f.events);
      }
      f.do(who, { type: "endTurn" });
      a.receive(f.pub(), f.events);
    }
    expect(a.queuedMs).toBeLessThanOrEqual(MAX_BEHIND_MS);
    // Finish whatever is left; the board ends exactly on the current public state.
    for (let i = 0; i < 200 && (a.pending || stage.played.length < 1); i++) {
      stage.finishOne();
      await flush();
    }
    stage.finishOne();
    await flush();
    expect(seen.at(-1)!.pub).toEqual(f.pub());
  });

  it("plays at more than normal speed when over 4 seconds are queued", async () => {
    const { stage, a } = setup(false);
    const f = started(3);
    a.receive(f.pub(), [], true);
    f.do("s1", { type: "roll" }, dice(6, 5));
    a.receive(f.pub(), f.events);
    expect(stage.played[0]!.rate).toBe(1);
    const rent = { type: "rentPaid", from: "s1", to: "s2", square: place("Kuryente Co-op"), amount: 10 } as const;
    a.receive(f.pub(), [rent, rent, rent, { type: "turnStarted", player: "s2" }]);
    expect(a.queuedMs).toBeGreaterThan(4000);
    stage.finishOne();
    await flush();
    expect(stage.played[1]!.rate).toBeGreaterThanOrEqual(2);
  });

  it("drops its queue when the tab is hidden", () => {
    const { a, seen } = setup(false);
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    expect(a.pending).toBeGreaterThan(0);
    a.setHidden(true);
    expect(a.pending).toBe(0);
    expect(pos(seen.at(-1)!, "s1")).toBe(place("Sampaloc"));
  });
});

describe("resync (6.3)", () => {
  it.each([
    ["an unknown square", { type: "bought", player: "s1", square: 77, price: 1 }],
    ["an unknown player", { type: "rolled", player: "nobody", dice: [1, 1] }],
    ["a mismatched position", { type: "moved", player: "s1", to: 20, steps: 2 }],
  ] as const)("drops the queue and shows the current state on %s", (_label, bad) => {
    const { a, seen } = setup(false);
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    expect(a.pending).toBeGreaterThan(0);
    a.receive(f.pub(), [bad as never]);
    expect(a.pending).toBe(0);
    expect(seen.at(-1)!.pub).toEqual(f.pub());
  });
});

describe("connecting and refreshing (6.4)", () => {
  it("shows the first state as it is and replays nothing from before", () => {
    const { stage, a, seen } = setup();
    const f = started(3).rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events, true);
    expect(stage.played).toHaveLength(0);
    expect(pos(seen.at(-1)!, "s1")).toBe(place("Sampaloc"));
  });

  it("shows the state at once after a reconnect, then animates what comes next", async () => {
    const { stage, a } = setup();
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc").do("s1", { type: "decline" }).do("s1", { type: "endTurn" });
    a.receive(f.pub(), f.events, true);
    expect(stage.played).toHaveLength(0);
    f.do("s2", { type: "roll" }, dice(1, 2));
    a.receive(f.pub(), f.events);
    await flush();
    expect(stage.played.map((p) => p.step.kind)).toContain("dice");
  });
});

describe("motion off", () => {
  it("applies changes at once and still shows what happened on the centre stage", () => {
    const { stage, a, seen } = setup();
    a.setLevel("off");
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    expect(stage.played).toHaveLength(0);
    expect(pos(seen.at(-1)!, "s1")).toBe(place("Sampaloc"));
    expect(seen.at(-1)!.landed).toBe(place("Sampaloc"));
    expect(seen.at(-1)!.pub.turn!.lastDice).toEqual([3, 4]);
  });

  it("still gives each trade between turns its time, and nothing else", async () => {
    const { stage, a, seen, onStep } = setup(false);
    a.setLevel("off");
    const f = started(4);
    f.state.properties[place("Tondo")] = { owner: "s3", level: 0, mortgaged: false };
    f.do("s2", { type: "offer", to: "s3", give: { properties: [], cash: 500, releaseCards: [] }, get: { properties: [place("Tondo")], cash: 0, releaseCards: [] } });
    f.do("s3", { type: "acceptOffer", offer: 1, confirmed: true });
    Object.assign(f.state.turn!, { rolled: true, rollOwed: false });
    a.receive(f.pub(), [], true);
    f.do("s1", { type: "endTurn" });
    a.receive(f.pub(), f.events);
    expect(stage.played.map((p) => [p.step.kind, p.step.ms])).toEqual([["trade", 4800]]);
    expect(seen.at(-1)!.moment).toMatchObject({ kind: "trade", between: true });
    stage.finishOne();
    await flush();
    expect(stage.played.map((p) => [p.step.kind, p.step.ms])).toEqual([["trade", 4800], ["turn", 0]]);
    stage.finishOne();
    await flush();
    expect(seen.at(-1)!.pub.turn!.player).toBe("s2");
    expect(seen.at(-1)!.pub.properties[place("Tondo")]!.owner).toBe("s2");
    expect(onStep).toHaveBeenCalledTimes(1);
  });
});
