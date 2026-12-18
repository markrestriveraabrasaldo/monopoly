import { manilaContent as C, MAX_DETENTION_ATTEMPTS, transferFee, type DebtFor, type GameEvent, type PublicView, type RaiseStep, type RentQuote, type SeatId } from "@mte/engine";

export const money = (n: number): string => `${C.currency}${n.toLocaleString("en-PH")}`;

/** The rent in words, for screen readers and the property card. */
export const rentWords = (q: RentQuote): string =>
  q.kind === "amount" ? `rent ${money(q.amount)}` : q.kind === "perPip" ? `rent is the dice total × ${money(q.multiplier)}` : "no rent";

export const squareName = (i: number): string => C.squares[i]?.name ?? `Square ${i}`;
/** The name of the square that holds detained players. */
export const PRESINTO: string = C.squares.find((s) => s.kind === "detention")?.name ?? "detention";

export function setColor(i: number): string | null {
  const sq = C.squares[i];
  if (sq?.kind !== "district") return null;
  return C.sets.find((s) => s.id === sq.set)?.color ?? null;
}

/** The name of a colour. */
export const setName = (id: string): string => C.sets.find((s) => s.id === id)?.name ?? id;

export const tokenOf = (id: string) => C.tokens.find((t) => t.id === id);

/** Who a debt is owed to, in words. */
export function owedTo(d: { creditor: SeatId | "bank"; shares?: SeatId[] }, name: (id: SeatId | "bank" | null) => string): string {
  return !d.shares ? name(d.creditor) : d.shares.length === 1 ? name(d.shares[0]!) : "the other players";
}

export function nameOf(pub: PublicView): (id: SeatId | "bank" | null) => string {
  return (id) => {
    if (id === "bank") return "the bank";
    if (!id) return "nobody";
    return pub.players.find((p) => p.id === id)?.nickname ?? "a former player";
  };
}

