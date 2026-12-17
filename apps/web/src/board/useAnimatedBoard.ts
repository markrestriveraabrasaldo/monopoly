import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { initialMotion, prefersReducedMotion, saveMotion, type Smoothness } from "../anim/motion";
import type { MotionLevel, Shown } from "../anim/plan";
import { Animator } from "../anim/player";
import { DomStage } from "../anim/stage";
import type { RoomSnapshot } from "../lib/net";
import { Sfx } from "../sound/sfx";

/** Why the board moves the way it does now, for the Screen check. */
export interface MotionReason {
  why: "start" | "chosen" | "trimmed" | "simple";
  /** What was measured when the board reduced itself. */
  seen?: Smoothness;
}

export interface AnimatedBoard {
  rootRef: React.RefObject<HTMLElement | null>;
  shown: Shown | null;
  level: MotionLevel;
  /** Sets the level. `byHand` is false for the room's saved level arriving when the board connects. */
  setLevel: (l: MotionLevel, byHand?: boolean) => void;
  /** Still Full, with the small extras left out because the screen was slow. */
  trimmed: boolean;
  reason: MotionReason;
  /** The latest measurement, or null when nothing has been measured yet. */
  smoothness: () => Smoothness | null;
  /** True while a game moment is playing. */
  busy: () => boolean;
  /** While true, frames are not judged: the Screen check is running its own test. */
  ignoreFrames: (on: boolean) => void;
  /** Set once when the board switched itself to simple motion because the screen was slow. */
  slowNotice: boolean;
  /** The browser is holding sound back until someone taps the board. */
  soundBlocked: boolean;
  unlockSound: () => void;
  /** A jeepney horn, for a ping. */
  honk: () => void;
  /** One tick of the turn clock. */
  tick: () => void;
  /** Calls a function once no motion is playing. */
  whenIdle: (fn: () => void) => void;
}

/** Feeds each state from the server through the animator, and plays sound for the steps that run. */
export function useAnimatedBoard(snap: RoomSnapshot | null, soundOn: boolean | null, deps: { sfx?: Sfx; stage?: DomStage } = {}): AnimatedBoard {
  const rootRef = useRef<HTMLElement | null>(null);
  const [level, setLevelState] = useState<MotionLevel>(initialMotion);
  const levelRef = useRef(level);
  const [trimmed, setTrimmedState] = useState(false);
  const trimmedRef = useRef(false);
  const [reason, setReason] = useState<MotionReason>({ why: "start" });
  /** Someone chose Full, so the board no longer reduces itself until it is reloaded. */
  const handsOff = useRef(false);
  const ignoring = useRef(false);
  const stageRef = useRef<DomStage | null>(null);
  const [slowNotice, setSlowNotice] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const sfx = useMemo(() => deps.sfx ?? new Sfx(), [deps.sfx]);
  const animatorRef = useRef<Animator | null>(null);

  const setTrimmed = (on: boolean) => {
    trimmedRef.current = on;
    setTrimmedState(on);
  };

  const setLevel = useCallback((l: MotionLevel, byHand = true) => {
    if (byHand) handsOff.current = l === "full";
    setTrimmed(false);
    setSlowNotice(false);
    setReason({ why: byHand ? "chosen" : "start" });
    stageRef.current?.monitor.restart();
    levelRef.current = l;
    setLevelState(l);
    saveMotion(l);
    animatorRef.current?.setLevel(l);
  }, []);

  if (!animatorRef.current) {
    const stage =
      deps.stage ??
      new DomStage(() => rootRef.current, {
        simple: () => levelRef.current !== "full",
        calm: () => levelRef.current === "off" || (levelRef.current === "simple" && prefersReducedMotion()),
        trimmed: () => trimmedRef.current,
        ignoreFrames: () => ignoring.current,
        view: () => animatorRef.current?.shown?.pub ?? null,
        onSlow: (seen) => {
          if (levelRef.current !== "full" || handsOff.current) return;
          // First only the small extras go. Simple comes after that, if the screen is still slow.
          if (!trimmedRef.current) {
            setTrimmed(true);
            setReason({ why: "trimmed", seen });
            return;
          }
          setTrimmed(false);
          setReason({ why: "simple", seen });
          levelRef.current = "simple";
          setLevelState("simple");
          animatorRef.current?.setLevel("simple");
          setSlowNotice(true);
        },
      });
    stageRef.current = stage;
    animatorRef.current = new Animator(
      stage,
      (s) => {
        // Draw the new position before the step's motion starts from the old one.
        try {
          flushSync(() => setShown(s));
        } catch {
          setShown(s);
        }
      },
      { level: levelRef.current, onStep: (step) => sfx.forStep(step) },
    );
  }

  useEffect(() => {
    sfx.on = soundOn !== false;
    if (soundOn !== false) setSoundBlocked(sfx.blocked);
  }, [soundOn, sfx]);

  useEffect(() => {
    if (!snap) return;
    // Joining, the start and the winner have no motion but get a sound (not on the first state after connecting).
    if (!snap.fresh) for (const e of snap.events) sfx.forEvent(e);
    const a = animatorRef.current!;
    // Outside React's commit, so the animator may redraw synchronously before each step.
    queueMicrotask(() => a.receive(snap.public, snap.events, snap.fresh));
  }, [snap, sfx]);

  useEffect(() => {
    const onVis = () => animatorRef.current?.setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const unlockSound = useCallback(() => {
    void sfx.unlock().then(() => setSoundBlocked(sfx.blocked));
  }, [sfx]);

  // Any tap or remote button on the board lets the browser start sound.
  useEffect(() => {
    if (!soundBlocked) return;
    const on = () => unlockSound();
    document.addEventListener("pointerdown", on, { once: true });
    document.addEventListener("keydown", on, { once: true });
    return () => {
      document.removeEventListener("pointerdown", on);
      document.removeEventListener("keydown", on);
    };
  }, [soundBlocked, unlockSound]);

  const smoothness = useCallback(() => stageRef.current?.monitor?.latest ?? null, []);
  const busy = useCallback(() => stageRef.current?.busy ?? false, []);
  const ignoreFrames = useCallback((on: boolean) => void (ignoring.current = on), []);

  const honk = useCallback(() => void sfx.play("turn"), [sfx]);

  const tick = useCallback(() => void sfx.play("tick"), [sfx]);

  const whenIdle = useCallback((fn: () => void) => animatorRef.current!.whenIdle(fn), []);

  return { whenIdle, rootRef, shown, level, setLevel, trimmed, reason, smoothness, busy, ignoreFrames, slowNotice, soundBlocked, unlockSound, honk, tick };
}
