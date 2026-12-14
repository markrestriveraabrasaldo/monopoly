import { manilaContent as C, MAX_DETENTION_ATTEMPTS, type GameEvent, type PublicView, type SeatId } from "@mte/engine";

export const money = (n: number): string => `${C.currency}${n.toLocaleString("en-PH")}`;

export const squareName = (i: number): string => C.squares[i]?.name ?? `Square ${i}`;

export function setColor(i: number): string | null {
  const sq = C.squares[i];
  if (sq?.kind !== "district") return null;
  return C.sets.find((s) => s.id === sq.set)?.color ?? null;
}

export const tokenOf = (id: string) => C.tokens.find((t) => t.id === id);

export function nameOf(pub: PublicView): (id: SeatId | "bank" | null) => string {
  return (id) => {
    if (id === "bank") return "the bank";
    if (!id) return "nobody";
    return pub.players.find((p) => p.id === id)?.nickname ?? "a former player";
  };
}

const list = (squares: number[]) => (squares.length ? squares.map(squareName).join(", ") : "nothing");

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
      return `${name(e.player)} passed on ${squareName(e.square)}`;
    case "rentPaid":
      return `${name(e.from)} paid ${money(e.amount)} rent to ${name(e.to)} for ${squareName(e.square)}`;
    case "taxPaid":
      return `${name(e.player)} paid ${money(e.amount)} for ${squareName(e.square)}`;
    case "paidBank":
      // The release line that follows says why, with the amount.
      if (e.reason === "releaseFee") return null;
      return `${name(e.player)} paid ${money(e.amount)} to the bank`;
    case "gotFromBank":
      return `${name(e.player)} collected ${money(e.amount)}`;
    case "cardDrawn":
      return `${name(e.player)} drew ${C.decks[e.deck].name}: "${e.text}"`;
    case "detained":
      return e.reason === "threeDoubles"
        ? `${name(e.player)} rolled doubles three times in a row and went to ${squareName(9)}`
        : `${name(e.player)} went to ${squareName(9)}`;
    case "released":
      return e.how === "doubles"
        ? `${name(e.player)} rolled doubles and got out of ${squareName(9)}`
        : e.how === "fee"
          ? `${name(e.player)} paid ${money(C.releaseFee)} to get out of ${squareName(9)}`
          : e.how === "card"
            ? `${name(e.player)} used a release card to get out of ${squareName(9)}`
            : `${name(e.player)} missed a third time, paid ${money(C.releaseFee)} and got out of ${squareName(9)}`;
    case "stayedDetained":
      return e.tries
        ? `${name(e.player)} missed doubles (try ${e.tries} of ${MAX_DETENTION_ATTEMPTS}) and stays in ${squareName(9)}`
        : `${name(e.player)} stays in ${squareName(9)}`;
    case "inDebt":
      return `${name(e.player)} owes ${money(e.amount)} to ${name(e.creditor)} and must raise the money`;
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
      return e.outcome === "countered" ? `${name(e.to)} made a counter-offer` : `The offer between ${name(e.from)} and ${name(e.to)} was ${e.outcome}`;
    case "traded":
      return `${name(e.a)} and ${name(e.b)} traded: ${name(e.a)} gave ${list(e.aGave.properties)}${e.aGave.releaseCards ? " and a release card" : ""}, ${name(e.b)} gave ${list(e.bGave.properties)}${e.bGave.releaseCards ? " and a release card" : ""}`;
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
      return e.reason === "bankrupt" ? `${name(e.player)} went bankrupt` : e.reason === "left" ? `${name(e.player)} left the game` : `${name(e.player)} was removed from the game`;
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

export const REASON_TEXT: Record<string, string> = {
  not_your_turn: "It's not your turn.",
  paused: "The game is paused.",
  needs_confirmation: "Please confirm first.",
  room_full: "This room is full.",
  nickname_invalid: "Use a name of 1 to 16 characters.",
  nickname_taken: "That name is already taken.",
  token_taken: "Someone just picked that token. Choose another.",
  token_invalid: "Pick a token.",
  not_enough_players: "You need at least 2 players to start.",
  not_enough_cash: "You don't have enough cash.",
  in_debt: "Pay what you owe first.",
  roll_owed: "You still have a roll to make.",
  pending_purchase: "Decide whether to buy first.",
  incomplete_set: "You need the whole colour set first.",
  uneven_building: "Build and sell evenly across the set.",
  set_has_buildings: "Sell the buildings in this set first.",
  offer_invalid: "That offer isn't valid.",
  offer_open: "Another offer is already open.",
  kick_not_allowed: "You can only kick a player after 3 timed-out turns.",
  player_connected: "That player is still connected.",
  game_over: "This game is over. Scan the QR code on the board to join the new one.",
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
