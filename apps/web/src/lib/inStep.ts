import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GameEvent, PublicView, SeatId } from "@mte/engine";
import { DUR, fromPublic, isBetween, isMoment, onlyScenes, planTimeline, type MotionLevel } from "../anim/plan";
import { rateFor } from "../anim/player";
import type { RoomSnapshot } from "./net";

/** The message reaches the board a little before it draws, and a TV shows its picture late. */
const START_MS = 200;
/** Each step ends on a drawn frame, so a long walk takes a little more than its steps add up to. */
const STEP_MS = 20;
/** A phone is never further behind the game than this, whatever the board does. */
export const MAX_HOLD_MS = 5000;
/** The trades between turns add at most this much: three scenes, and the signs of the colours they complete. */
export const MAX_TRADES_MS = 24_000;

/**
 * How long the board needs to show a roll and where it led, so a phone can wait for the token. 0 for anything
 * without a roll: buying, building and trading answer at once. Big moments are not waited for, except the trades
 * and plans between turns: the next player can't roll before those are over. `walk` is how long it takes to get to
 * them, and `moves` how long the sign with the plans stays after the trades.
 */
export function holds(events: readonly GameEvent[], before: PublicView, level: MotionLevel): { walk: number; trades: number; moves: number } {
  const none = { walk: 0, trades: 0, moves: 0 };
  const rolled = level !== "off" && events.some((e) => e.type === "rolled");
  if (before.phase !== "playing" || (!rolled && !events.some((e) => e.type === "traded" || "planned" in e))) return none;
  const { steps: all, resync } = planTimeline(events, fromPublic(before), level === "off" ? "simple" : level);
  const steps = level === "off" ? onlyScenes(all) : all;
  // The board jumps to the end instead of playing these.
  if (resync) return none;
  const time = (from: number, to: number) => steps.slice(from, to).reduce((n, step, i) => n + step.ms / rateFor(steps.slice(from + i)) + STEP_MS, 0);
  const scenes = steps.findIndex(isBetween);
  const end = scenes < 0 ? steps.findIndex(isMoment) : scenes;
  const plans = steps.findIndex((st) => st.kind === "moves");
  const last = plans < 0 ? steps.findLastIndex(isBetween) + 1 : plans;
  const walk = scenes < 0 && !rolled ? 0 : time(0, end < 0 ? steps.length : end);
  return {
    walk: walk || scenes >= 0 ? Math.min(MAX_HOLD_MS, Math.round(START_MS + walk)) : 0,
    trades: scenes < 0 ? 0 : Math.min(MAX_TRADES_MS, Math.round(time(scenes, last))),
    moves: plans < 0 ? 0 : Math.round(time(plans, plans + 1)),
  };
}

/** The whole time a phone waits for the board after these events. */
export function holdMs(events: readonly GameEvent[], before: PublicView, level: MotionLevel): number {
  const h = holds(events, before, level);
  return h.walk + h.trades + h.moves;
}

/** Several states shown at once: the newest one, with everything that happened on the way to it. */
export const merged = (snaps: readonly RoomSnapshot[]): RoomSnapshot => (snaps.length === 1 ? snaps[0]! : { ...snaps.at(-1)!, events: snaps.flatMap((s) => s.events) });

/** The token on its way: whose it is, and their dice once those have landed on the board. */
export interface Moving {
  player: SeatId;
  dice: [number, number] | null;
  /** The turn is over and the board shows the trades that were agreed during it. */
  trades?: boolean;
  /** Of those, it is now showing what waiting players had planned. */
  moves?: boolean;
}

/**
 * The state a phone shows. After a roll it stays on the state before it until the token has arrived on the
 * board, so the phone does not give away where it lands. It keeps its own time with the board's timings, so it
 * needs nothing from the board and can never be left waiting by one that is off or slow.
 */
export function useInStep(snap: RoomSnapshot | null, level: MotionLevel): { snap: RoomSnapshot | null; moving: Moving | null } {
  const [view, setView] = useState<{ snap: RoomSnapshot | null; moving: Moving | null }>({ snap: null, moving: null });
  const queue = useRef<{ snap: RoomSnapshot; at: number; from: number; roll: Moving | null; /** When the trades between turns start, or null. */ tradesAt: number | null; /** When the sign with the plans starts. */ movesAt?: number }[]>([]);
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
    const tradesAt = next?.tradesAt ?? null;
    const moving =
      next && tradesAt !== null && now >= tradesAt
        ? { player: next.snap.public.turn?.player ?? "", dice: null, trades: true, ...(next.movesAt !== undefined && now >= next.movesAt ? { moves: true } : {}) }
        : next?.roll
          ? { player: next.roll.player, dice: now >= diceAt ? next.roll.dice : null }
          : null;
    setView((v) => ({ snap: due.length ? merged(due.map((q) => q.snap)) : v.snap, moving }));
    if (!next) return;
    const wakes = [next.at, ...(next.roll ? [diceAt] : []), ...(tradesAt !== null ? [tradesAt] : []), ...(next.movesAt !== undefined ? [next.movesAt] : [])].filter((t) => t > now);
    timer.current = setTimeout(() => step.current(), Math.max(0, Math.min(next.at, ...wakes) - now));
  };

  useLayoutEffect(() => {
    if (!snap) return;
    const before = latest.current;
    latest.current = snap;
    const now = Date.now();
    // A phone that just connected shows the game as it is.
    if (snap.fresh || !before) {
      queue.current = [{ snap, at: now, from: now, roll: null, tradesAt: null }];
    } else if (snap.missed) {
      // Back after a short gap: the board has shown all this already, so it is not held back, but nothing is left out.
      for (const q of queue.current) q.at = now;
      queue.current.push({ snap, at: now, from: now, roll: null, tradesAt: null });
    } else {
      const from = Math.max(now, queue.current.at(-1)?.at ?? 0);
      const { walk, trades, moves } = document.visibilityState === "hidden" ? { walk: 0, trades: 0, moves: 0 } : holds(snap.events, before.public, levelRef.current);
      const rolled = walk ? snap.events.find((e) => e.type === "rolled") : undefined;
      const there = Math.max(from, Math.min(now + MAX_HOLD_MS, from + walk));
      queue.current.push({ snap, from, at: there + trades + moves, tradesAt: trades || moves ? there : null, ...(moves ? { movesAt: there + trades } : {}), roll: rolled?.type === "rolled" ? { player: rolled.player, dice: rolled.dice } : null });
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
