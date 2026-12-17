import { manilaContent as C, type Creditor, type DeckId, type GameEvent, type PublicView, type SeatId } from "@mte/engine";
import { useEffect, useState } from "react";
import { listNames, money, nameOf, owedTo, PRESINTO, squareName } from "./format";
import type { RoomSnapshot } from "./net";

/** A card this player drew, as their own phone shows it. */
export interface DrawnCard {
  deck: DeckId;
  text: string;
  /** What happened because of it, or null when the text already says it all. */
  then: string | null;
  /** It sent the player to Presinto, so the turn may be over before they have read it. */
  away: boolean;
}

/** How long a card that ended the turn stays, unless it is closed. */
export const CARD_AFTER_TURN_MS = 10_000;

const isRelease = (id: string) => Object.values(C.decks).some((d) => d.cards.some((c) => c.id === id && c.effect.type === "releaseCard"));

/** The last card this player drew in a batch of events, with what it did. Release cards have their own pop-up. */
export function drawnCardIn(events: readonly GameEvent[], pub: PublicView, seat: SeatId): DrawnCard | null {
  const at = events.findLastIndex((e) => e.type === "cardDrawn" && e.player === seat);
  const drawn = events[at];
  if (drawn?.type !== "cardDrawn" || isRelease(drawn.card)) return null;
  const name = nameOf(pub);
  const whom = (id: Creditor) => (id === "bank" ? "the bank" : name(id));
  const did: string[] = [];
  let away = false;
  for (const e of events.slice(at + 1)) {
    if (e.type === "turnStarted") break;
    if (e.type === "gotFromBank" && e.player === seat) did.push(`the bank paid you ${money(e.amount)}`);
    else if (e.type === "paidBank" && e.player === seat) did.push(`you paid the bank ${money(e.amount)}`);
    else if (e.type === "taxPaid" && e.player === seat) did.push(`you paid the bank ${money(e.amount)}`);
    else if (e.type === "passedStart" && e.player === seat) did.push(`you got ${money(e.amount)} at ${squareName(0)}`);
    else if (e.type === "moved" && e.player === seat) did.push(`you moved to ${squareName(e.to)}`);
    else if (e.type === "rentPaid" && e.from === seat) did.push(`you paid ${name(e.to)} ${money(e.amount)} ${e.double ? "double rent" : "rent"}`);
    else if (e.type === "fromEach" && e.player === seat) did.push(`you got ${money(e.amount * e.others.length)} in all, ${money(e.amount)} from each player`);
    else if (e.type === "toEach" && e.player === seat) did.push(`you paid ${money(e.amount * e.others.length)} in all, ${money(e.amount)} to each player`);
    else if (e.type === "inDebt" && e.creditor === seat) did.push(`${name(e.player)} still owes you ${money(e.amount)}`);
    else if (e.type === "inDebt" && e.player === seat) did.push(`you owe ${owedTo(e, (id) => whom(id ?? "bank"))} ${money(e.amount)}`);
    else if (e.type === "detained" && e.player === seat) {
      away = true;
      did.push(`you went to ${PRESINTO}`);
    }
  }
  const said = listNames(did);
  return { deck: drawn.deck, text: drawn.text, then: did.length ? `${said[0]!.toUpperCase()}${said.slice(1)}.` : "Nothing to pay this time.", away };
}

/** The card on this player's Hand until they close it or their turn ends. One seen before a reload does not come back. */
export function useDrawnCard(snap: RoomSnapshot | null): [DrawnCard | null, () => void] {
  const [card, setCard] = useState<DrawnCard | null>(null);
  const seat = snap?.private?.seat;
  const mine = !!seat && snap?.public.phase === "playing" && snap.public.turn?.player === seat;
  useEffect(() => {
    if (!snap || !seat || snap.fresh) return;
    const drawn = drawnCardIn(snap.events, snap.public, seat);
    if (drawn) setCard(drawn);
  }, [snap, seat]);
  useEffect(() => {
    if (!card || mine) return;
    const t = setTimeout(() => setCard(null), card.away ? CARD_AFTER_TURN_MS : 0);
    return () => clearTimeout(t);
  }, [card, mine]);
  return [card, () => setCard(null)];
}
