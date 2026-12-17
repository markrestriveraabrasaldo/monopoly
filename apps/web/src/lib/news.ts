import { manilaContent as C, type Creditor, type DeckId, type GameEvent, type MissedPlan, type PublicView, type SeatId } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import { describeEvent, money, nameOf, owedTo, squareName } from "./format";
import type { RoomSnapshot } from "./net";
import { missedText, moneyOf, movesText, type Move } from "./plans";

/** One thing that happened in the game, as this phone tells it. */
export interface NewsItem {
  id: number;
  text: string;
  /** A short heading, for what happened to this player. */
  title?: string;
  /** Money this player got (above 0) or paid (below 0). */
  amount?: number;
  /** The square whose picture goes with it. */
  square?: number;
  /** It happened to this player. */
  mine: boolean;
  /** Hand shows it in full, so it pops up on the other tabs only. */
  onHand?: boolean;
  /** No pop-up: the player did it themself, or another part of the phone already shows it. It is still in the list. */
  quiet?: boolean;
}

/** How long a pop-up stays: longer for what happened to this player, with more to read. */
export const NEWS_MS = { mine: 9000, others: 6000 };
/** Pop-ups on screen at once, and lines in the list. */
const POPS = 3;
export const LISTED = 4;

type Draft = Omit<NewsItem, "id" | "mine"> & { mine?: boolean };

const deckAt = (deck: DeckId) => C.squares.findIndex((s) => s.kind === "card" && s.deck === deck);
const presinto = C.squares.findIndex((s) => s.kind === "detention");

const KIND = { built: "build", soldBuilding: "sellBuilding", mortgaged: "mortgage", unmortgaged: "liftMortgage" } as const;

