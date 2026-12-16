import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { planTimeline, fromPublic } from "../src/anim/plan";
import { Animator } from "../src/anim/player";
import { PlayerList } from "../src/board/PlayerList";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { holdMs, MAX_HOLD_MS, useInStep, useTold } from "../src/lib/inStep";
import type { RoomSnapshot } from "../src/lib/net";
import { Hand } from "../src/phone/Hand";
import { fakeAct, started, type Fixture } from "./fixtures";

const snap = (f: Fixture, seat = "s1", fresh = false): RoomSnapshot => ({ public: f.pub(), private: f.priv(seat), events: fresh ? [] : f.events, receivedAt: Date.now(), fresh });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("a phone in step with the board", () => {
  it("waits as long as the board needs for the dice and the token", () => {
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const before = f.pub();
    f.rollTo("s1", "Sampaloc");
    const board = planTimeline(f.events, fromPublic(before)).steps.reduce((n, s) => n + s.ms, 0);
    const hold = holdMs(f.events, before, "full");
    expect(hold).toBeGreaterThanOrEqual(board);
    expect(hold).toBeLessThan(board + 600);
    expect(holdMs(f.events, before, "simple")).toBeLessThan(hold);
    expect(holdMs(f.events, before, "off")).toBe(0);
  });

  it("does not wait for anything without a roll", () => {
    const f = started(3).rollTo("s1", "Sampaloc");
    const before = f.pub();
    f.do("s1", { type: "buy", confirmed: true });
    expect(holdMs(f.events, before, "full")).toBe(0);
  });

  it("keeps the state from before the roll until the token is there, and shows the dice when they land", () => {
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const { result, rerender } = renderHook(({ s }) => useInStep(s, "full"), { initialProps: { s: snap(f, "s1", true) } });
    expect(result.current.moving).toBeNull();
    const before = f.pub();
    f.rollTo("s1", "Sampaloc");
    const hold = holdMs(f.events, before, "full");
    rerender({ s: snap(f) });
    expect(result.current.snap!.public.turn!.pendingBuy).toBeNull();
    expect(result.current.moving).toEqual({ player: "s1", dice: null });
    act(() => void vi.advanceTimersByTime(950));
    expect(result.current.moving).toEqual({ player: "s1", dice: [3, 4] });
    expect(result.current.snap!.public.turn!.pendingBuy).toBeNull();
    act(() => void vi.advanceTimersByTime(hold - 950 - 20));
    expect(result.current.snap!.public.turn!.pendingBuy).toBeNull();
    act(() => void vi.advanceTimersByTime(30));
    expect(result.current.moving).toBeNull();
    expect(result.current.snap!.public.turn!.pendingBuy).not.toBeNull();
  });

  it("shows what came during the wait afterwards, in order, with every event", () => {
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const { result, rerender } = renderHook(({ s }) => useInStep(s, "full"), { initialProps: { s: snap(f, "s2", true) } });
    f.rollTo("s1", "Sampaloc");
    rerender({ s: snap(f, "s2") });
    f.do("s1", { type: "buy", confirmed: true });
    rerender({ s: snap(f, "s2") });
    expect(result.current.snap!.events).toEqual([]);
    act(() => void vi.advanceTimersByTime(MAX_HOLD_MS));
    expect(result.current.snap!.public.turn!.pendingBuy).toBeNull();
    expect(result.current.snap!.public.properties[11]!.owner).toBe("s1");
  });

  it("shows the game as it is after a reconnect or after the phone was away", () => {
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const { result, rerender } = renderHook(({ s }) => useInStep(s, "full"), { initialProps: { s: snap(f, "s1", true) } });
    f.rollTo("s1", "Sampaloc");
    rerender({ s: snap(f) });
    expect(result.current.moving).not.toBeNull();
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.moving).toBeNull();
    expect(result.current.snap!.public.turn!.pendingBuy).not.toBeNull();
    f.do("s1", { type: "decline" });
    rerender({ s: snap(f, "s1", true) });
    expect(result.current.snap!.public.turn!.pendingBuy).toBeNull();
  });

  it("says to watch the board meanwhile, and no turn button works", () => {
    const f = started(3);
    const hand = (seat: string, dice: [number, number] | null) => (
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv(seat)} act={fakeAct()} moving={{ player: "s1", dice }} />
      </ConfirmProvider>
    );
    const line = () => screen.getByRole("status", { name: "What you can do now" }).textContent;
    const { rerender } = render(hand("s1", null));
    expect(line()).toBe("Rolling… Watch the board!");
    expect(screen.getByRole("button", { name: "Roll dice" }).getAttribute("aria-disabled")).toBe("true");
    rerender(hand("s1", [3, 4]));
    expect(line()).toBe("You rolled 7. Watch your token on the board!");
    for (const b of ["Roll dice", "End turn"]) expect(screen.queryByRole("button", { name: b })).toBeNull();
    expect(screen.getByLabelText("Last roll").textContent).toBe("3 + 4 = 7");
    rerender(hand("s2", [3, 4]));
    expect(line()).toBe("Ana rolled 7. Watch the board!");
  });
});

describe("what the board says waits for the token", () => {
  it("says the player is on the move instead of about to roll", () => {
    const pub = started(2).pub();
    const { rerender } = render(<PlayerList pub={pub} />);
    expect(screen.getByText("Ana is about to roll")).toBeTruthy();
    rerender(<PlayerList pub={pub} moving />);
    expect(screen.getByText("Ana is on the move")).toBeTruthy();
  });

  it("hands on the state once the motion has ended, with the events of all states since", async () => {
    vi.useRealTimers();
    const waiting: (() => void)[] = [];
    const a = new Animator({ play: () => new Promise<void>((r) => void waiting.push(r)) }, () => {});
    const whenIdle = (fn: () => void) => a.whenIdle(fn);
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const first = snap(f, "s1", true);
    a.receive(first.public, [], true);
    const { result, rerender } = renderHook(({ s }) => useTold(s, whenIdle), { initialProps: { s: first } });
    const pause = () => act(() => new Promise((r) => setTimeout(r, 5)));
    f.rollTo("s1", "Sampaloc");
    const rolled = snap(f);
    a.receive(rolled.public, rolled.events);
    rerender({ s: rolled });
    await pause();
    expect(result.current).toBe(first);
    f.do("s1", { type: "decline" });
    const declined = snap(f);
    a.receive(declined.public, declined.events);
    rerender({ s: declined });
    await pause();
    expect(result.current).toBe(first);
    for (let i = 0; i < 20; i++) {
      waiting.shift()?.();
      await pause();
    }
    expect(result.current!.public).toBe(declined.public);
    expect(result.current!.events).toEqual([...rolled.events, ...declined.events]);
  });

  it("is not held up when the board skips its motion", () => {
    const a = new Animator({ play: () => new Promise<void>(() => {}) }, () => {});
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    a.receive(f.pub(), [], true);
    f.rollTo("s1", "Sampaloc");
    a.receive(f.pub(), f.events);
    const fn = vi.fn();
    a.whenIdle(fn);
    expect(fn).not.toHaveBeenCalled();
    a.setHidden(true);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
