import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BoardControls } from "../src/board/BoardApp";
import { ScreenCheck, TEST_MS } from "../src/board/ScreenCheck";
import type { AnimatedBoard } from "../src/board/useAnimatedBoard";
import { browserName, missingFeatures, NOT_AVAILABLE, screenSize, verdict } from "../src/lib/screenInfo";

const board = (over: Partial<AnimatedBoard> = {}): AnimatedBoard => ({
  rootRef: { current: null },
  shown: null,
  level: "full",
  setLevel: vi.fn(),
  trimmed: false,
  honk: vi.fn(),
  preview: () => {}, whenIdle: (fn) => fn(),
  reason: { why: "start" },
  smoothness: () => null,
  busy: () => false,
  ignoreFrames: vi.fn(),
  slowNotice: false,
  soundBlocked: false,
  unlockSound: vi.fn(),
  ...over,
});
const panel = () => screen.getByRole("dialog", { name: "Screen check" });
const run = () => fireEvent.click(screen.getByRole("button", { name: "Run test" }));

/** A screen that draws a frame every `ms`. */
function frames(ms: number) {
  vi.useFakeTimers();
  let t = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb((t += ms)), ms));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
}

beforeEach(() => void (location.hash = ""));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Screen check panel (screen-check)", () => {
  it("a board that switched itself says so, with the frames a second it measured", () => {
    const seen = { typicalMs: 50, slowestMs: 180 };
    render(<ScreenCheck anim={board({ level: "simple", reason: { why: "simple", seen }, smoothness: () => seen })} onClose={vi.fn()} />);
    expect(panel().textContent).toContain("switched to Simple because this screen was slow. It measured 20 frames a second.");
    expect(panel().textContent).toContain("Too slow: 20 frames a second");
  });

  it("a board with extras left out says Full and why", () => {
    render(<ScreenCheck anim={board({ trimmed: true, reason: { why: "trimmed", seen: { typicalMs: 50, slowestMs: 60 } } })} onClose={vi.fn()} />);
    expect(panel().textContent).toContain("Full, with small extras left out");
    expect(panel().textContent).toContain("left out small extras because this screen was slow");
  });

  it("a board running well says it runs smoothly", () => {
    render(<ScreenCheck anim={board({ smoothness: () => ({ typicalMs: 16.7, slowestMs: 30 }) })} onClose={vi.fn()} />);
    expect(panel().textContent).toContain("Running smoothly: 60 frames a second");
  });

  it("before any animation it says nothing has been measured and offers the test", () => {
    render(<ScreenCheck anim={board()} onClose={vi.fn()} />);
    expect(panel().textContent).toContain("Nothing measured yet");
    expect(screen.getByRole("button", { name: "Run test" })).toBeTruthy();
  });

  it("a detail the browser hides is marked not available and the others still show", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("");
    vi.stubGlobal("CSS", undefined);
    render(<ScreenCheck anim={board()} onClose={vi.fn()} />);
    expect(screen.getByText("Browser").nextElementSibling!.textContent).toBe(NOT_AVAILABLE);
    expect(screen.getByText("Missing in this browser").nextElementSibling!.textContent).toBe(NOT_AVAILABLE);
    expect(screen.getByText("Motion now").nextElementSibling!.textContent).toBe("Full");
    expect(screenSize({})).toBe(NOT_AVAILABLE);
  });

  it("names the browser and the TV in plain words, and what the browser lacks", () => {
    expect(browserName("Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0.3809.146/6.0 TV Safari/537.36 Chrome/76.0")).toBe("Chrome 76 on Samsung TV (Tizen 6.0)");
    expect(browserName("Mozilla/5.0 (SMART-TV; Linux; Tizen 5.0) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/2.2 Chrome/63.0.3239.84 TV Safari/537.36")).toBe("Samsung Internet 2, built on Chrome 63 on Samsung TV (Tizen 5.0)");
    expect(browserName("Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.88 Safari/537.36")).toBe("Chrome 87 on LG TV (webOS)");
    expect(browserName("Mozilla/5.0 (Linux; NetCast; U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0")).toBe("Chrome 120 on LG TV");
    expect(browserName("something else")).toBe("Unknown browser");
    vi.stubGlobal("CSS", { supports: (a: string) => a !== "translate" });
    expect(missingFeatures()).toContain("separate move and turn steps");
  });

  it("is in the board's Settings", () => {
    const open = vi.fn();
    render(<BoardControls sound={5} onSound={vi.fn()} level="full" onLevel={vi.fn()} soundBlocked={false} onUnlock={vi.fn()} onScreenCheck={open} />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Screen check" }));
    expect(open).toHaveBeenCalled();
  });
});

