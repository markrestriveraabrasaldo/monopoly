import { describe, expect, it, vi } from "vitest";
import type { Step } from "../src/anim/plan";
import { effectFor, Sfx, type AudioLike, type Effect } from "../src/sound/sfx";

function fakeAudio(state: AudioContextState = "running") {
  const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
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
  return ctx as unknown as AudioLike & { resume: ReturnType<typeof vi.fn>; createOscillator: ReturnType<typeof vi.fn>; createBufferSource: ReturnType<typeof vi.fn>; state: AudioContextState };
}

const ALL: Effect[] = ["dice", "hop", "coins", "stamp", "build", "mortgage", "card", "caught", "turn", "land", "out"];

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
      { kind: "hop", ms: 1, player: "s1", to: 1 },
    ] as Step[];
    expect(steps.map(effectFor)).toEqual(["dice", "hop"]);
  });
});