/** "Ana", "Ana and Ben", "Ana, Ben and Carla". */
export const listNames = (names: string[], last = "and"): string =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${last} ${names[names.length - 1]}`;

/** The board's line about open trade offers: who is trading with the player on turn, never what is in them. */
export function tradingLine(pub: PublicView): string | null {
  const on = pub.turn?.player;
  const open = pub.openOffers.filter((o) => o.from === on || o.to === on);
  if (!on || !open.length) return null;
  const name = nameOf(pub);
  const who = open.map((o) => name(o.from === on ? o.to : o.from));
  return `${who.length > 3 ? `${who.length} players` : listNames(who)} ${who.length > 1 ? "are" : "is"} trading with ${name(on)}`;
}

/** One line of public history. Never includes cash balances or trade cash. */
export function describeEvent(e: GameEvent, name: (id: SeatId | "bank" | null) => string): string | null {
  switch (e.type) {
    case "joined":
      return `${name(e.player)} joined`;
    case "kicked":
      return `${name(e.player)} was removed by the host`;
    case "started": {
      const rolls = e.rolls ?? [];
      if (!rolls.length) return "The game has started";
      const say = (id: SeatId) => {
        const t = rolls.filter((r) => r.player === id).map((r) => r.dice[0] + r.dice[1]);
        return `${name(id)} ${t[0]}${t.length > 1 ? ` (tied, re-rolled ${t.slice(1).join(", then ")})` : ""}`;
      };
      return `The game has started. Everyone rolled for the first turn: ${e.order.map(say).join(", ")}. ${name(e.order[0]!)} goes first`;
    }
    case "openingBegan":
      return "Everyone rolls for the first turn. Highest goes first";
    case "openingRolled":
      return e.auto
        ? `${name(e.player)} hadn't rolled, so the host rolled ${e.dice[0]} and ${e.dice[1]} for them`
        : `${name(e.player)} rolled ${e.dice[0]} and ${e.dice[1]} for the first turn`;
    case "openingTied": {
      const who = e.players.map((id) => name(id));
      return `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]} tied and roll again`;
    }
    case "turnStarted":
      return `${name(e.player)}'s turn`;
    case "rolled":
      return `${name(e.player)} rolled ${e.dice[0]} and ${e.dice[1]}${e.dice[0] === e.dice[1] ? " (doubles!)" : ""}`;
    case "moved":
      return null;
    case "passedStart":
      return `${name(e.player)} passed ${squareName(0)} and collected ${money(e.amount)}`;
    case "bought":
      return `${name(e.player)} bought ${squareName(e.square)} for ${money(e.price)}`;
    case "declined":
      return `${name(e.player)} didn't buy ${squareName(e.square)}`;
    case "auctionStarted":
      return `${squareName(e.square)} is up for auction${e.of > 1 ? ` (${e.number} of ${e.of})` : ""}`;
    case "auctionWon":
      return `${name(e.player)} won the auction for ${squareName(e.square)}: ${money(e.amount)}`;
    case "auctionUnsold":
      return `Nobody wanted ${squareName(e.square)}, so it stays with the bank`;
    case "auctionRestarted":
      return `${name(e.player)} had the highest bid and left, so bidding for ${squareName(e.square)} starts again`;
    case "auctionsSkipped":
      return `The host skipped ${e.left === 1 ? "the last auction" : `the last ${e.left} auctions`}`;
    case "bid":
    case "auctionPassed":
      // The auction itself shows these while it is on.
      return null;
    case "rentPaid":
      return `${name(e.from)} paid ${money(e.amount)} ${e.double ? "double rent" : "rent"} to ${name(e.to)} for ${squareName(e.square)}`;
    case "fromEach":
      return `${name(e.player)} got ${money(e.amount)} from each player`;
    case "toEach":
      return `${name(e.player)} gave ${money(e.amount)} to each player`;
    case "debtDropped":
      return `${name(e.player)} no longer owes ${name(e.creditor)} ${money(e.amount)}`;
    case "taxPaid":
      return `${name(e.player)} paid ${money(e.amount)} for ${squareName(e.square)}`;
    case "paidBank":
      // The release line that follows says why, with the amount.
      if (e.reason === "releaseFee") return null;
      if (e.reason === "inheritFee") return inheritFeeLine(name(e.player), e.amount);
      if (e.reason === "tradeFee") return tradeFeeLine(name(e.player), e.amount);
      return `${name(e.player)} paid ${money(e.amount)} to the bank`;
    case "gotFromBank":
      return `${name(e.player)} collected ${money(e.amount)}`;
    case "cardDrawn":
      return `${name(e.player)} drew ${C.decks[e.deck].name}: "${e.text}"`;
    case "detained":
      return e.reason === "threeDoubles"
        ? `${name(e.player)} rolled doubles three times in a row and went to ${PRESINTO}`
        : `${name(e.player)} went to ${PRESINTO}`;
    case "released":
      return e.how === "doubles"
        ? `${name(e.player)} rolled doubles and got out of ${PRESINTO}`
        : e.how === "fee"
          ? `${name(e.player)} paid ${money(C.releaseFee)} to get out of ${PRESINTO}`
          : e.how === "card"
            ? `${name(e.player)} used a release card to get out of ${PRESINTO}`
            : `${name(e.player)} missed a third time, paid ${money(C.releaseFee)} and got out of ${PRESINTO}`;
    case "stayedDetained":
      return e.tries
        ? `${name(e.player)} missed doubles (try ${e.tries} of ${MAX_DETENTION_ATTEMPTS}) and stays in ${PRESINTO}`
        : `${name(e.player)} stays in ${PRESINTO}`;
    case "inDebt":
      return `${name(e.player)} owes ${money(e.amount)} to ${owedTo(e, (id) => name(id ?? "bank"))} and must raise the money`;
    case "debtPaid":
      return `${name(e.player)} paid ${money(e.amount)} to ${name(e.creditor)}`;
    case "built":
      return `${name(e.player)} built on ${squareName(e.square)}`;
    case "soldBuilding":
      return `${name(e.player)} sold a building on ${squareName(e.square)}`;
    case "mortgaged":
      return `${name(e.player)} mortgaged ${squareName(e.square)}`;
    case "unmortgaged":
      return `${name(e.player)} lifted the mortgage on ${squareName(e.square)}`;
    case "offerOpened":
      return `${name(e.from)} made an offer to ${name(e.to)}`;
    case "offerClosed":
      // The board shows it when it happens, after the turn.
      if (e.outcome === "agreed") return null;
      return e.outcome === "countered" ? `${name(e.to)} made a counter-offer` : `The offer between ${name(e.from)} and ${name(e.to)} was ${e.outcome}`;
    case "traded":
      return `${name(e.a)} and ${name(e.b)} traded: ${tradeSummary(e, name)}`;
    case "autoPlayed":
      return e.by === "timer" ? `Time ran out: ${name(e.player)}'s turn was finished automatically` : `The host skipped ${name(e.player)}'s turn`;
    case "waiting":
      return `Waiting for ${name(e.player)} to reconnect`;
    case "paused":
      return "The host paused the game";
    case "resumed":
      return "The game resumed";
    case "hostChanged":
      return `${name(e.host)} is now the host`;
    case "connected":
      return `${name(e.player)} reconnected`;
    case "disconnected":
      return `${name(e.player)} lost connection`;
    case "out":
      return e.reason === "bankrupt"
        ? `${name(e.player)} went bankrupt${e.creditor && e.creditor !== "bank" ? ` owing ${name(e.creditor)}` : " owing the bank"}`
        : e.reason === "left"
          ? `${name(e.player)} left the game`
          : `${name(e.player)} was removed from the game`;
    case "finalTurn":
      return "Time is up: this is the final turn";
    case "ended":
      if (e.reason === "newGame") return e.by === "board" ? "The board started a new game" : `${name(e.by ?? null)} (host) started a new game`;
      return `Game over. Winner${e.winners.length > 1 ? "s" : ""}: ${e.winners.map((w) => name(w)).join(" and ")}`;
    case "renamed":
      return `A player was renamed to ${e.nickname}`;
    case "settingsChanged":
      return null;
    default:
      return null;
  }
}

