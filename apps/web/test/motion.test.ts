import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FrameMonitor, initialMotion, saveMotion, SLOW_FRAME_MS, SLOW_WINDOW_MS, SLOW_WINDOWS, supportsAnimation, TRIM_FRAME_MS } from "../src/anim/motion";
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
  const feed = (m: FrameMonitor, ms: number, checks: number) => {
    for (let n = 0; n < Math.ceil(SLOW_WINDOW_MS / ms) * checks; n++) m.frame(ms);
  };

  it("reports after three slow checks in a row, not before, and again after three more", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    feed(m, 50, SLOW_WINDOWS - 1);
    expect(slow).not.toHaveBeenCalled();
    feed(m, 50, 1);
    expect(slow).toHaveBeenCalledTimes(1);
    expect(slow).toHaveBeenCalledWith({ typicalMs: 50, slowestMs: 50 });
    feed(m, 50, SLOW_WINDOWS);
    expect(slow).toHaveBeenCalledTimes(2);
  });

  it("a smooth screen is never reported", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    feed(m, 16, 6);
    expect(slow).not.toHaveBeenCalled();
    expect(m.latest?.typicalMs).toBe(16);
  });

  it("one long hiccup in otherwise smooth motion does not count, even in every check", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    for (let k = 0; k < 5; k++) {
      m.frame(900);
      for (let t = 0; t < 1100; t += 16) m.frame(16);
    }
    expect(slow).not.toHaveBeenCalled();
    expect(m.latest).toEqual({ typicalMs: 16, slowestMs: 900 });
  });

  it("a smooth check in between starts the count again", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    feed(m, 50, 2);
    feed(m, 16, 1);
    feed(m, 50, 2);
    expect(slow).not.toHaveBeenCalled();
  });

  it("a little slow is enough to trim, but Simple needs clearly slow (toshiba-feedback)", () => {
    let trimmed = false;
    const slow = vi.fn(() => void (trimmed = true));
    const m = new FrameMonitor(slow, () => (trimmed ? SLOW_FRAME_MS : TRIM_FRAME_MS));
    feed(m, 17, SLOW_WINDOWS);
    expect(slow).not.toHaveBeenCalled();
    feed(m, 30, SLOW_WINDOWS);
    expect(slow).toHaveBeenCalledTimes(1);
    feed(m, 30, SLOW_WINDOWS * 2);
    expect(slow).toHaveBeenCalledTimes(1);
    feed(m, 45, SLOW_WINDOWS);
    expect(slow).toHaveBeenCalledTimes(2);
  });

  it("a sleeping or hidden screen is not a slow one", () => {
    const slow = vi.fn();
    const m = new FrameMonitor(slow);
    for (let i = 0; i < 20; i++) m.frame(5000);
    expect(slow).not.toHaveBeenCalled();
    expect(m.latest).toBeNull();
  });
});

describe("endless animations are light to draw (game-animation)", () => {
  /** Names every endless animation that changes something the browser must repaint for. */
  const heavy = (css: string): string[] => {
    const allowed = new Set(["opacity", "transform", "translate", "rotate", "scale", "animation-timing-function"]);
    const bad = new Set<string>();
    for (const m of css.matchAll(/animation:([^;}]*)/g))
      for (const one of m[1]!.split(/,(?![^(]*\))/)) {
        if (!/\binfinite\b/.test(one)) continue;
        for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
          if (!new RegExp(`(^|\\s)${name}(\\s|$)`).test(one)) continue;
          for (const [, rules] of body!.matchAll(/\{([^{}]*)\}/g))
            for (const rule of rules!.split(";")) if (rule.trim() && !allowed.has(rule.split(":")[0]!.trim())) bad.add(name!);
        }
      }
    return [...bad];
  };

  it("none of the board's or phones' endless animations repaints", () => {
    const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
    expect(css).toMatch(/@keyframes turn-glow/);
    expect(heavy(css)).toEqual([]);
  });

  it("the check catches the old glow and names it", () => {
    const old = `.placard.current { animation: turn-glow 2.4s ease-in-out infinite; }
      @keyframes turn-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(0, 0, 0, 0); } 50% { box-shadow: 0 0 26px 8px rgba(0, 0, 0, 0.5); } }`;
    expect(heavy(old)).toEqual(["turn-glow"]);
  });

  it("a vehicle's outline is on the part that does not move by itself", () => {
    const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
    expect(css.match(/^\.token \{[^}]*\}/m)![0]).not.toContain("filter");
    expect(css.match(/^\.token-look \{[^}]*\}/m)![0]).toContain("drop-shadow");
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

describe("a trimmed board stills what moves while nobody acts (toshiba-feedback)", () => {
  const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
  it.each([".turn-ring", ".token.current", ".top-flags svg", ".idle-puff"])("%s", (sel) => {
    const rule = css.split("\n").find((l) => l.startsWith(".trimmed") && l.includes(sel) && /animation: none/.test(l));
    expect(rule, sel).toBeTruthy();
  });
});
