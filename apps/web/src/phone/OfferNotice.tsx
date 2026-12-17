import type { PrivateView, PublicView } from "@mte/engine";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { listNames, nameOf } from "../lib/format";
import { vibrate } from "../lib/vibrate";

/** Three short buzzes, so an offer feels different from the two that start a turn. */
export const OFFER_VIBRATION = [60, 50, 60, 50, 60];
/** How long taps are ignored while the notice pushes the screen down. */
export const SHIELD_MS = 500;

/**
 * Offers waiting for this player, and a count that goes up each time a new one arrives. Offers that were
 * already waiting when the page opened are not new. On the player's own turn nothing arrives: the Trade tab's
 * number is enough. When that turn ends, the offers still waiting arrive together, once.
 */
export function useOfferArrivals(priv: PrivateView | null, myTurn: boolean): { arrivals: number; shield: boolean } {
  const seen = useRef<Set<number> | null>(null);
  const [arrivals, setArrivals] = useState(0);
  const [shield, setShield] = useState(false);
  const ids = priv ? priv.offers.filter((o) => o.to === priv.seat).map((o) => o.id) : null;
  const key = ids?.join(",") ?? null;
  useLayoutEffect(() => {
    if (!ids) return;
    if (myTurn) {
      seen.current = new Set();
      return;
    }
    const known = seen.current;
    if (!known) {
      seen.current = new Set(ids);
      return;
    }
    if (ids.every((id) => known.has(id))) return;
    for (const id of ids) known.add(id);
    setArrivals((n) => n + 1);
    setShield(true);
    vibrate(OFFER_VIBRATION);
    // `key` captures what changed in `ids`.
  }, [key, myTurn]);
  useEffect(() => {
    if (!shield) return;
    const t = setTimeout(() => setShield(false), SHIELD_MS);
    return () => clearTimeout(t);
  }, [shield, arrivals]);
  return { arrivals, shield };
}

/** The yellow notice on top of every tab but Trade while offers wait for an answer, except on the player's own turn. Says who, never what is in them. */
export function OfferNotice({ pub, priv, arrivals, reduce, onOpen }: { pub: PublicView; priv: PrivateView; arrivals: number; reduce: boolean; onOpen: () => void }) {
  const incoming = priv.offers.filter((o) => o.to === priv.seat);
  // Only an arrival seen while this notice is up moves it, not coming back from the Trade tab.
  const first = useRef(incoming.length > 0 ? arrivals : -1);
  if (incoming.length === 0) return null;
  const names = incoming.map((o) => nameOf(pub)(o.from));
  const one = names.length === 1;
  const moves = !reduce && arrivals !== first.current;
  return (
    <div key={arrivals} className={`offer-notice${moves ? " arriving" : ""}`} role="status" aria-label="Trade offers for you">
      <span className="offer-notice-count" aria-hidden="true">{names.length}</span>
      <div>
        <b>{one ? "New offer!" : `${names.length} offers for you!`}</b>
        <span className="offer-notice-text">
          {one ? `${names[0]} wants to trade with you.` : `From ${names.length > 3 ? `${names.length} players` : listNames(names)}. You can answer while you wait.`}
        </span>
      </div>
      <button type="button" onClick={onOpen}>
        See offers
      </button>
    </div>
  );
}
