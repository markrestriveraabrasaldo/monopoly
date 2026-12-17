import { manilaContent as C, isOwnable, MAX_DETENTION_ATTEMPTS, type PublicView, type SeatId } from "@mte/engine";
import type { Note } from "../anim/plan";
import { listNames, money, nameOf, owedTo, PRESINTO, setName, squareName } from "./format";

/** True when the current player rolled doubles and owes another roll. */
export function rollsAgain(pub: PublicView): boolean {
  const t = pub.turn;
  return !!t && t.rolled && t.rollOwed && !!t.lastDice && t.lastDice[0] === t.lastDice[1];
}

/** Which try for doubles a detained player is on (1 to the maximum), or null when they're not detained. */
export function detentionTry(pub: PublicView, seat: SeatId): number | null {
  const p = pub.players.find((q) => q.id === seat);
  return p?.detentionTries == null ? null : p.detentionTries + 1;
}

function priceOf(i: number): number {
  const s = C.squares[i];
  return s && isOwnable(s) ? s.price : 0;
}

/**
 * One plain sentence for a player's phone: what is happening and what they can do right now.
 * It uses the same conditions as the turn buttons, so it never suggests something the server refuses.
 */
export function nextStep(pub: PublicView, seat: SeatId, releaseCards = 0): string | null {
  if (pub.phase !== "playing") return null;
  const me = pub.players.find((p) => p.id === seat);
  if (!me) return null;
  if (!me.inGame) return "You're out of this game. You can keep watching the board.";
  if (pub.paused) return "The host paused the game. Wait for them to resume it.";
  // The auction says itself what can be done in it.
  if (pub.auction) return pub.turn?.player === seat ? "The auction comes first. Your turn goes on after it." : "The auction comes first. The game goes on after it.";
  const name = nameOf(pub);
  // On their own turn the usual next step stays; the number on the Trade tab says the rest.
  const incoming = pub.turn?.player === seat ? [] : pub.openOffers.filter((o) => o.to === seat);
  if (incoming.length === 1) return `${name(incoming[0]!.from)} sent you a trade offer. Answer it in Trade.`;
  if (incoming.length) return `${incoming.length} offers are waiting for your answer in Trade.`;
  const t = pub.turn;
  if (!t) return null;
  if (me.debt && t.player !== seat)
    return `You owe ${money(me.debt.amount)} to ${owedTo(me.debt, name)}${me.debt.for === "inheritFee" ? " for the mortgaged properties you received" : ""}. Sell buildings or mortgage in Properties to raise it now; it is paid as soon as you have enough. You can't roll until it is paid.`;
  if (t.player !== seat)
    return "While you wait, you can plan houses and mortgages in Properties, or trade with anyone.";

  if (t.debt)
    return `You owe ${money(t.debt.amount)} to ${owedTo(t.debt, name)}. Sell buildings, mortgage or trade to raise it, or declare bankruptcy. ${
      t.debt.for === "rent" ? "When you have enough, press Pay rent." : "It is paid by itself as soon as you have enough."
    }`;
  const tryNo = detentionTry(pub, seat);
  if (tryNo !== null && !t.rolled) {
    const pay = `pay ${money(C.releaseFee)}${releaseCards > 0 ? " or use your release card" : ""}`;
    const last = tryNo >= MAX_DETENTION_ATTEMPTS ? ` This is your last try: if you miss, you pay ${money(C.releaseFee)} and move.` : " A miss ends your turn.";
    return `You're in ${PRESINTO}. To leave now, ${pay}, then roll. Or roll for doubles (try ${tryNo} of ${MAX_DETENTION_ATTEMPTS}): doubles get you out.${last}`;
  }
  if (t.pendingBuy !== null)
    return pub.settings.auctions
      ? `Buy ${squareName(t.pendingBuy)} for ${money(priceOf(t.pendingBuy))}. If you don't, everyone can bid for it, you too.`
      : `Buy ${squareName(t.pendingBuy)} for ${money(priceOf(t.pendingBuy))}, or don't buy and it stays unowned.`;
  if (rollsAgain(pub))
    return t.doubles >= 2 ? `Doubles! Roll again. One more double sends you to ${PRESINTO}.` : "Doubles! Roll again.";
  if (t.rollOwed) return "Roll the dice to move.";
  return "You can build, mortgage or offer a trade, or end your turn.";
}

/** A short line under the board's turn banner saying what the current player is doing, or null. */
export function boardHint(pub: PublicView): string | null {
  const t = pub.turn;
  if (pub.phase !== "playing" || !t || pub.paused || pub.auction) return null;
  const name = nameOf(pub)(t.player);
  if (t.debt) return `Raising ${money(t.debt.amount)} to pay ${owedTo(t.debt, nameOf(pub))}`;
  const tryNo = detentionTry(pub, t.player);
  if (tryNo !== null && !t.rolled)
    return `In ${PRESINTO}: pays ${money(C.releaseFee)} or rolls for doubles (try ${tryNo} of ${MAX_DETENTION_ATTEMPTS})`;
  if (t.pendingBuy !== null) return `Deciding whether to buy ${squareName(t.pendingBuy)}`;
  if (rollsAgain(pub)) return t.doubles >= 2 ? `Doubles! ${name} rolls again. One more sends them to ${PRESINTO}` : `Doubles! ${name} rolls again`;
  return null;
}