/** Why a place is up for auction, for the board and every phone. */
export function auctionWhy(a: NonNullable<PublicView["auction"]>, name: (id: SeatId) => string, seat?: SeatId): string {
  if (a.lost) return `${name(a.lost)} had the highest bid and left, so bidding starts again.`;
  if (a.why === "bankrupt") return `${name(a.from)} went bankrupt, so ${a.of > 1 ? `${a.of} places are` : "this place is"} up for auction.`;
  return a.from === seat ? "You didn't buy it, so anyone can bid. You too!" : `${name(a.from)} didn't buy it, so anyone can bid.`;
}

// ---------------------------------------------------------------- big moments
// One function per message, so the board, the phones and the history always say the same thing.

type Name = (id: SeatId | "bank" | null) => string;

const WORD_ORDINAL = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
export const ordinalWord = (n: number): string => WORD_ORDINAL[n - 1] ?? `${n}th`;
const PLACE = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
export const place = (n: number): string => PLACE[n - 1] ?? `${n}th`;

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What a debt was for, as the end of "couldn't pay ₱X ... to Y". */
export function debtWhat(d: { amount: number; for: DebtFor; square?: number }): string {
  switch (d.for) {
    case "rent":
      return `${money(d.amount)} rent`;
    case "tax":
      return `${money(d.amount)}${d.square !== undefined ? ` for ${squareName(d.square)}` : ""}`;
    case "card":
      return `the ${money(d.amount)} a card asked for`;
    case "releaseFee":
      return `the ${money(d.amount)} fee to leave ${PRESINTO}`;
    case "inheritFee":
      return `the ${money(d.amount)} fee on mortgaged properties they received`;
    default:
      return money(d.amount);
  }
}

export interface OutStrip {
  head: string;
  why: string;
  /** Where their properties went. */
  where: string;
}

/**
 * The bankruptcy strip on the board. `debt` is what they owed when they went out (public: it came
 * with the inDebt event), `properties` how many they owned just before.
 */
