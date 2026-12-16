import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GameEvent, PublicView, SeatId } from "@mte/engine";
import { behindMs, DUR, fromPublic, isMoment, planTimeline, type MotionLevel } from "../anim/plan";
import { MAX_BEHIND_MS, rateFor } from "../anim/player";
import type { RoomSnapshot } from "./net";

/** The message reaches the board a little before it draws, and a TV shows its picture late. */
const START_MS = 200;
/** Each step ends on a drawn frame, so a long walk takes a little more than its steps add up to. */
const STEP_MS = 20;
/** A phone is never further behind the game than this, whatever the board does. */
export const MAX_HOLD_MS = 5000;

/**
 * How long the board needs to show a roll and where it led, so a phone can wait for the token. 0 for anything
 * without a roll: buying, building and trading answer at once. Big moments are not waited for.
 */
export function holdMs(events: readonly GameEvent[], before: PublicView, level: MotionLevel): number {
  if (level === "off" || before.phase !== "playing" || !events.some((e) => e.type === "rolled")) return 0;
  const { steps, resync } = planTimeline(events, fromPublic(before), level);
  // The board jumps to the end instead of playing these.
  if (resync || behindMs(steps) > MAX_BEHIND_MS) return 0;
  const end = steps.findIndex(isMoment);
  const walk = end < 0 ? steps : steps.slice(0, end);
  if (!walk.length) return 0;
  const ms = walk.reduce((n, step, i) => n + step.ms / rateFor(steps.slice(i)) + STEP_MS, START_MS);
  return Math.min(MAX_HOLD_MS, Math.round(ms));
}

/** Several states shown at once: the newest one, with everything that happened on the way to it. */
export const merged = (snaps: readonly RoomSnapshot[]): RoomSnapshot => (snaps.length === 1 ? snaps[0]! : { ...snaps.at(-1)!, events: snaps.flatMap((s) => s.events) });

/** The token on its way: whose it is, and their dice once those have landed on the board. */
export interface Moving {
  player: SeatId;
  dice: [number, number] | null;
}

/**
 * The state a phone shows. After a roll it stays on the state before it until the token has arrived on the
 * board, so the phone does not give away where it lands. It keeps its own time with the board's timings, so it
 * needs nothing from the board and can never be left waiting by one that is off or slow.
 */
export function useInStep(snap: RoomSnapshot | null, level: MotionLevel): { snap: RoomSnapshot | null; moving: Moving | null } {
  const [view, setView] = useState<{ snap: RoomSnapshot | null; moving: Moving | null }>({ snap: null, moving: null });
  const queue = useRef<{ snap: RoomSnapshot; at: number; from: number; roll: Moving | null }[]>([]);
  const latest = useRef<RoomSnapshot | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const levelRef = useRef(level);
  levelRef.current = level;

  const step = useRef<() => void>(() => {});
  step.current = () => {
    clearTimeout(timer.current);
    const now = Date.now();
    const due = queue.current.filter((q) => q.at <= now);
    queue.current = queue.current.slice(due.length);
    const next = queue.current[0];
    const diceAt = next ? next.from + START_MS + DUR.dice : 0;
    const moving = next?.roll ? { player: next.roll.player, dice: now >= diceAt ? next.roll.dice : null } : null;
    setView((v) => ({ snap: due.length ? merged(due.map((q) => q.snap)) : v.snap, moving }));
    if (next) timer.current = setTimeout(() => step.current(), Math.max(0, (next.roll && now < diceAt ? Math.min(diceAt, next.at) : next.at) - now));
  };

  useLayoutEffect(() => {
    if (!snap) return;
    const before = latest.current;
    latest.current = snap;
    const now = Date.now();
    // A phone that just connected shows the game as it is.
    if (snap.fresh || !before) {
      queue.current = [{ snap, at: now, from: now, roll: null }];
    } else {
      const from = Math.max(now, queue.current.at(-1)?.at ?? 0);
      const hold = document.visibilityState === "hidden" ? 0 : holdMs(snap.events, before.public, levelRef.current);
      const rolled = hold ? snap.events.find((e) => e.type === "rolled") : undefined;
      queue.current.push({ snap, from, at: Math.min(now + MAX_HOLD_MS, from + hold), roll: rolled?.type === "rolled" ? { player: rolled.player, dice: rolled.dice } : null });
    }
    step.current();
  }, [snap]);

  // Timers sleep while the page is hidden, so it shows the latest state when someone looks again.
  useEffect(() => {
    const look = () => {
      for (const q of queue.current) q.at = 0;
      if (queue.current.length) step.current();
    };
    document.addEventListener("visibilitychange", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      clearTimeout(timer.current);
    };
  }, []);
  return view;
}

/**
 * The state the board talks about: its voice tips, its history and its notices. It follows the latest state as
 * soon as no motion is playing, so nothing is said before the token gets there.
 */
export function useTold(snap: RoomSnapshot | null, whenIdle: (fn: () => void) => void): RoomSnapshot | null {
  const [told, setTold] = useState<RoomSnapshot | null>(null);
  const queue = useRef<RoomSnapshot[]>([]);
  useEffect(() => {
    if (!snap) return;
    queue.current = snap.fresh ? [snap] : [...queue.current, snap];
    const tell = () => {
      if (!queue.current.length) return;
      const all = queue.current;
      queue.current = [];
      setTold(merged(all));
    };
    if (snap.fresh) return tell();
    // After the animator has been handed this state, which happens right after this commit.
    const t = setTimeout(() => whenIdle(tell), 0);
    return () => clearTimeout(t);
  }, [snap, whenIdle]);
  return told;
}