/**
 * Who needs only one more place for a full colour that nobody owns yet, at most two of them: first the one whose vehicle has the
 * fewest squares to go to it. A place someone owns is left out, because naming it would hint at a trade.
 * Owners are public, and nothing here knows who can pay.
 */
export function oneAway(pub: PublicView): string[] {
  const close: { ahead: number; text: string }[] = [];
  for (const p of pub.players) {
    if (!p.inGame) continue;
    let best: { ahead: number; text: string } | null = null;
    for (const set of C.sets) {
      const squares = C.squares.filter((q) => q.kind === "district" && q.set === set.id).map((q) => q.index);
      const missing = squares.filter((i) => pub.properties[i]?.owner !== p.id);
      if (missing.length !== 1) continue;
      const i = missing[0]!;
      if (pub.properties[i]?.owner) continue;
      const ahead = (i - p.position + C.squares.length) % C.squares.length || C.squares.length;
      if (!best || ahead < best.ahead) best = { ahead, text: `${p.nickname} needs ${squareName(i)} to complete ${set.name}` };
    }
    if (best) close.push(best);
  }
  return close.sort((a, b) => a.ahead - b.ahead).slice(0, 2).map((c) => c.text);
}

/** The words on a sign: what happened in a few of them, then what it means. */
export function noteText(n: Note, pub: PublicView): { head: string; why: string } {
  const name = nameOf(pub);
  switch (n.kind) {
    case "fullColour":
      return {
        head: `${name(n.player)} completed ${setName(n.set)}!`,
        why: n.mortgaged.length
          ? `Rent is doubled on places without houses. To build, ${name(n.player)} first lifts the mortgage on ${listNames(n.mortgaged.map(squareName))}.`
          : `Rent is doubled on places without houses, and ${name(n.player)} can build now.`,
      };
    case "freed":
      return {
        head: "Out!",
        why:
          n.how === "doubles"
            ? `Doubles got ${name(n.player)} out`
            : n.how === "fee"
              ? `${name(n.player)} paid ${money(C.releaseFee)} and can roll now`
              : n.how === "card"
                ? `${name(n.player)} used a release card and can roll now`
                : `No doubles in ${MAX_DETENTION_ATTEMPTS} tries: ${name(n.player)} pays ${money(C.releaseFee)} and moves`,
      };
    case "stayed":
      return { head: n.tries ? `${n.tries} of ${MAX_DETENTION_ATTEMPTS} tries` : "Still in", why: n.tries ? `No doubles, so ${name(n.player)} stays` : `${name(n.player)} stays this turn` };
    case "notSold":
      return { head: "Not sold", why: `The next player to land here can buy it` };
    case "finalTurn":
      return { head: "Final turn!", why: "Time is up. After this turn, the richest player wins: cash, places and houses all count." };
  }
}

const ORDINAL = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
export const ordinal = (n: number): string => ORDINAL[n - 1] ?? `${n}th`;

export interface OpeningRow {
  player: SeatId;
  /** The first roll the player made, or null if they haven't rolled yet. */
  dice: [number, number] | null;
  total: number | null;
  /** Settled place, or null while it is still being decided. */
  place: number | null;
  /** Totals of tie re-rolls so far. */
  reRolls: number[];
  /** Still has to roll this round. */
  waiting: boolean;
  /** Tied with someone and rolling again. */
  tied: boolean;
}

/**
 * Each player's opening roll, in place order once known. While players are still rolling, places are filled in
 * only for players whose place is settled; tied players share a group and roll again.
 */
export function openingOrder(pub: PublicView): OpeningRow[] {
  const rolls = pub.openingRolls ?? [];
  const o = pub.opening;
  if (!o && !rolls.length) return [];
  const groups = o ? o.groups : pub.order.map((id) => [id]);
  let at = 0;
  return groups.flatMap((g) => {
    const start = at + 1;
    at += g.length;
    const settled = g.length === 1 && !(o && o.round === 1 && o.waiting.length > 0);
    return g.map((id) => {
      const mine = rolls.filter((r) => r.player === id);
      const first = mine[0];
      return {
        player: id,
        dice: first ? first.dice : null,
        total: first ? first.dice[0] + first.dice[1] : null,
        place: settled ? start : null,
        reRolls: mine.slice(1).map((r) => r.dice[0] + r.dice[1]),
        waiting: !!o?.waiting.includes(id),
        tied: g.length > 1 && !!o && o.round > 1,
      };
    });
  });
}

/** True while players roll for the first turn, and after that until the first player has rolled to move. */
export function beforeFirstRoll(pub: PublicView): boolean {
  if (pub.phase !== "playing") return false;
  if (pub.opening) return true;
  const t = pub.turn;
  return !!t && t.player === pub.order[0] && !t.rolled && pub.players.every((p) => p.position === 0);
}

/** A line for a player's phone saying where their opening roll put them, or null once play is under way. */
export function openingLine(pub: PublicView, seat: SeatId): string | null {
  if (!beforeFirstRoll(pub) || pub.opening) return null;
  const rows = openingOrder(pub);
  const mine = rows.find((r) => r.player === seat);
  if (!mine || mine.place === null) return null;
  const how = mine.reRolls.length ? `${mine.total}, tied and re-rolled ${mine.reRolls.join(" then ")}` : String(mine.total);
  if (mine.place === 1) return `You rolled ${how}, the highest, so you go first.`;
  return `You rolled ${how}, so you go ${ordinal(mine.place)}. ${nameOf(pub)(rows[0]!.player)} rolled highest and goes first.`;
}