export function outStrip(
  who: string,
  reason: "bankrupt" | "left" | "removed",
  creditor: SeatId | "bank" | null,
  debt: { amount: number; for: DebtFor; square?: number; shares?: SeatId[] } | null,
  properties: number,
  name: Name,
  couldRaise?: boolean,
  /** Their places are auctioned next. */
  auctioned = false,
): OutStrip {
  const to = creditor && creditor !== "bank" ? name(creditor) : null;
  const head = reason === "bankrupt" ? `${who.toUpperCase()} IS OUT` : reason === "left" ? `${who.toUpperCase()} LEFT` : `${who.toUpperCase()} WAS REMOVED`;
  const why =
    reason === "bankrupt"
      ? debt
        ? `Couldn't pay ${debtWhat(debt)} to ${to ?? owedTo({ creditor: "bank", shares: debt.shares }, () => "the bank")}${couldRaise === undefined ? "" : couldRaise ? " and chose to go bankrupt" : ", even after selling everything"}.`
        : `Couldn't pay what they owed ${to ?? "the bank"}.`
      : reason === "left"
        ? "They left the game."
        : "The host removed them after their turns kept timing out.";
  const where =
    properties === 0
      ? `${who} had no properties`
      : to
        ? `${who}'s ${count(properties, "property", "properties")} go${properties === 1 ? "es" : ""} to ${to}`
        : `${who}'s ${count(properties, "property", "properties")} go${properties === 1 ? "es" : ""} back to the bank${auctioned ? ` and ${properties === 1 ? "is" : "are"} auctioned next` : ""}`;
  return { head, why, where };
}

/** Why the creditor paid the bank after inheriting mortgaged properties. */
export function inheritFeeLine(who: string, amount: number): string {
  return `${who} paid the bank ${money(amount)}: 10% of the mortgage value of each mortgaged property received. They stay mortgaged and earn no rent until the mortgage is lifted.`;
}

/** Why a trader paid the bank after a trade. */
export function tradeFeeLine(who: string, amount: number): string {
  return `${who} paid the bank a ${money(amount)} fee: 10% of the mortgage value, because a property ${who} received is mortgaged.`;
}

/** The same fee as one short line on the board's trade moment. */
export function boardTradeFee(who: string, amount: number, mortgaged: number[]): string {
  const what = mortgaged.length ? mortgaged.map(squareName).join(" and ") : "a property they received";
  return `${who} pays the bank ${money(amount)}: a 10% fee, because ${what} ${mortgaged.length > 1 ? "are" : "is"} mortgaged.`;
}

/** The 10% fee for each mortgaged square in the list. */
export const mortgageFee = (squares: number[], mortgaged: (i: number) => boolean): number => squares.filter(mortgaged).reduce((t, i) => t + transferFee(i), 0);

/** "Release card" or "2 release cards". */
export const releaseCardText = (n: number): string => (n === 1 ? "Release card" : `${n} release cards`);

type Gave = { properties: number[]; releaseCards: number; cash: boolean };
export function gaveText(g: Gave): string {
  const parts = g.properties.map(squareName);
  if (g.releaseCards) parts.push(g.releaseCards === 1 ? "a release card" : `${g.releaseCards} release cards`);
  const things = parts.length ? parts.join(", ") : g.cash ? "" : "nothing";
  return g.cash ? (things ? `${things} + cash` : "cash") : things;
}

/** "Ana gave Pasay + cash · Mark gave MRT-3 Ayala". Says whether cash was included, never how much. */
export function tradeSummary(e: { a: SeatId; b: SeatId; aGave: Gave; bGave: Gave }, name: Name): string {
  return `${name(e.a)} gave ${gaveText(e.aGave)} · ${name(e.b)} gave ${gaveText(e.bGave)}`;
}

/**
 * An event for the board's history: every player it is about starts a line of their own, so nobody has to
 * read a whole sentence to find a name. Null for events the history leaves out.
 */
