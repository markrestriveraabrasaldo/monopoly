import { useEffect, useRef, useState } from "react";
import { vibrate } from "../lib/vibrate";

/** Vibration pattern when a player's turn starts: two short buzzes. */
export const TURN_VIBRATION = [120, 80, 120];
const PULSE_MS = 3200;
/** How long the "It's your turn!" sign stays up. */
export const SIGN_MS = 2600;

/**
 * When this phone's turn starts: show the turn sign, light the screen edge and buzz once where the
 * phone can. `myTurn` is null until the game's state is known, so opening the page in the middle of
 * your own turn is not a new turn. Calm mode (reduce motion) skips the moving edge; the sign still shows.
 */
export function useTurnPulse(myTurn: boolean | null, reduce: boolean): { pulse: boolean; sign: boolean } {
  const [pulse, setPulse] = useState(false);
  const [sign, setSign] = useState(false);
  const was = useRef(myTurn);
  useEffect(() => {
    const started = myTurn === true && was.current === false;
    was.current = myTurn;
    if (!myTurn) {
      setPulse(false);
      setSign(false);
    }
    if (!started) return;
    vibrate(TURN_VIBRATION);
    setPulse(true);
    setSign(true);
  }, [myTurn]);
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(false), PULSE_MS);
    return () => clearTimeout(t);
  }, [pulse]);
  useEffect(() => {
    if (!sign) return;
    const t = setTimeout(() => setSign(false), SIGN_MS);
    return () => clearTimeout(t);
  }, [sign]);
  return { pulse: pulse && !reduce, sign };
}
