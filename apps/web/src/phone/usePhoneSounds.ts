import { useEffect, useRef, useState } from "react";
import type { RoomSnapshot } from "../lib/net";
import { phoneSoundStore } from "../lib/storage";
import { PhoneSounds } from "../sound/phoneSounds";

let shared: PhoneSounds | null = null;

/** True when these live events brought this player rent. */
export const gotRent = (snap: RoomSnapshot | null): boolean => {
  const seat = snap?.private?.seat;
  return !!snap && !!seat && !snap.fresh && snap.events.some((e) => (e.type === "rentPaid" && e.to === seat) || (e.type === "toEach" && e.others.includes(seat)) || (e.type === "debtPaid" && e.creditor === seat));
};

/**
 * This phone's three sounds and their switch: the turn sign going up, a new offer, and rent coming in. Each
 * follows something the phone already shows, and only what happens live makes a sound.
 */
export function usePhoneSounds({ turn, offers, snap }: { turn: boolean; offers: number; snap: RoomSnapshot | null }, player: PhoneSounds = (shared ??= new PhoneSounds())) {
  const [on, setOn] = useState(phoneSoundStore.get);
  player.on = on;
  useEffect(() => {
    const unlock = () => player.unlock();
    // Safari counts the end of a touch, not its start.
    for (const e of ["pointerup", "click", "keydown"]) window.addEventListener(e, unlock);
    return () => {
      for (const e of ["pointerup", "click", "keydown"]) window.removeEventListener(e, unlock);
    };
  }, [player]);
  useEffect(() => {
    if (turn) player.play("turn");
  }, [turn, player]);
  const seen = useRef(offers);
  useEffect(() => {
    if (offers === seen.current) return;
    seen.current = offers;
    player.play("offer");
  }, [offers, player]);
  useEffect(() => {
    if (gotRent(snap)) player.play("rent");
  }, [snap, player]);
  return {
    on,
    set: (next: boolean) => {
      phoneSoundStore.set(next);
      player.on = next;
      setOn(next);
      // So the player hears what they turned on.
      if (next) {
        player.unlock();
        player.play("turn");
      }
    },
  };
}
