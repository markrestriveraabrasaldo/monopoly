import { act, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AFTER_YOUTUBE_MS, CHECK_MS, REST_MS, useKeepAwake } from "../src/lib/keepAwake";

const LG = "Mozilla/5.0 (Linux; NetCast; U) Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0";
type Tube = "none" | "waiting" | "playing";
const start = (youtube: Tube = "none") => renderHook((p: { open: boolean; youtube: Tube; activity: unknown }) => useKeepAwake(p.open, p.youtube, p.activity), { initialProps: { open: true, youtube, activity: 0 } });
const clip = () => document.querySelector<HTMLVideoElement>("video.keep-awake");

describe("keeping the screen on (easier-tv-use)", () => {
  let play: ReturnType<typeof vi.spyOn>;
  let pause: ReturnType<typeof vi.spyOn>;
  const release = vi.fn(() => Promise.resolve());
  const request = vi.fn((): Promise<unknown> => Promise.resolve({ release }));
  beforeEach(() => {
    vi.useFakeTimers();
    play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
    request.mockClear();
    release.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, "wakeLock");
  });
  const onTv = () => vi.spyOn(navigator, "userAgent", "get").mockReturnValue(LG);

  it("a laptop asks for the screen lock and plays no video", () => {
    start();
    expect(request).toHaveBeenCalledWith("screen");
    expect(clip()).toBeNull();
  });

  it("a TV plays a silent looping video, even when the lock is refused or never answered, and removes it at the end", async () => {
    onTv();
    for (const answer of [Promise.reject(new Error("no")), new Promise(() => {})]) {
      request.mockReturnValueOnce(answer);
      play.mockClear();
      const { unmount } = start();
      await act(async () => {});
      expect(play).toHaveBeenCalledTimes(1);
      expect(clip()!.muted && clip()!.loop).toBe(true);
      unmount();
      expect(clip()).toBeNull();
    }
  });

  it("starts the video again each time the TV stops it with an error, but not one that never played", () => {
    onTv();
    const load = vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    const { rerender, unmount } = start();
    play.mockClear();
    fireEvent.error(clip()!);
    expect(play).not.toHaveBeenCalled();
    for (let n = 1; n <= 3; n++) {
      fireEvent.playing(clip()!);
      fireEvent.error(clip()!);
      expect(load).toHaveBeenCalledTimes(n);
      expect(play).toHaveBeenCalledTimes(n);
    }
    // While YouTube plays it stays quiet.
    fireEvent.playing(clip()!);
    rerender({ open: true, youtube: "playing", activity: 0 });
    fireEvent.error(clip()!);
    expect(play).toHaveBeenCalledTimes(3);
    unmount();
  });

  it("leaves the TV's player to YouTube as soon as the host sets a link, also when the video starts over", () => {
    onTv();
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    const { rerender } = start();
    fireEvent.playing(clip()!);
    play.mockClear();
    pause.mockClear();
    rerender({ open: true, youtube: "waiting", activity: 0 });
    expect(pause).toHaveBeenCalled();
    fireEvent.error(clip()!);
    expect(play).not.toHaveBeenCalled();
  });

  it("makes way for YouTube's video, and comes back a while after it goes quiet", () => {
    onTv();
    const { rerender } = start();
    pause.mockClear();
    play.mockClear();
    rerender({ open: true, youtube: "playing", activity: 0 });
    expect(pause).toHaveBeenCalled();
    rerender({ open: true, youtube: "waiting", activity: 0 });
    // Between two songs: not yet.
    act(() => void vi.advanceTimersByTime(AFTER_YOUTUBE_MS - 1));
    expect(play).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("keeps trying when the TV refuses the silent video, and shows it where the board left room", () => {
    onTv();
    const load = vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    const { rerender, unmount } = start("playing");
    const spot = document.createElement("div");
    spot.setAttribute("data-awake-spot", "");
    document.body.append(spot);
    play.mockClear();
    load.mockClear();
    rerender({ open: true, youtube: "waiting", activity: 0 });
    act(() => void vi.advanceTimersByTime(AFTER_YOUTUBE_MS));
    expect(play).toHaveBeenCalledTimes(1);
    expect(clip()!.classList.contains("in-view")).toBe(true);
    // jsdom's video never moves, like one the TV refused.
    act(() => void vi.advanceTimersByTime(CHECK_MS * 3));
    expect(load.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(play.mock.calls.length).toBeGreaterThanOrEqual(3);
    play.mockClear();
    rerender({ open: true, youtube: "playing", activity: 0 });
    act(() => void vi.advanceTimersByTime(CHECK_MS * 3));
    expect(play).not.toHaveBeenCalled();
    expect(clip()!.classList.contains("in-view")).toBe(false);
    spot.remove();
    unmount();
  });

  it("lets the TV rest after 20 quiet minutes, and wakes it when somebody does something", async () => {
    onTv();
    const { rerender } = start();
    await act(async () => {});
    act(() => void vi.advanceTimersByTime(REST_MS - 1000));
    rerender({ open: true, youtube: "none", activity: 1 });
    pause.mockClear();
    act(() => void vi.advanceTimersByTime(REST_MS - 1));
    expect(pause).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(pause).toHaveBeenCalled();
    expect(release).toHaveBeenCalled();
    play.mockClear();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("does nothing while no room is open", () => {
    onTv();
    renderHook(() => useKeepAwake(false, "none", 0));
    expect(request).not.toHaveBeenCalled();
    expect(clip()).toBeNull();
  });
});
