import { afterEach, describe, expect, it, vi } from "vitest";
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
    const hop: Step = { kind: "hop", player: "s1", from: 0, to: 1, ms: 180 };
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
      { kind: "hop", player: "s1", from: 0, to: 1, ms: 180 },
      { kind: "land", square: 1, ms: 450 },
      { kind: "coins", from: "s1", to: "bank", amount: 100, ms: 700 },
    ] as Step[])
      await expect(stage.play(step, 1)).resolves.toBeUndefined();
  });

  it("a page with no board yet is not an error", async () => {
    const stage = new DomStage(() => null, { simple: () => false, onSlow: () => {} });
    await expect(stage.play({ kind: "land", square: 1, ms: 450 } as Step, 1)).resolves.toBeUndefined();
  });

  it("reports a slow screen when frames stay over 40 ms while something moves", async () => {
    vi.useFakeTimers();
    let t = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb((t += 60)), 60));
    const onSlow = vi.fn();
    const stage = new DomStage(() => page(), { simple: () => false, onSlow });
    const done = stage.play({ kind: "out", player: "s1", ms: 3000 }, 1);
    await vi.advanceTimersByTimeAsync(3100);
    await done;
    expect(onSlow).toHaveBeenCalledTimes(1);
  });

  it("a smooth screen is left alone", async () => {
    vi.useFakeTimers();
    let t = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb((t += 16)), 16));
    const onSlow = vi.fn();
    const stage = new DomStage(() => page(), { simple: () => false, onSlow });
    const done = stage.play({ kind: "out", player: "s1", ms: 3000 }, 1);
    await vi.advanceTimersByTimeAsync(3100);
    await done;
    expect(onSlow).not.toHaveBeenCalled();
  });
});

describe("board motion hook", () => {
  it("switches itself to simple motion on a slow screen and says so", async () => {
    const { act, renderHook } = await import("@testing-library/react");
    const { useAnimatedBoard } = await import("../src/board/useAnimatedBoard");
    const { started, dice } = await import("./fixtures");
    vi.useFakeTimers();
    recordAnimate();
    let t = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb((t += 70)), 70));
    localStorage.removeItem("mte:motion");
    const f = started(3);
    const snap = (fresh: boolean) => ({ public: f.pub(), private: null, events: f.events, receivedAt: 0, fresh });
    const { result, rerender } = renderHook(({ s }) => useAnimatedBoard(s, true), { initialProps: { s: snap(true) } });
    result.current.rootRef.current = page();
    expect(result.current.level).toBe("full");
    // Real steps take real time here: each step's motion is held for its duration.
    (Element.prototype as unknown as { animate: unknown }).animate = (_f: Keyframe[], o: { duration: number }) => ({
      finished: new Promise((r) => setTimeout(r, o.duration)),
    });
    f.do("s1", { type: "roll" }, dice(5, 6));
    await act(async () => rerender({ s: snap(false) }));
    await act(async () => vi.advanceTimersByTimeAsync(4000));
    expect(result.current.slowNotice).toBe(true);
    expect(result.current.level).toBe("simple");
  });
});