/** What one batch of events means for this player, in their words. Amounts are only ones the board's history shows too. */
export function newsFor(events: readonly GameEvent[], pub: PublicView, seat: SeatId, missed: readonly MissedPlan[] = []): Omit<NewsItem, "id">[] {
  const name = nameOf(pub);
  const toWhom = (id: Creditor) => (id === seat ? "you" : id === "bank" ? "the bank" : name(id));
  const out: Draft[] = [];
  const add = (d: Draft) => void out.push(d);
  let drew = false;
  for (const [i, e] of events.entries()) {
    if (e.type === "cardDrawn" && e.player === seat) drew = true;
    const said = describeEvent(e, (id) => (id === seat ? "You" : name(id)));
    switch (e.type) {
      case "rentPaid":
        // The drawn card on Hand says it too, unless the turn is already over.
        if (e.from === seat) add({ mine: true, onHand: drew && !events.some((x) => x.type === "turnStarted"), title: "You paid rent", text: `To ${name(e.to)}, for landing on ${squareName(e.square)}.`, amount: -e.amount, square: e.square });
        else if (e.to === seat) add({ mine: true, title: "Rent for you!", text: `${name(e.from)} paid rent for ${squareName(e.square)}.`, amount: e.amount, square: e.square });
        else add({ text: `${said}.`, square: e.square });
        break;
      case "fromEach":
      case "toEach": {
        const got = e.type === "toEach";
        // Who drew the card reads it on the card itself.
        if (e.player === seat) add({ mine: true, quiet: true, text: `${got ? "You gave" : "You got"} ${money(e.amount)} ${got ? "to" : "from"} each player.` });
        else if (!e.others.includes(seat)) add({ text: `${said}.` });
        else if (got) add({ mine: true, title: "Libre for you!", text: `${name(e.player)} lost a bet and treats everyone.`, amount: e.amount, square: deckAt("suerte") });
        else add({ mine: true, title: `It's ${name(e.player)}'s birthday!`, text: "Everyone chips in for the pancit.", amount: -e.amount, square: deckAt("tsismis") });
        break;
      }
      case "taxPaid":
        add(e.player === seat ? { mine: true, title: squareName(e.square), text: "You paid this to the bank.", amount: -e.amount, square: e.square } : { text: `${said}.`, square: e.square });
        break;
      case "cardDrawn": {
        const at = deckAt(e.deck);
        // The money the card itself moved comes right after it.
        const then = events[i + 1];
        const amount = then?.type === "gotFromBank" ? then.amount : then?.type === "paidBank" && then.reason === "card" ? -then.amount : then?.type === "fromEach" ? then.amount * then.others.length : then?.type === "toEach" ? -then.amount * then.others.length : undefined;
        const deck = C.decks[e.deck].name;
        add(e.player === seat ? { mine: true, onHand: true, title: deck, text: e.text, amount, square: at } : { text: `${name(e.player)} got ${deck}: “${e.text}”`, square: at });
        break;
      }
      case "gotFromBank":
      case "paidBank": {
        if (e.type === "paidBank" && e.reason === "releaseFee") break;
        if (events[i - 1]?.type === "cardDrawn") break;
        const mine = e.player === seat;
        if (said) add({ mine, quiet: mine, text: `${said}.` });
        break;
      }
      case "passedStart":
        add(e.player === seat ? { mine: true, title: squareName(0), text: "You passed it, so the bank paid you.", amount: e.amount, square: 0 } : { text: `${said}.`, square: 0 });
        break;
      case "detained":
        add(
          e.player === seat
            ? { mine: true, title: "You went to Presinto", text: e.reason === "threeDoubles" ? "You rolled doubles three times in a row." : e.reason === "card" ? "Your card sent you there." : `You landed on ${C.squares.find((s) => s.kind === "goToDetention")!.name}.`, square: presinto }
            : { text: `${said}.`, square: presinto },
        );
        break;
      case "stayedDetained":
        add(e.player === seat ? { mine: true, title: "Still in Presinto", text: e.tries ? `No doubles this time. That was try ${e.tries} of 3.` : "You stay there this turn.", square: presinto } : { text: `${said}.`, square: presinto });
        break;
      case "released":
        add(e.player === seat ? { mine: true, title: "You're out of Presinto!", text: e.how === "doubles" ? "You rolled doubles." : e.how === "card" ? "You used a release card." : e.how === "forced" ? "That was your third try, so you paid the fee." : "You paid the fee.", ...((e.how === "fee" || e.how === "forced") && { amount: -C.releaseFee }), square: presinto } : { text: `${said}.`, square: presinto });
        break;
      case "inDebt":
        // Rent this player owes has its own panel.
        if (e.player === seat) add({ mine: true, quiet: e.for === "rent", title: "You owe money", text: `You owe ${money(e.amount)} to ${owedTo(e, (id) => toWhom(id ?? "bank"))}. Sell, mortgage or trade to pay it.`, square: e.square });
        else add({ mine: e.creditor === seat, text: `${name(e.player)} owes ${owedTo(e, (id) => toWhom(id ?? "bank"))} ${money(e.amount)} and is raising the money.`, square: e.square });
        break;
      case "debtDropped":
        if (e.player === seat) add({ mine: true, title: "Nothing to pay", text: `${name(e.creditor)} is out of the game, so you no longer owe them ${money(e.amount)}.` });
        else add({ text: `${said}.` });
        break;
      case "debtPaid":
        if (e.player === seat) add({ mine: true, title: "Paid", text: `You paid what you owed to ${toWhom(e.creditor)}.`, amount: -e.amount });
        else if (e.creditor === seat) add({ mine: true, title: "Money for you!", text: `${name(e.player)} paid what they owed you.`, amount: e.amount });
        else add({ text: `${said}.` });
        break;
      case "built":
      case "soldBuilding":
      case "mortgaged":
      case "unmortgaged":
        if (e.planned) {
          // Everything one player had planned is one piece of news.
          if (events.slice(0, i).some((x) => "planned" in x && x.player === e.player)) break;
          const did = events.flatMap((x): Move[] => ("planned" in x && x.player === e.player ? [x] : []));
          const what = movesText(did);
          const amount = did.reduce((n, m) => n + moneyOf({ kind: KIND[m.type], square: m.square }), 0);
          add(e.player === seat ? { mine: true, title: "Your plans are done", text: `You ${what}.`, amount, square: did.at(-1)!.square } : { text: `${name(e.player)} ${what}.`, square: e.square });
          break;
        }
        add({ quiet: e.player === seat, text: `${said}.`, square: e.square });
        break;
      case "bought":
      case "declined":
        add({ quiet: e.player === seat, text: `${said}.`, square: e.square });
        break;
      case "auctionStarted":
        // The auction itself is on every tab.
        add({ quiet: true, text: `${said}.`, square: e.square });
        break;
      case "auctionWon":
        add(e.player === seat ? { mine: true, title: "You won the auction!", text: `${squareName(e.square)} is yours.`, amount: -e.amount, square: e.square } : { text: `${said}.`, square: e.square });
        break;
      case "auctionUnsold":
      case "auctionRestarted":
        add({ text: `${said}.`, square: e.square });
        break;
      case "auctionsSkipped":
        add({ text: `${said}.` });
        break;
      case "traded":
        // A trade has its own card or note.
        add({ quiet: true, text: `${describeEvent(e, name)}.` });
        break;
      case "offerClosed":
        if (e.from === seat && e.outcome === "declined") add({ mine: true, title: "Your offer", text: `${name(e.to)} said no.` });
        else if (e.from === seat && e.outcome === "agreed") add({ mine: true, title: "Your offer", text: `${name(e.to)} said yes! It happens when this turn ends.` });
        else if (e.to === seat && e.outcome === "withdrawn") add({ mine: true, title: "Trade offer", text: `${name(e.from)} took their offer back.` });
        break;
      case "autoPlayed":
        add(e.player === seat ? { mine: true, title: "The game finished your turn", text: e.by === "timer" ? "Your time ran out." : "The host skipped it." } : { text: `${said}.` });
        break;
      case "out":
        add({ text: `${describeEvent(e, name)}.` });
        break;
      case "hostChanged":
        add(e.host === seat ? { mine: true, title: "You're the host now", text: "Host buttons are in Options." } : { text: `${said}.` });
        break;
      case "connected":
      case "disconnected":
        if (e.player !== seat) add({ text: `${said}.` });
        break;
      default:
        break;
    }
  }
  if (missed.length && events.some((e) => e.type === "turnStarted" || e.type === "ended")) {
    const all = missed.map(missedText);
    add({ mine: true, title: all.length === 1 ? all[0]!.title : `${all.length} plans didn't happen`, text: all.length === 1 ? all[0]!.text : all.length === 2 ? all.map((x) => x.text).join(" ") : `${all[0]!.text} Properties says why for each.`, square: missed[0]!.square });
  }
  const stop = landing(events, pub, seat);
  if (stop) add(stop);
  return out.map((d) => ({ ...d, mine: d.mine ?? false }));
}

