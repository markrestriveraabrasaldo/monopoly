import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { initialMotion, saveMotion } from "../anim/motion";
import type { MotionLevel, Shown } from "../anim/plan";
import { Animator } from "../anim/player";
import { DomStage } from "../anim/stage";
import type { RoomSnapshot } from "../lib/net";
import { Sfx } from "../sound/sfx";

export interface AnimatedBoard {
  rootRef: React.RefObject<HTMLElement | null>;
  shown: Shown | null;
  level: MotionLevel;
  setLevel: (l: MotionLevel) => void;
  /** Set once when the board switched itself to simple motion because the screen was slow. */
  slowNotice: boolean;
  /** The browser is holding sound back until someone taps the board. */
  soundBlocked: boolean;
  unlockSound: () => void;
}

/** Feeds each state from the server through the animator, and plays sound for the steps that run. */
export function useAnimatedBoard(snap: RoomSnapshot | null, soundOn: boolean | null, deps: { sfx?: Sfx; stage?: DomStage } = {}): AnimatedBoard {
  const rootRef = useRef<HTMLElement | null>(null);
  const [level, setLevelState] = useState<MotionLevel>(initialMotion);
  const levelRef = useRef(level);
  const [slowNotice, setSlowNotice] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const sfx = useMemo(() => deps.sfx ?? new Sfx(), [deps.sfx]);
  const animatorRef = useRef<Animator | null>(null);

  const setLevel = useCallback((l: MotionLevel) => {
    levelRef.current = l;
    setLevelState(l);
    saveMotion(l);
    animatorRef.current?.setLevel(l);
  }, []);

  if (!animatorRef.current) {
    const stage =
      deps.stage ??
      new DomStage(() => rootRef.current, {
        simple: () => levelRef.current === "simple",
        view: () => animatorRef.current?.shown?.pub ?? null,
        onSlow: () => {
          if (levelRef.current !== "full") return;
          levelRef.current = "simple";
          setLevelState("simple");
          animatorRef.current?.setLevel("simple");
          setSlowNotice(true);
        },
      });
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

  // Any tap on the board lets the browser start sound.
  useEffect(() => {
    if (!soundBlocked) return;
    const on = () => unlockSound();
    document.addEventListener("pointerdown", on, { once: true });
    return () => document.removeEventListener("pointerdown", on);
  }, [soundBlocked, unlockSound]);

  return { rootRef, shown, level, setLevel, slowNotice, soundBlocked, unlockSound };
}
