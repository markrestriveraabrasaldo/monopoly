import { describe, expect, it, vi } from "vitest";
import { DUR, type Shown, type Step } from "../src/anim/plan";
import { Animator, AWAY_MS, condense, FAR_BEHIND_MS, MAX_RATE, type Stage } from "../src/anim/player";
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
  it("plays every roll of a long queue, faster and with each walk as one move, and skips nothing", async () => {
    const { stage, a, seen } = setup(false);
    const f = started(3);
    a.receive(f.pub(), [], true);
    let rolls = 0;
    // Many turns arrive within a second: roll, decline, end turn, for everyone, again and again.
    for (let i = 0; i < 10; i++) {
      const who = f.state.turn!.player;
      f.do(who, { type: "roll" }, dice(1, 2));
      rolls++;
      a.receive(f.pub(), f.events);
      if (f.state.turn!.pendingBuy !== null) {
        f.do(who, { type: "decline" });
        a.receive(f.pub(), f.events);
      }
      f.do(who, { type: "endTurn" });
      a.receive(f.pub(), f.events);
    }
    expect(a.pending).toBeGreaterThan(0);
    for (let i = 0; i < 500 && (a.pending || stage.played.length < 1); i++) {
      stage.finishOne();
      await flush();
    }
    stage.finishOne();
    await flush();
    expect(stage.played.filter((p) => p.step.kind === "dice")).toHaveLength(rolls);
    expect(stage.played.some((p) => p.step.kind === "jump")).toBe(true);
    expect(Math.max(...stage.played.map((p) => p.rate))).toBe(MAX_RATE);
    // It takes a fraction of the time that has piled up, so the board catches up.
    expect(stage.played.reduce((n, p) => n + p.step.ms / p.rate, 0)).toBeLessThan(FAR_BEHIND_MS);
    expect(seen.at(-1)!.pub).toEqual(f.pub());
  });

  it("a slow TV still shows the roll, the card and where it led when the next turn is already there", async () => {
    const { stage, a, seen } = setup(false);
    const f = started(3);
    const suerte = f.state.players[0]!.position + 8;
    expect(suerte).toBe(8);
    for (const deck of Object.values(f.state.decks)) if (deck.includes("s3")) deck.unshift(...deck.splice(deck.indexOf("s3"), 1));
    a.receive(f.pub(), [], true);
    f.do("s1", { type: "roll" }, dice(3, 5));
    a.receive(f.pub(), f.events);
    // The TV is still on the first step when everything else comes.
    f.do("s1", { type: "decline" });
    a.receive(f.pub(), f.events);
    for (let i = 0; i < 100 && a.pending; i++) {
      stage.finishOne();
      await flush();
    }
    stage.finishOne();
    await flush();
    const kinds = stage.played.map((p) => p.step.kind);
    expect(kinds[0]).toBe("dice");
    expect(kinds).toContain("card");
    expect(kinds.indexOf("card")).toBeGreaterThan(kinds.findIndex((k) => k === "hop" || k === "jump"));
    expect(seen.some((s) => pos(s, "s1") === suerte)).toBe(true);
    expect(pos(seen.at(-1)!, "s1")).toBe(place("Bonifacio Global City"));
  });

  it("a drive still waiting at Simple becomes one short move when the board is far behind", () => {
    const drive: Step = { kind: "jump", player: "s1", from: 0, to: 12, steps: 12, ms: DUR.driveMax };
    expect(condense([drive])).toEqual([{ kind: "jump", player: "s1", from: 0, to: 12, ms: DUR.jump }]);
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

  it("stops when the page is hidden, and plays what nobody saw when it is shown again", async () => {
    const { stage, a, seen } = setup(false);
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const start = pos({ pub: f.pub() } as Shown, "s1");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    expect(a.pending).toBeGreaterThan(0);
    a.setHidden(true);
    expect(a.pending).toBe(0);
    expect(pos(seen.at(-1)!, "s1")).toBe(place("Sampaloc"));
    f.do("s1", { type: "buy", confirmed: true });
    a.receive(f.pub(), f.events);
    expect(stage.played).toHaveLength(1);
    a.setHidden(false);
    expect(pos(a.shown, "s1")).toBe(start);
    for (let i = 0; i < 40; i++) {
      stage.finishOne();
      await flush();
    }
    // The dice were cut short, so they play again from the start.
    expect(stage.played.filter((p) => p.step.kind === "dice")).toHaveLength(2);
    expect(stage.played.filter((p) => p.step.kind === "hop")).toHaveLength(7);
    expect(seen.at(-1)!.pub).toEqual(f.pub());
  });

  it("shows only the result of what happened long before the page was shown again", () => {
    vi.useFakeTimers();
    try {
      const { stage, a, seen } = setup(false);
      const f = started(3);
      f.standBefore("s1", "Sampaloc");
      a.receive(f.pub(), [], true);
      a.setHidden(true);
      f.rollTo("s1", "Sampaloc");
      a.receive(f.pub(), f.events);
      vi.advanceTimersByTime(AWAY_MS + 1);
      a.setHidden(false);
      expect(stage.played).toHaveLength(0);
      expect(seen.at(-1)!.pub).toEqual(f.pub());
    } finally {
      vi.useRealTimers();
    }
  });

  it("replays nothing after being hidden with motion off", () => {
    const { stage, a } = setup(false);
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    a.setLevel("off");
    a.setHidden(true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    a.setHidden(false);
    expect(stage.played).toHaveLength(0);
    expect(a.shown!.pub).toEqual(f.pub());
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
