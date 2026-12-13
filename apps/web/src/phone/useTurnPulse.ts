import { useEffect, useRef, useState } from "react";

/** Vibration pattern when a player's turn starts: two short buzzes. */
export const TURN_VIBRATION = [120, 80, 120];
const PULSE_MS = 3200;

/**
 * When this phone's turn starts: pulse the screen edge for a few seconds and buzz once where the
 * phone can. Calm mode (reduce motion) skips the pulse but keeps the buzz, which is not motion.
 */
export function useTurnPulse(myTurn: boolean, reduce: boolean): boolean {
  const [pulse, setPulse] = useState(false);
  const was = useRef(myTurn);
  useEffect(() => {
    const started = myTurn && !was.current;
    was.current = myTurn;
    if (!started) return;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(TURN_VIBRATION);
    } catch {
      // Some browsers refuse vibration without a recent tap; the pulse still shows.
    }
    if (reduce) return;
    setPulse(true);
    const t = setTimeout(() => setPulse(false), PULSE_MS);
    return () => clearTimeout(t);
  }, [myTurn, reduce]);
  return pulse;
}
