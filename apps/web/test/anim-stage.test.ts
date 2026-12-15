import { place } from "./fixtures";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicView } from "@mte/engine";
import { FrameMonitor, SLOW_WINDOW_MS, SLOW_WINDOWS } from "../src/anim/motion";
import type { Step } from "../src/anim/plan";
import { DomStage, KEYFRAMES } from "../src/anim/stage";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete (Element.prototype as { animate?: unknown }).animate;
});

function page(): HTMLElement {
  const root = document.createElement("main");
  root.innerHTML = `<div data-board><div data-token="s1"></div></div><div data-dice><svg class="die"></svg><svg class="die"></svg></div><div data-landed></div>`;
  document.body.appendChild(root);
  return root;
}

function recordAnimate() {
  const calls: { el: Element; frames: Keyframe[] }[] = [];
  (Element.prototype as unknown as { animate: unknown }).animate = function (this: Element, frames: Keyframe[]) {
    calls.push({ el: this, frames });
    return { finished: Promise.resolve() };
  };
  return calls;
}

describe("board stage (game-animation 6.5, 6.7)", () => {
  it("full motion makes a token travel; simple motion only fades it in place", async () => {
    const calls = recordAnimate();
    const root = page();
    let simple = false;
    const stage = new DomStage(() => root, { simple: () => simple, onSlow: () => {} });
    const hop: Step = { kind: "hop", player: "s1", from: 0, to: place("Tondo"), ms: 180 };
    await stage.play(hop, 1);
    expect(String(calls.at(-1)!.frames[0]!.transform)).toContain("translate");
    simple = true;
    await stage.play(hop, 1);
    expect(calls.at(-1)!.frames).toBe(KEYFRAMES.fadeIn);
    await stage.play({ kind: "dice", player: "s1", dice: [1, 2], ms: 700 } as Step, 1);
    expect(calls.at(-1)!.frames).toBe(KEYFRAMES.fadeIn);
  });

  it("without the animation feature, every step finishes at once and nothing throws", async () => {
    const root = page();
    const stage = new DomStage(() => root, { simple: () => false, onSlow: () => {} });
    for (const step of [
      { kind: "dice", player: "s1", dice: [3, 4], ms: 700 },
      { kind: "hop", player: "s1", from: 0, to: place("Tondo"), ms: 180 },
      { kind: "land", square: place("Tondo"), ms: 450 },
      { kind: "coins", from: "s1", to: "bank", amount: 100, ms: 700 },
    ] as Step[])
      await expect(stage.play(step, 1)).resolves.toBeUndefined();
  });

  it("a page with no board yet is not an error", async () => {
    const stage = new DomStage(() => null, { simple: () => false, onSlow: () => {} });
    await expect(stage.play({ kind: "land", square: place("Tondo"), ms: 450 } as Step, 1)).resolves.toBeUndefined();
  });

  /** Plays one long step with a frame every `ms`, starting `from` ms after the page opened. */
  async function watch(ms: number, over: Partial<ConstructorParameters<typeof DomStage>[1]> = {}, from = 10_000) {
    vi.useFakeTimers();
    let t = from;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb((t += ms)), ms));
    const onSlow = vi.fn();
    const stage = new DomStage(() => page(), { simple: () => false, onSlow, ...over });
    const done = stage.play({ kind: "out", player: "s1", ms: 7000 }, 1);
    expect(stage.busy).toBe(true);
    await vi.advanceTimersByTimeAsync(7100);
    await done;
    expect(stage.busy).toBe(false);
    return onSlow;
  }

  it("reports a slow screen when frames stay over 40 ms for three checks in a row", async () => {
    expect(await watch(60)).toHaveBeenCalledTimes(1);
  });

  it("a smooth screen is left alone", async () => {
    expect(await watch(16)).not.toHaveBeenCalled();
  });

  it("the first seconds after the page opens are not judged", async () => {
    // 7 seconds of motion, of which the first 3 are skipped: only two checks fit.
    expect(await watch(60, {}, 0)).not.toHaveBeenCalled();
  });

  it("a paused game, a hidden screen and the Screen check's own test are not judged", async () => {
    expect(await watch(60, { view: () => ({ paused: true }) as unknown as PublicView })).not.toHaveBeenCalled();
    expect(await watch(60, { ignoreFrames: () => true })).not.toHaveBeenCalled();
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    expect(await watch(60)).not.toHaveBeenCalled();
    hidden.mockRestore();
  });

  it("steps played one after another are measured once, not once per step", async () => {
    vi.useFakeTimers();
    let t = 10_000;
    let calls = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => (calls++, setTimeout(() => cb((t += 16)), 16)));
    const stage = new DomStage(() => page(), { simple: () => false, onSlow: vi.fn() });
    for (let i = 0; i < 10; i++) {
      const done = stage.play({ kind: "out", player: "s1", ms: 160 }, 1);
      await vi.advanceTimersByTimeAsync(161);
      await done;
    }
    expect(calls).toBeLessThan(130);
  });
});

describe("board motion hook: one step at a time (game-animation)", () => {
  /** The hook on a real stage, whose frame monitor the test feeds directly. */
  async function setup() {
    const { act, renderHook } = await import("@testing-library/react");
    const { useAnimatedBoard } = await import("../src/board/useAnimatedBoard");
    recordAnimate();
    localStorage.removeItem("mte:motion");
    const restart = vi.spyOn(FrameMonitor.prototype, "restart");
    const { result } = renderHook(() => useAnimatedBoard(null, true));
    // The room's saved level arriving hands us the monitor, and is not a choice made by hand.
    act(() => result.current.setLevel("full", false));
    const monitor = restart.mock.contexts[0] as FrameMonitor;
    restart.mockRestore();
    const slow = (checks = SLOW_WINDOWS) => act(() => {
      for (let i = 0; i < checks * Math.ceil(SLOW_WINDOW_MS / 50); i++) monitor.frame(50);
    });
    return { result, slow, choose: (l: "full" | "simple" | "off") => act(() => result.current.setLevel(l)) };
  }

  it("first leaves out small extras and still says Full, then switches to Simple and says so", async () => {
    const { result, slow } = await setup();
    expect(result.current.reason.why).toBe("start");
    slow(2);
    expect(result.current.trimmed).toBe(false);
    slow(1);
    expect(result.current).toMatchObject({ level: "full", trimmed: true, slowNotice: false, reason: { why: "trimmed", seen: { typicalMs: 50 } } });
    slow(2);
    expect(result.current.level).toBe("full");
    slow(1);
    expect(result.current).toMatchObject({ level: "simple", trimmed: false, slowNotice: true, reason: { why: "simple", seen: { typicalMs: 50 } } });
    expect(result.current.smoothness()).toEqual({ typicalMs: 50, slowestMs: 50 });
  });

  it("Full chosen by hand brings every extra back and stays", async () => {
    const { result, slow, choose } = await setup();
    slow();
    slow();
    choose("full");
    expect(result.current).toMatchObject({ level: "full", trimmed: false, slowNotice: false, reason: { why: "chosen" } });
    slow(12);
    expect(result.current).toMatchObject({ level: "full", trimmed: false });
  });

  it("Off and Simple chosen by hand are never changed", async () => {
    const { result, slow, choose } = await setup();
    for (const l of ["off", "simple"] as const) {
      choose(l);
      slow(9);
      expect(result.current).toMatchObject({ level: l, trimmed: false, slowNotice: false });
    }
  });
});