describe("Run test (screen-check)", () => {
  it.each([
    [16, "63 frames a second, smooth."],
    [33, "30 frames a second, a little slow."],
    [60, "17 frames a second, too slow."],
  ])("a frame every %i ms reads %s", async (ms, words) => {
    frames(ms);
    const anim = board();
    render(<ScreenCheck anim={anim} onClose={vi.fn()} />);
    run();
    expect(screen.getByRole("status").textContent).toContain("Testing for 5 seconds");
    expect(document.querySelectorAll(".sc-car")).toHaveLength(8);
    await act(async () => vi.advanceTimersByTimeAsync(TEST_MS + 10));
    expect(screen.getByRole("status").textContent).toContain(words);
    expect(document.querySelector(".sc-car")).toBeNull();
    expect(anim.setLevel).not.toHaveBeenCalled();
    expect(vi.mocked(anim.ignoreFrames).mock.calls).toEqual([[true], [false]]);
  });

  it("a second press says to wait and starts no second test", async () => {
    frames(16);
    const anim = board();
    render(<ScreenCheck anim={anim} onClose={vi.fn()} />);
    run();
    await act(async () => vi.advanceTimersByTimeAsync(2000));
    run();
    expect(screen.getByRole("status").textContent).toContain("Please wait");
    await act(async () => vi.advanceTimersByTimeAsync(TEST_MS - 1990));
    expect(screen.getByRole("status").textContent).toContain("smooth");
    expect(anim.ignoreFrames).toHaveBeenCalledTimes(2);
  });

  it("does not start while a game moment is playing", () => {
    render(<ScreenCheck anim={board({ busy: () => true })} onClose={vi.fn()} />);
    run();
    expect(screen.getByRole("status").textContent).toContain("Please wait");
    expect(document.querySelector(".sc-car")).toBeNull();
  });

  it("says so when the screen could not be measured", async () => {
    frames(16);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    render(<ScreenCheck anim={board()} onClose={vi.fn()} />);
    run();
    await act(async () => vi.advanceTimersByTimeAsync(TEST_MS + 10));
    expect(screen.getByRole("status").textContent).toContain("could not measure");
  });

  it("40 and 25 frames a second are the edges", () => {
    expect([verdict(25), verdict(26), verdict(40), verdict(41)]).toEqual(["smooth", "a little slow", "a little slow", "too slow"]);
  });
});

describe("nothing private, nothing sent (screen-check)", () => {
  it("holds no name, cash, room id or secret, and talks to nobody", async () => {
    frames(16);
    location.hash = "#/board/room123/boardsecret456/joinsecret789";
    const fetchMock = vi.fn();
    const socket = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("WebSocket", socket);
    const beacon = vi.fn();
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
    const { started } = await import("./fixtures");
    const pub = started(3).pub();
    render(<ScreenCheck anim={board({ shown: { pub } as unknown as AnimatedBoard["shown"] })} onClose={vi.fn()} />);
    run();
    await act(async () => vi.advanceTimersByTimeAsync(TEST_MS + 10));
    const html = panel().outerHTML;
    for (const secret of ["room123", "boardsecret456", "joinsecret789", "₱", location.href, ...pub.players.map((p) => p.nickname)]) expect(html).not.toContain(secret);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(socket).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  });
});