export function historyRows(e: GameEvent, name: (id: SeatId | "bank" | null) => string): string[] | null {
  const person = (id: SeatId | "bank" | null | undefined): id is SeatId => !!id && id !== "bank";
  switch (e.type) {
    case "started": {
      const rolls = e.rolls ?? [];
      return [
        "The game has started",
        ...e.order.map((id, i) => {
          const t = rolls.filter((r) => r.player === id).map((r) => r.dice[0] + r.dice[1]);
          if (!t.length) return i === 0 ? `${name(id)} goes first` : `${name(id)} is number ${i + 1}`;
          const tied = t.length > 1 ? ` (tied, re-rolled ${t.slice(1).join(", then ")})` : "";
          return i === 0 ? `${name(id)} goes first with ${t[0]}${tied}` : `${name(id)} rolled ${t[0]}${tied}`;
        }),
      ];
    }
    case "openingTied":
      return e.players.map((id) => `${name(id)} tied and rolls again`);
    case "rentPaid":
      return [`${name(e.from)} paid ${money(e.amount)} rent`, `${name(e.to)} got it for ${squareName(e.square)}`];
    case "inDebt":
      return person(e.creditor) ? [`${name(e.player)} owes ${money(e.amount)} and must raise the money`, `${name(e.creditor)} is waiting for it`] : [describeEvent(e, name)!];
    case "debtPaid":
      return person(e.creditor) ? [`${name(e.player)} paid the ${money(e.amount)} they owed`, `${name(e.creditor)} got it`] : [describeEvent(e, name)!];
    case "offerOpened":
      return [`${name(e.from)} made a trade offer`, `${name(e.to)} can answer it`];
    case "offerClosed":
      if (e.outcome === "agreed") return null;
      if (e.outcome === "declined") return [`${name(e.to)} said no to the trade`];
      if (e.outcome === "withdrawn") return [`${name(e.from)} took the trade offer back`];
      if (e.outcome === "countered") return [`${name(e.to)} made a counter-offer`];
      return [`${name(e.from)}'s trade offer was closed`];
    case "traded":
      return ["A trade is done", `${name(e.a)} gave ${gaveText(e.aGave)}`, `${name(e.b)} gave ${gaveText(e.bGave)}`];
    case "autoPlayed":
      return [e.by === "timer" ? `${name(e.player)} ran out of time, so the game finished the turn` : `${name(e.player)} was skipped by the host`];
    case "waiting":
      return [`${name(e.player)} is offline, so the game waits`];
    case "out":
      return e.reason === "bankrupt" && person(e.creditor) ? [`${name(e.player)} went bankrupt`, `${name(e.creditor)} was owed the money`] : [describeEvent(e, name)!];
    case "ended":
      return e.reason === "newGame" ? [describeEvent(e, name)!] : ["Game over", ...e.winners.map((w) => `${name(w)} wins!`)];
    default: {
      const line = describeEvent(e, name);
      return line === null ? null : [line];
    }
  }
}

/** What the current player has to do now, as words to finish "... on your phone". Null when nothing is due. */
export function pendingAction(pub: PublicView): string | null {
  const t = pub.turn;
  if (pub.phase !== "playing" || !t || pub.auction) return null;
  const me = pub.players.find((p) => p.id === t.player);
  if (t.debt) return `pay or raise the ${money(t.debt.amount)} owed to ${owedTo(t.debt, nameOf(pub))}`;
  if (me?.detained && !t.rolled) return `try for doubles or pay to leave ${PRESINTO}`;
  if (t.pendingBuy !== null) return `buy or skip ${squareName(t.pendingBuy)}`;
  if (t.rollOwed) return "roll the dice";
  return "end the turn";
}

/** The line on the current player's placard: what they are deciding. */
export function decidingLine(pub: PublicView): string | null {
  const t = pub.turn;
  if (pub.phase !== "playing" || !t || pub.auction) return null;
  const who = nameOf(pub)(t.player);
  const me = pub.players.find((p) => p.id === t.player);
  if (t.debt) return `${who} is raising ${money(t.debt.amount)} to pay ${owedTo(t.debt, nameOf(pub))}`;
  if (me?.detained && !t.rolled) return `${who} is deciding how to leave ${PRESINTO}`;
  if (t.pendingBuy !== null) {
    return `${who} is deciding whether to buy ${squareName(t.pendingBuy)}`;
  }
  if (t.rollOwed) return `${who} is about to roll`;
  return `${who} can build, trade or end the turn`;
}

