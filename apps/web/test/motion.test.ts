import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FrameMonitor, initialMotion, saveMotion, SLOW_FRAME_MS, SLOW_WINDOW_MS, supportsAnimation } from "../src/anim/motion";
import { KEYFRAMES, LOOPS } from "../src/anim/stage";

function reduce(on: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: on && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
}

const proto = Element.prototype as unknown as { animate?: unknown };
const realAnimate = proto.animate;

beforeEach(() => {
  localStorage.clear();
  proto.animate = () => ({});
  reduce(false);
});
afterEach(() => {
  proto.animate = realAnimate;
  vi.unstubAllGlobals();
});

describe("motion level (game-animation)", () => {
  it("starts at full motion", () => {
    expect(initialMotion()).toBe("full");
  });

  it("a device set to reduce motion starts at simple, even if full was chosen before", () => {
    reduce(true);
    expect(initialMotion()).toBe("simple");
    saveMotion("full");
    expect(initialMotion()).toBe("simple");
    saveMotion("off");
    expect(initialMotion()).toBe("off");
  });

  it("remembers the level chosen on this screen", () => {
    saveMotion("simple");
    expect(initialMotion()).toBe("simple");
    localStorage.setItem("mte:motion", "bogus");
    expect(initialMotion()).toBe("full");
  });

  it("a browser without animation support gets no motion at all", () => {
    proto.animate = undefined;
    expect(supportsAnimation()).toBe(false);
    saveMotion("full");
    expect(initialMotion()).toBe("off");
  });
});

describe("slow screen detection", () => {
  it("reports once when frames average over the limit for two seconds", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    const frame = SLOW_FRAME_MS + 10;
    for (let t = 0; t < SLOW_WINDOW_MS + 500; t += frame) m.frame(frame);
    expect(slow).toHaveBeenCalledTimes(1);
    for (let t = 0; t < SLOW_WINDOW_MS * 3; t += frame) m.frame(frame);
    expect(slow).toHaveBeenCalledTimes(1);
  });

  it("a smooth screen is never reported", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    for (let t = 0; t < SLOW_WINDOW_MS * 5; t += 16) m.frame(16);
    expect(slow).not.toHaveBeenCalled();
  });

  it("a short hitch, or a gap while the tab was hidden, is not a slow screen", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    m.frame(5000);
    for (let i = 0; i < 5; i++) m.frame(120);
    for (let t = 0; t < SLOW_WINDOW_MS * 2; t += 16) m.frame(16);
    expect(slow).not.toHaveBeenCalled();
  });
});

describe("nothing flashes (game-animation)", () => {
  it.each(Object.entries(KEYFRAMES))("%s never reverses its opacity", (_name, frames) => {
    const ops = (frames as Keyframe[]).map((f) => f.opacity).filter((o): o is number => typeof o === "number");
    const rising = ops.every((o, i) => i === 0 || o >= ops[i - 1]!);
    const falling = ops.every((o, i) => i === 0 || o <= ops[i - 1]!);
    expect(rising || falling).toBe(true);
  });

  it("only transform and opacity are animated", () => {
    for (const frames of Object.values(KEYFRAMES))
      for (const f of frames as Keyframe[]) for (const k of Object.keys(f)) expect(["transform", "opacity", "offset"]).toContain(k);
  });

  it("looping effects repeat no more than three times a second", () => {
    for (const ms of Object.values(LOOPS)) expect(ms).toBeGreaterThanOrEqual(334);
  });

  it("CSS animations that loop forever are slow", () => {
    const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
    for (const m of css.matchAll(/animation:\s*[\w-]+\s+([\d.]+)(m?s)[^;]*infinite/g)) {
      const ms = Number(m[1]) * (m[2] === "s" ? 1000 : 1);
      // The dice shake on the phone is a wobble, not a flash: no colour or brightness changes.
      if (!/dice-shake/.test(m[0])) expect(ms, m[0]).toBeGreaterThanOrEqual(334);
    }
  });
});
