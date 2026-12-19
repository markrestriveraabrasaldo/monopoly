import { place } from "./fixtures";
import { describe, expect, it, vi } from "vitest";
import type { Step } from "../src/anim/plan";
import { effectFor, effectForEvent, Sfx, type AudioLike, type Effect } from "../src/sound/sfx";
import { Music, MUSIC_LEVEL } from "../src/sound/music";

function fakeAudio(state: AudioContextState = "running") {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  const node = () => ({ connect: vi.fn(), start: vi.fn(), stop: vi.fn(), type: "", frequency: param(), gain: param(), buffer: null as unknown });
  const ctx = {
    state,
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    resume: vi.fn(async () => {
      ctx.state = "running";
    }),
    createOscillator: vi.fn(node),
    createGain: vi.fn(node),
    createBiquadFilter: vi.fn(node),
    createBufferSource: vi.fn(node),
    createBuffer: vi.fn((_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) })),
  };
  return ctx as unknown as AudioLike & { resume: ReturnType<typeof vi.fn>; createOscillator: ReturnType<typeof vi.fn>; createBufferSource: ReturnType<typeof vi.fn>; createGain: ReturnType<typeof vi.fn>; state: AudioContextState };
}

const ALL: Effect[] = ["dice", "hop", "coins", "stamp", "build", "mortgage", "card", "caught", "turn", "land", "out", "join", "start", "win", "tap"];

describe("board sound effects (game-sound)", () => {
  it.each(ALL)("%s plays without errors", (e) => {
    const a = fakeAudio();
    const s = new Sfx(() => a);
    expect(s.play(e)).toBe(true);
    expect(a.createOscillator.mock.calls.length + a.createBufferSource.mock.calls.length).toBeGreaterThan(0);
  });

  it("plays nothing when the room's sound is off", () => {
    const a = fakeAudio();
    const s = new Sfx(() => a);
    s.on = false;
    expect(s.play("coins")).toBe(false);
    expect(a.createOscillator).not.toHaveBeenCalled();
  });

  it("waits for a tap when the browser holds sound back, then plays", async () => {
    const a = fakeAudio("suspended");
    const s = new Sfx(() => a);
    expect(s.blocked).toBe(true);
    expect(s.play("dice")).toBe(false);
    expect(await s.unlock()).toBe(true);
    expect(s.blocked).toBe(false);
    expect(s.play("dice")).toBe(true);
  });

  it("a browser with no audio stays silent and the game goes on", async () => {
    const s = new Sfx(() => null);
    expect(s.unavailable).toBe(true);
    expect(s.blocked).toBe(false);
    expect(s.play("turn")).toBe(false);
    expect(await s.unlock()).toBe(false);
    const throws = new Sfx(() => {
      throw new Error("no audio");
    });
    expect(throws.play("turn")).toBe(false);
  });

  it("an effect that fails is silent and the next one still plays", () => {
    const a = fakeAudio();
    let fail = true;
    a.createOscillator.mockImplementation(() => {
      if (fail) throw new Error("boom");
      return { connect: vi.fn(), start: vi.fn(), stop: vi.fn(), type: "", frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() } };
    });
    const s = new Sfx(() => a);
    expect(s.play("land")).toBe(false);
    fail = false;
    expect(s.play("land")).toBe(true);
  });

  it("a refused unlock is reported, not thrown", async () => {
    const a = fakeAudio("suspended");
    a.resume.mockRejectedValue(new Error("not allowed"));
    expect(await new Sfx(() => a).unlock()).toBe(false);
  });

  it("each animation step has its sound", () => {
    const steps: Step[] = [
      { kind: "dice", ms: 1, player: "s1", dice: [1, 2] },
      { kind: "hop", ms: 1, player: "s1", to: place("Tondo") },
    ] as Step[];
    expect(steps.map(effectFor)).toEqual(["dice", "hop"]);
  });
});

