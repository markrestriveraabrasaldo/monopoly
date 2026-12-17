import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { usePhoneAwake } from "../src/lib/keepAwake";
import { Session } from "../src/phone/Session";
import { usePhoneSounds } from "../src/phone/usePhoneSounds";
import { ONE_AT_A_TIME_MS, PhoneSounds, type PhoneSound } from "../src/sound/phoneSounds";
import type { AudioLike } from "../src/sound/sfx";
import { fakeAct, place, started, type Fixture } from "./fixtures";

function fakeAudio(state: AudioContextState = "running") {
  const ends: number[] = [];
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const node = () => ({ connect: vi.fn(), start: vi.fn(), stop: vi.fn((t: number) => void ends.push(t)), type: "", frequency: param(), gain: param() });
  const a = { state, currentTime: 0, sampleRate: 8000, destination: {}, ends, resume: vi.fn(async () => void (a.state = "running")), createOscillator: vi.fn(node), createGain: vi.fn(node) };
  return a as unknown as AudioLike & { ends: number[]; state: AudioContextState; resume: ReturnType<typeof vi.fn>; createOscillator: ReturnType<typeof vi.fn> };
}
const snap = (f: Fixture, seat: string, events: unknown[] = [], fresh = false) => ({ public: f.pub(), private: f.priv(seat), events, receivedAt: 0, fresh }) as never;

beforeEach(() => localStorage.clear());
afterEach(() => void vi.unstubAllGlobals());

describe("sounds on phones (game-sound)", () => {
  it.each<PhoneSound>(["turn", "offer", "rent"])("%s lasts at most one second", (s) => {
    const a = fakeAudio();
    expect(new PhoneSounds(() => a).play(s)).toBe(true);
    expect(Math.max(...a.ends)).toBeLessThanOrEqual(1);
  });

  it("several at once are one sound", () => {
    const a = fakeAudio();
    const p = new PhoneSounds(() => a);
    expect(p.play("rent", 1000)).toBe(true);
    expect(p.play("offer", 1000 + ONE_AT_A_TIME_MS - 1)).toBe(false);
    expect(p.play("offer", 1000 + ONE_AT_A_TIME_MS)).toBe(true);
  });

  it("held back by the browser, or with no sound at all, nothing breaks; a tap lets it start", async () => {
    const a = fakeAudio("suspended");
    const p = new PhoneSounds(() => a);
    expect(p.play("turn")).toBe(false);
    p.unlock();
    await Promise.resolve();
    expect(p.play("turn")).toBe(true);
    expect(new PhoneSounds(() => null).play("turn")).toBe(false);
    expect(new PhoneSounds(() => { throw new Error("no"); }).play("turn")).toBe(false);
  });

  const played = () => {
    const p = new PhoneSounds(() => fakeAudio());
    const play = vi.spyOn(p, "play");
    return { p, sounds: () => play.mock.calls.map((c) => c[0]) };
  };

  it("plays for a turn, a new offer and rent, each once and only on this player's phone", () => {
    const f = started(3);
    const rent = { type: "rentPaid", from: "s1", to: "s2", square: place("Sampaloc"), amount: 70, label: "" };
    for (const [seat, want] of [["s2", ["turn", "offer", "rent"]], ["s3", ["turn", "offer"]]] as const) {
      const { p, sounds } = played();
      const { rerender } = renderHook((x: Parameters<typeof usePhoneSounds>[0]) => usePhoneSounds(x, p), { initialProps: { turn: false, offers: 0, snap: snap(f, seat, [], true) } });
      expect(sounds()).toEqual([]);
      rerender({ turn: true, offers: 0, snap: snap(f, seat) });
      rerender({ turn: false, offers: 1, snap: snap(f, seat) });
      rerender({ turn: false, offers: 1, snap: snap(f, seat, [rent]) });
      expect(sounds()).toEqual(want);
    }
  });

  it("a reconnect with old events or an offer already waiting is silent", () => {
    const f = started(3);
    const { p, sounds } = played();
    renderHook(() => usePhoneSounds({ turn: false, offers: 0, snap: snap(f, "s2", [{ type: "rentPaid", from: "s1", to: "s2", square: 1, amount: 5 }], true) }, p));
    expect(sounds()).toEqual([]);
  });

  it("the switch is on at first, is remembered on this phone, and silences only sound", () => {
    const a = fakeAudio();
    const p = new PhoneSounds(() => a);
    const { result, unmount } = renderHook(() => usePhoneSounds({ turn: false, offers: 0, snap: null }, p));
    expect(result.current.on).toBe(true);
    act(() => result.current.set(false));
    expect(p.play("turn")).toBe(false);
    unmount();
    expect(renderHook(() => usePhoneSounds({ turn: false, offers: 0, snap: null }, p)).result.current.on).toBe(false);
  });

  it("every player finds the switch in Options", () => {
    const f = started(3);
    for (const seat of ["s1", "s2"]) {
      const set = vi.fn();
      const { unmount } = render(
        <ConfirmProvider>
          <Session pub={f.pub()} priv={f.priv(seat)} act={fakeAct()} roomId="r" transfer={null} requestTransfer={() => {}} phoneSounds={{ on: true, set }} />
        </ConfirmProvider>,
      );
      expect(screen.getByRole("radiogroup", { name: "Phone sounds" })).toBeTruthy();
      fireEvent.click(screen.getByRole("radio", { name: "Off", checked: false }));
      expect(set).toHaveBeenCalledWith(false);
      unmount();
    }
  });
});

describe("the phone stays awake during a game", () => {
  const lockable = (request: () => Promise<unknown>) => vi.stubGlobal("navigator", { userAgent: "x", wakeLock: { request } });

  it("asks while a game runs, again when the page comes back, and lets go when it ends", async () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release }));
    lockable(request);
    const { rerender } = renderHook(({ on }) => usePhoneAwake(on), { initialProps: { on: false } });
    expect(request).not.toHaveBeenCalled();
    rerender({ on: true });
    await act(async () => {});
    expect(request).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new Event("visibilitychange"));
    await act(async () => {});
    expect(request).toHaveBeenCalledTimes(2);
    release.mockClear();
    rerender({ on: false });
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("a refusal or a browser without it changes nothing", async () => {
    lockable(async () => Promise.reject(new Error("no")));
    renderHook(() => usePhoneAwake(true));
    await act(async () => {});
    vi.stubGlobal("navigator", { userAgent: "x" });
    renderHook(() => usePhoneAwake(true));
  });
});