/** The same for a small placard, which shows the name already: a few words, so they can be large. */
export function doingShort(pub: PublicView): string | null {
  const t = pub.turn;
  if (pub.phase !== "playing" || !t || pub.auction) return null;
  if (t.debt) return `Raising ${money(t.debt.amount)} for ${owedTo(t.debt, nameOf(pub))}`;
  if (pub.players.find((p) => p.id === t.player)?.detained && !t.rolled) return `Leaving ${PRESINTO}: how?`;
  if (t.pendingBuy !== null) return `Buy ${squareName(t.pendingBuy)}?`;
  return t.rollOwed ? "About to roll" : "Build, trade or end turn";
}

/** The nudge after 20 seconds without an action. */
export function nudgeText(pub: PublicView): string | null {
  const t = pub.turn;
  const action = pendingAction(pub);
  if (!t || !action) return null;
  const me = pub.players.find((p) => p.id === t.player);
  const who = nameOf(pub)(t.player);
  if (me && !me.connected) return `${who}'s phone is offline. The game waits for ${who} to reconnect and ${action}.`;
  return `${who}, it's still your turn: ${action} on your phone.`;
}

export interface Standing {
  id: SeatId;
  place: number;
  winner: boolean;
  /** Net worth when the game ended; null for players who were already out. */
  netWorth: number | null;
  /** Why they finished where they did, in the third person. */
  why: string;
}

/**
 * Final places. Winners share 1st; the others still in follow by net worth; players who went out
 * follow, the last to go out placing highest. Built only from the public view after the end.
 */
export function standings(pub: PublicView): Standing[] {
  const results = new Map((pub.results ?? []).map((r) => [r.id, r.netWorth]));
  const stillIn = pub.players.filter((p) => results.has(p.id)).sort((a, b) => results.get(b.id)! - results.get(a.id)!);
  const out = pub.players.filter((p) => !results.has(p.id) && p.outOrder !== null).sort((a, b) => b.outOrder! - a.outOrder!);
  const rows: Standing[] = [];
  const winners = new Set(pub.winners);
  const bankruptRank = (id: SeatId) => {
    const me = pub.players.find((p) => p.id === id)!;
    return pub.players.filter((p) => p.outReason === "bankrupt" && p.outOrder !== null && p.outOrder <= me.outOrder!).length;
  };
  let n = 0;
  for (const p of stillIn) {
    const win = winners.has(p.id);
    const nw = results.get(p.id)!;
    n++;
    const pl = win ? 1 : n;
    const why = win
      ? pub.endReason === "timeLimit"
        ? winners.size > 1
          ? "Shared the highest net worth when time ran out"
          : "Richest when time ran out"
        : "Last one standing"
      : `Net worth ${money(nw)} when time ran out`;
    rows.push({ id: p.id, place: pl, winner: win, netWorth: nw, why });
  }
  for (const p of out) {
    n++;
    const why =
      p.outReason === "bankrupt" ? `The ${ordinalWord(bankruptRank(p.id))} to go bankrupt` : p.outReason === "left" ? "Left the game" : "Removed from the game";
    rows.push({ id: p.id, place: n, winner: false, netWorth: null, why });
  }
  return rows;
}

/** The plate's reason pill. */
export function endReasonText(pub: PublicView): string {
  return pub.endReason === "timeLimit" ? (pub.winners.length > 1 ? "Tied when time ran out" : "Richest when time ran out") : "Last one standing";
}

/** "Mark wins!", or "Ana and Ben win!" for a tie. */
export function winnerLine(pub: PublicView): string {
  const names = pub.winners.map(nameOf(pub));
  return `${names.join(" and ")} win${names.length > 1 ? "" : "s"}!`;
}