describe("cheerful sounds for events without motion (add-cheerful-music)", () => {
  it("joining, the start, an opening roll and the winner each have a sound; closing for a new game has none", () => {
    expect(effectForEvent({ type: "joined", player: "s1" })).toBe("join");
    expect(effectForEvent({ type: "started", order: ["s1"] })).toBe("start");
    expect(effectForEvent({ type: "openingRolled", player: "s1", dice: [1, 2], round: 1, auto: false })).toBe("dice");
    expect(effectForEvent({ type: "ended", winners: ["s1"], reason: "lastStanding" })).toBe("win");
    expect(effectForEvent({ type: "ended", winners: [], reason: "newGame", by: "board" })).toBeNull();
  });

  it("hops in quick succession climb in pitch", () => {
    const a = fakeAudio();
    const s = new Sfx(() => a);
    s.play("hop");
    s.play("hop");
    const freqs = a.createOscillator.mock.results.map((r) => (r.value as { frequency: { setValueAtTime: ReturnType<typeof vi.fn> } }).frequency.setValueAtTime.mock.calls[0]![0] as number);
    expect(freqs[2]).toBeGreaterThan(freqs[0]!);
  });
});

describe("built-in music (add-cheerful-music)", () => {
  const clock = () => {
    const fns: (() => void)[] = [];
    return { fns, c: { set: ((fn: () => void) => (fns.push(fn), 1)) as unknown as typeof setInterval, clear: vi.fn() as unknown as typeof clearInterval } };
  };

  it("plays a loop quietly under the effects once on, and fades out when turned off", () => {
    const a = fakeAudio();
    const { fns, c } = clock();
    const m = new Music(() => a, c);
    m.set(true);
    expect(m.playing).toBe(true);
    const bus = a.createGain.mock.results[0]!.value as { gain: { exponentialRampToValueAtTime: ReturnType<typeof vi.fn> } };
    expect(bus.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(MUSIC_LEVEL, expect.any(Number));
    expect(MUSIC_LEVEL).toBeLessThan(1);
    expect(a.createOscillator.mock.calls.length).toBeGreaterThan(0);
    // Time moves on: the scheduler keeps adding notes.
    const before = a.createOscillator.mock.calls.length;
    (a as { currentTime: number }).currentTime = 2;
    fns[0]!();
    expect(a.createOscillator.mock.calls.length).toBeGreaterThan(before);
    m.set(false);
    expect(m.playing).toBe(false);
    expect(c.clear).toHaveBeenCalled();
    expect(bus.gain.exponentialRampToValueAtTime).toHaveBeenLastCalledWith(0.0001, expect.any(Number));
  });

  it("waits silently until the browser allows sound", () => {
    const a = fakeAudio("suspended");
    const { c } = clock();
    const m = new Music(() => a, c);
    m.set(true);
    expect(a.createOscillator).not.toHaveBeenCalled();
    a.state = "running";
    m.schedule();
    expect(a.createOscillator).toHaveBeenCalled();
  });

  it("queues notes further ahead in a background tab, so a slowed timer leaves no gaps", () => {
    const a = fakeAudio();
    const { c } = clock();
    const m = new Music(() => a, c);
    const seen = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    m.set(true);
    const shown = a.createOscillator.mock.calls.length;
    m.set(false);
    const b = fakeAudio();
    const m2 = new Music(() => b, c);
    seen.mockReturnValue("hidden");
    m2.set(true);
    // A second of timer silence is covered: well over twice the notes are already queued.
    expect(b.createOscillator.mock.calls.length).toBeGreaterThan(shown * 4);
    // Coming back, and going away again, queues at once rather than waiting for the timer.
    const before = b.createOscillator.mock.calls.length;
    (b as { currentTime: number }).currentTime = 2;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(b.createOscillator.mock.calls.length).toBeGreaterThan(before);
    m2.set(false);
    seen.mockRestore();
  });

  it("a browser without audio stays silent", () => {
    const m = new Music(() => null, clock().c);
    m.set(true);
    expect(() => m.schedule()).not.toThrow();
  });
});
