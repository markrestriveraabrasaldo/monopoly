import type { PublicView } from "@mte/engine";
import { useEffect, useState } from "react";
import { nudgeText } from "../lib/format";

/** How long the current player may take before the board nudges them. */
export const NUDGE_AFTER_MS = 20_000;

/** What changing means "they acted": anything about the turn, the properties, the pause or the connection. */
function actionKey(pub: PublicView | null): string {
  if (!pub || pub.phase !== "playing" || !pub.turn) return "";
  const me = pub.players.find((p) => p.id === pub.turn!.player);
  return JSON.stringify([pub.turn, pub.properties, pub.paused, me?.connected, me?.debt, pub.openOffers.filter((o) => o.from === pub.turn!.player || o.to === pub.turn!.player)]);
}

/**
 * The nudge text once the current player has had 20 seconds with something to do, or null. It goes
 * away as soon as anything they do reaches the board, never shows while the game is paused, and
 * starts counting again after a resume. It only reads the public view: it never touches the clocks.
 */
export function useNudge(pub: PublicView | null): string | null {
  const key = actionKey(pub);
  const [shownFor, setShownFor] = useState<string | null>(null);
  const paused = !!pub?.paused;
  useEffect(() => {
    if (!key || paused) return;
    const t = setTimeout(() => setShownFor(key), NUDGE_AFTER_MS);
    return () => clearTimeout(t);
  }, [key, paused]);
  if (!pub || pub.paused || !key || shownFor !== key) return null;
  return nudgeText(pub);
}