/** A token that stopped where nothing was paid or drawn: say why, so it doesn't look as if the phone missed something. */
function landing(events: readonly GameEvent[], pub: PublicView, seat: SeatId): Draft | null {
  const at = events.findLastIndex((e) => e.type === "moved");
  const e = events[at];
  if (e?.type !== "moved") return null;
  if (events.slice(at).some((x) => ["rentPaid", "taxPaid", "cardDrawn", "detained", "inDebt", "bought", "auctionStarted"].includes(x.type))) return null;
  const mine = e.player === seat;
  const who = mine ? "You" : nameOf(pub)(e.player);
  const place = squareName(e.to);
  const prop = pub.properties[e.to];
  if (pub.turn?.player === e.player && pub.turn.pendingBuy === e.to) return mine ? null : { text: `${who} landed on ${place} and can buy it.`, square: e.to };
  // Passing Kilometer Zero already said so.
  if (e.to === 0) return null;
  const why = prop?.owner === e.player ? (mine ? "It's yours, so there is nothing to pay." : "They own it.") : prop?.owner && prop.mortgaged ? "It's mortgaged, so there is no rent." : "Nothing to pay.";
  return mine ? { mine, title: place, text: why, square: e.to } : { text: `${who} landed on ${place}. ${why}`, square: e.to };
}

/** What happened lately: the pop-ups still on show, and the latest lines that are not. */
export function useNews(snap: RoomSnapshot | null): { pops: NewsItem[]; list: NewsItem[] } {
  const [items, setItems] = useState<(NewsItem & { until: number })[]>([]);
  const n = useRef(0);
  useEffect(() => {
    const seat = snap?.private?.seat;
    if (!snap || !seat || snap.fresh || snap.public.phase !== "playing") return;
    const now = Date.now();
    const fresh = newsFor(snap.events, snap.public, seat, snap.private?.missedPlans).map((d) => ({ ...d, id: ++n.current, until: d.quiet ? 0 : now + (d.mine ? NEWS_MS.mine : NEWS_MS.others) }));
    if (fresh.length) setItems((old) => [...old, ...fresh].slice(-12));
  }, [snap]);
  const [now, setNow] = useState(0);
  const next = Math.min(...items.filter((i) => i.until > Math.max(now, 1)).map((i) => i.until));
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const t = setTimeout(() => setNow(next), Math.max(0, next - Date.now()));
    return () => clearTimeout(t);
  }, [next]);
  const live = items.filter((i) => i.until > now);
  // What happened to this player stays when there is too much to show.
  const keep = new Set([...live.filter((i) => i.mine).slice(-POPS), ...live.filter((i) => !i.mine).slice(-POPS)].slice(0, POPS));
  const pops = live.filter((i) => keep.has(i));
  return { pops, list: items.filter((i) => !keep.has(i)).slice(-LISTED).reverse() };
}