/** What a phone says at the end: the plate's two lines, then its own place and why, in the second person. */
export function myResult(pub: PublicView, seat: SeatId): { title: string; sub: string; place: string; worth: number | null; why: string } | null {
  const rows = standings(pub);
  const me = rows.find((r) => r.id === seat);
  if (!me) return null;
  const name = nameOf(pub);
  const winners = pub.winners.map((w) => name(w));
  const others = pub.winners.filter((w) => w !== seat).map((w) => name(w));
  if (me.winner) {
    return {
      title: "PANALO KA!",
      sub: `Congrats, ${name(seat)}!`,
      place: others.length ? `You share 1st with ${others.join(" and ")}` : "You finished 1st",
      worth: me.netWorth,
      why: `Your net worth: cash plus everything you own. ${pub.endReason === "lastStanding" ? (pub.players.every((p) => p.id === seat || p.outReason === "bankrupt") ? "Everyone else went bankrupt." : "Everyone else is out of the game.") : others.length ? "You tied for the most when time ran out." : "Nobody had more when time ran out."}`,
    };
  }
  const why =
    me.netWorth !== null
      ? `That was your net worth when time ran out: cash plus everything you own. ${winners.join(" and ")} had more. Good game!`
      : me.why.startsWith("The ")
        ? `You were the ${me.why.slice(4)}. ${pub.endReason === "lastStanding" ? `${winners.join(" and ")} outlasted everyone. ` : ""}Good game!`
        : me.why.startsWith("Left")
          ? "You left the game."
          : "You were removed from the game.";
  return { title: "PANALO!", sub: winnerLine(pub), place: `You finished ${place(me.place)}`, worth: me.netWorth, why };
}

/** The going-out screen on the phone of a player who went out. Built from public data only. */
export function goingOutText(pub: PublicView, seat: SeatId): { title: string; line: string; why: string; where: string; next: string } | null {
  const me = pub.players.find((p) => p.id === seat);
  if (!me || me.inGame || !me.outReason) return null;
  const name = nameOf(pub);
  const d = me.outDetail;
  const to = d?.creditor && d.creditor !== "bank" ? name(d.creditor) : null;
  const n = d?.properties.length ?? 0;
  const why =
    me.outReason === "bankrupt"
      ? d?.owed
        ? `You owed ${to ?? owedTo({ creditor: "bank", shares: d.owed.shares }, () => "the bank")} ${debtWhat(d.owed)} and couldn't pay it${d.couldRaise === undefined ? "" : d.couldRaise ? ", so you chose to go bankrupt" : ", even after selling everything you could"}.`
        : `You couldn't pay what you owed ${to ?? "the bank"}.`
      : me.outReason === "left"
        ? "You left the game."
        : "The host removed you after your turns kept timing out.";
  const where = to
    ? n
      ? `${n === 1 ? "Your one property now belongs" : `All ${n} of your properties now belong`} to ${to}, with any cash you had left.`
      : `You had none. Any cash you had left went to ${to}.`
    : n
      ? `${n === 1 ? "Your one property" : `All ${n} of your properties`} went back to the bank${me.outReason === "bankrupt" && pub.settings.auctions ? " to be auctioned" : ", for anyone to buy"}.`
      : "You had no properties.";
  return {
    title: "You're out of the game",
    line: me.outReason === "bankrupt" ? `You went bankrupt, ${name(seat)}.` : `Good game, ${name(seat)}.`,
    why,
    where,
    next: "You can stay and watch the board until the game ends.",
  };
}

/** What the creditor received from a bankrupt player, for the creditor's phone. */
export function receivedText(from: string, properties: number[], fee: number): string {
  const what = properties.length ? `${properties.map(squareName).join(", ")} and ${from}'s cash` : `${from}'s cash`;
  const feePart = fee > 0 ? ` You paid the bank ${money(fee)}: 10% of the mortgage value of each mortgaged property you received. They stay mortgaged and earn no rent until you lift the mortgage.` : "";
  return `${from} went bankrupt owing you, so you received ${what}.${feePart}`;
}

