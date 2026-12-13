import { manilaContent as C, isOwnable, MAX_DETENTION_ATTEMPTS, type PublicView, type SeatId } from "@mte/engine";
import { money, nameOf, squareName } from "./format";

const PRESINTO = 9;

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
  const name = nameOf(pub);
  if (pub.openOffer?.to === seat) return `${name(pub.openOffer.from)} sent you a trade offer. Answer it in Trade.`;
  const t = pub.turn;
  if (!t) return null;
  if (t.player !== seat)
    return `While you wait, you can manage your properties or offer ${name(t.player)} a trade.`;

  if (t.debt) return `You owe ${money(t.debt.amount)} to ${name(t.debt.creditor)}. Sell buildings, mortgage or trade to raise it, or declare bankruptcy.`;
  const tryNo = detentionTry(pub, seat);
  if (tryNo !== null && !t.rolled) {
    const pay = `pay ${money(C.releaseFee)}${releaseCards > 0 ? " or use your release card" : ""}`;
    const last = tryNo >= MAX_DETENTION_ATTEMPTS ? ` This is your last try: if you miss, you pay ${money(C.releaseFee)} and move.` : " A miss ends your turn.";
    return `You're in ${squareName(PRESINTO)}. To leave now, ${pay}, then roll. Or roll for doubles (try ${tryNo} of ${MAX_DETENTION_ATTEMPTS}): doubles get you out.${last}`;
  }
  if (t.pendingBuy !== null)
    return `Buy ${squareName(t.pendingBuy)} for ${money(priceOf(t.pendingBuy))}, or don't buy and it stays unowned.`;
  if (rollsAgain(pub))
    return t.doubles >= 2 ? `Doubles! Roll again. One more double sends you to ${squareName(PRESINTO)}.` : "Doubles! Roll again.";
  if (t.rollOwed) return "Roll the dice to move.";
  return "You can build, mortgage or offer a trade, or end your turn.";
}

/** A short line under the board's turn banner saying what the current player is doing, or null. */
export function boardHint(pub: PublicView): string | null {
  const t = pub.turn;
  if (pub.phase !== "playing" || !t || pub.paused) return null;
  const name = nameOf(pub)(t.player);
  if (t.debt) return `Raising ${money(t.debt.amount)} to pay ${nameOf(pub)(t.debt.creditor)}`;
  const tryNo = detentionTry(pub, t.player);
  if (tryNo !== null && !t.rolled)
    return `In ${squareName(PRESINTO)}: pays ${money(C.releaseFee)} or rolls for doubles (try ${tryNo} of ${MAX_DETENTION_ATTEMPTS})`;
  if (t.pendingBuy !== null) return `Deciding whether to buy ${squareName(t.pendingBuy)}`;
  if (rollsAgain(pub)) return t.doubles >= 2 ? `Doubles! ${name} rolls again. One more sends them to ${squareName(PRESINTO)}` : `Doubles! ${name} rolls again`;
  return null;
}

const ORDINAL = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
export const ordinal = (n: number): string => ORDINAL[n - 1] ?? `${n}th`;

/**
 * Each player's opening roll in play order, with their place. `dice` and `total` are the first roll everyone made;
 * `reRolls` lists the totals of any tie re-rolls that settled the player's place.
 */
export function openingOrder(pub: PublicView): { player: SeatId; dice: [number, number]; total: number; place: number; reRolls: number[] }[] {
  const rolls = pub.openingRolls ?? [];
  if (!rolls.length) return [];
  return pub.order.flatMap((id, i) => {
    const mine = rolls.filter((r) => r.player === id);
    const first = mine[0];
    if (!first) return [];
    return [{ player: id, dice: first.dice, total: first.dice[0] + first.dice[1], place: i + 1, reRolls: mine.slice(1).map((r) => r.dice[0] + r.dice[1]) }];
  });
}

/** True from the start of the game until the first player has rolled. */
export function beforeFirstRoll(pub: PublicView): boolean {
  const t = pub.turn;
  return pub.phase === "playing" && !!t && t.player === pub.order[0] && !t.rolled && pub.players.every((p) => p.position === 0);
}

/** A line for a player's phone saying where their opening roll put them, or null once play is under way. */
export function openingLine(pub: PublicView, seat: SeatId): string | null {
  if (!beforeFirstRoll(pub)) return null;
  const rows = openingOrder(pub);
  const mine = rows.find((r) => r.player === seat);
  if (!mine) return null;
  const how = mine.reRolls.length ? `${mine.total}, tied and re-rolled ${mine.reRolls.join(" then ")}` : String(mine.total);
  if (mine.place === 1) return `You rolled ${how}, the highest, so you go first.`;
  return `You rolled ${how}, so you go ${ordinal(mine.place)}. ${nameOf(pub)(rows[0]!.player)} rolled highest and goes first.`;
}