export const REASON_TEXT: Record<string, string> = {
  not_your_turn: "It's not your turn.",
  paused: "The game is paused.",
  needs_confirmation: "Please confirm first.",
  room_full: "This game is full. Six players is the most.",
  nickname_invalid: "Use a name of 1 to 16 characters.",
  nickname_taken: "That name is already taken.",
  token_taken: "Someone just picked that ride. Choose another.",
  token_invalid: "Pick a token.",
  not_enough_players: "You need at least 2 players to start.",
  not_enough_cash: "You don't have enough cash.",
  in_debt: "Pay what you owe first.",
  not_in_debt: "You don't owe anything now.",
  not_enough_to_raise: "Selling everything would not cover this.",
  can_pay: "You have enough to pay the rent, so you can't declare bankruptcy.",
  not_property: "Only properties can be shown on the board.",
  too_fast: "Wait a moment before you ping again.",
  auction_running: "Wait for the auction to finish first.",
  auction_over: "The auction is over.",
  bid_invalid: "That bid isn't valid.",
  bid_too_low: "That bid is too low now. Bid more.",
  bid_taken: "Someone already bid that much.",
  highest_bidder: "You already have the highest bid.",
  already_passed: "You're out of this auction.",
  nothing_to_skip: "There are no more auctions to skip.",
  roll_owed: "You still have a roll to make.",
  pending_purchase: "Decide whether to buy first.",
  incomplete_set: "You need the whole colour set first.",
  uneven_building: "Build and sell evenly across the set.",
  set_has_buildings: "Sell the buildings in this set first.",
  offer_invalid: "That offer isn't valid.",
  offer_open: "You two already have an offer open. Answer it or withdraw it first.",
  no_offer: "That offer is already closed.",
  promised: "That is promised in an agreed trade.",
  your_turn: "It's your turn now, so you can do it right away.",
  already_planned: "Take back your plan for this place first.",
  no_plan: "That plan has already happened or was taken back.",
  kick_not_allowed: "You can only kick a player after 3 timed-out turns.",
  player_connected: "That player is still connected.",
  player_offline: "That player is offline right now, so they can't be the host.",
  not_host: "Only the host can do that.",
  game_over: "This game is over. Scan the QR code on the board to join the new one.",
  game_cancelled: "This game was cancelled on the TV. Scan the new QR code when the next game is ready.",
  room_not_found: "This room doesn't exist any more.",
  game_in_progress: "This game has already started.",
  too_many_attempts: "Too many attempts. Wait a few minutes and try again.",
  seat_invalid: "This phone is no longer linked to a seat.",
  transfer_invalid: "That code has expired or was already used.",
  try_again: "Something went wrong. Try again.",
  old_version: "This page was updated. Refresh the page to continue.",
  not_authenticated: "Still connecting. Try again in a moment.",
  bad_message: "Something went wrong. Refresh the page and try again.",
};

export const reasonText = (r: string | undefined): string => (r && REASON_TEXT[r]) || "That didn't work.";

/** How wide a name is in capitals, so a long one can be written smaller and stay on one line. */
export const nameLength = (name: string) => [...name.toUpperCase()].reduce((t, c) => t + (/[IJ1.,' ]/.test(c) ? 0.5 : /[A-Z0-9]/.test(c) && !/[MW]/.test(c) ? 0.8 : 1), 0);

/** The game's plan to raise cash, as lines for the preview: one line per place, with what it brings in. */
export function raiseLines(steps: readonly RaiseStep[]): { text: string; gain: number }[] {
  const lines: { key: string; text: string; gain: number; n: number; kind: RaiseStep["kind"]; square: number }[] = [];
  for (const s of steps) {
    const key = `${s.kind}${s.square}`;
    const had = lines.find((l) => l.key === key);
    if (had) {
      had.n += 1;
      had.gain += s.gain;
    } else lines.push({ key, text: "", gain: s.gain, n: 1, kind: s.kind, square: s.square });
  }
  return lines.map((l) => ({ text: l.kind === "mortgage" ? `Mortgage ${squareName(l.square)}` : `Sell ${l.n === 1 ? "a building" : `${l.n} buildings`} on ${squareName(l.square)}`, gain: l.gain }));
}

/** What the game will do for a player who runs out of time while short, in a few words. */
export function raiseSentence(steps: readonly RaiseStep[], to: string): string {
  const sells = steps.filter((s) => s.kind === "sell").length;
  const places = [...new Set(steps.filter((s) => s.kind === "mortgage").map((s) => s.square))];
  const parts = [
    ...(sells ? [`sells ${sells === 1 ? "a building" : `${sells} buildings`}`] : []),
    ...(places.length === 1 ? [`mortgages ${squareName(places[0]!)}`] : places.length ? [`mortgages ${places.length} places`] : []),
  ];
  return `Then the game ${parts.join(" and ")} for you and pays ${to}.`;
}
