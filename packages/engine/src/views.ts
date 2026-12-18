import { clone } from "./clone";
import { manilaContent as C } from "./content/manila";
import { netWorth, openingWaiting } from "./engine";
import type { AuctionState, Creditor, Debt, DebtFor, OutDetail, GameState, ClosedOffer, MissedPlan, OpeningRoll, Plan, SeatId, Settings, TradeOffer } from "./types";

/** What the board and every phone may see. Never contains cash, offer contents or deck order. */
export interface PublicView {
  phase: GameState["phase"];
  settings: Settings;
  host: SeatId | null;
  order: SeatId[];
  /** Each player's roll at the start to decide who goes first; empty before the start. */
  openingRolls: OpeningRoll[];
  /** While players roll for the first turn: places so far (ties share a group), the round, who still has to roll, and time left. */
  opening: { groups: SeatId[][]; round: number; waiting: SeatId[] } | null;
  paused: boolean;
  finalTurn: boolean;
  players: {
    id: SeatId;
    nickname: string;
    token: string;
    position: number;
    inGame: boolean;
    outReason: GameState["players"][number]["outReason"];
    detained: boolean;
    /** Failed tries for doubles in detention so far, or null when not detained. */
    detentionTries: number | null;
    /** The release cards this player holds. Public, like the draw itself, so others know who to trade with. */
    releaseCards: string[];
    connected: boolean;
    autoPlayedTurns: number;
    /** What the player owes, already public through the inDebt event; can be off-turn for inherited-mortgage fees. */
    debt: { creditor: Creditor; amount: number; for: DebtFor; square?: number } | null;
    /** 1 for the first player out of this game, and so on; null while still in. */
    outOrder: number | null;
    /** Who received their things, what they owned and what they could not pay; null while still in. */
    outDetail: OutDetail | null;
  }[];
  properties: GameState["properties"];
  turn: {
    player: SeatId;
    rolled: boolean;
    rollOwed: boolean;
    /** Doubles rolled so far this turn. */
    doubles: number;
    lastDice: [number, number] | null;
    pendingBuy: number | null;
    /** The extra time for being short of cash was given this turn. */
    extraGiven?: boolean;
    debt: { creditor: Creditor; amount: number; for: DebtFor; square?: number } | null;
  } | null;
  /** The auction that is on, with what is left of its time. */
  auction: Omit<AuctionState, "then" | "totalLeftMs"> | null;
  clocks: { turnRemainingMs: number | null; gameRemainingMs: number | null; /** The turn timer starts after this much time. */ holdMs: number };
  /** Who has an open offer with whom, oldest first; never what is in it. */
  openOffers: { from: SeatId; to: SeatId }[];
  /** Who agreed on a trade that happens when the turn ends; never what is in it. */
  agreed: { from: SeatId; to: SeatId }[];
  winners: SeatId[];
  endReason: GameState["endReason"];
  /** Who closed the game for a new one, if anyone. */
  closedBy: SeatId | "board" | null;
  /** Only filled once the game has ended. */
  results: { id: SeatId; cash: number; netWorth: number }[] | null;
}

/** What only one seat's own phone may see. */
export interface PrivateView {
  seat: SeatId;
  cash: number;
  releaseCards: { id: string; text: string }[];
  /** Open offers this seat sent or received, oldest first. */
  offers: TradeOffer[];
  /** Trades this seat agreed on that happen when the turn ends. */
  agreed: TradeOffer[];
  /** This seat's offers that closed without a trade, in this turn or the one before, and why. */
  closedOffers: ClosedOffer[];
  /** What this seat does when the turn ends, in order. */
  plans: Plan[];
  /** This seat's plans that could not happen as the last turn ended, and why. */
  missedPlans: MissedPlan[];
}

const CARD_TEXT: Record<string, string> = Object.fromEntries(
  Object.values(C.decks).flatMap((d) => d.cards.map((c) => [c.id, c.text])),
);

export function publicView(s: GameState): PublicView {
  return {
    phase: s.phase,
    settings: { ...s.settings },
    host: s.host,
    order: [...s.order],
    openingRolls: (s.openingRolls ?? []).map((r) => ({ ...r, dice: [...r.dice] as [number, number] })),
    opening: s.opening
      ? {
          groups: s.opening.groups.map((g) => [...g]),
          round: s.opening.round,
          waiting: openingWaiting(s),
        }
      : null,
    paused: s.paused,
    finalTurn: s.finalTurn,
    players: s.players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      token: p.token,
      position: p.position,
      inGame: p.inGame,
      outReason: p.outReason,
      detained: p.detention !== null,
      detentionTries: p.detention,
      releaseCards: [...p.releaseCards],
      connected: p.connected,
      autoPlayedTurns: p.autoPlayedTurns,
      debt: p.debt ? publicDebt(p.debt) : null,
      outOrder: p.outOrder ?? null,
      outDetail: p.outDetail ? clone(p.outDetail) : null,
    })),
    properties: clone(s.properties),
    turn: s.turn
      ? {
          player: s.turn.player,
          rolled: s.turn.rolled,
          rollOwed: s.turn.rollOwed,
          doubles: s.turn.doubles,
          lastDice: s.turn.lastDice ? [...s.turn.lastDice] : null,
          pendingBuy: s.turn.pendingBuy,
          ...(s.turn.extraGiven ? { extraGiven: true } : {}),
          debt: debtOfCurrent(s),
        }
      : null,
    auction: publicAuction(s.auction),
    clocks: { turnRemainingMs: s.clocks.turnRemainingMs, gameRemainingMs: s.clocks.gameRemainingMs, holdMs: s.clocks.holdMs ?? 0 },
    openOffers: s.offers.map((o) => ({ from: o.from, to: o.to })),
    agreed: (s.agreed ?? []).map((o) => ({ from: o.from, to: o.to })),
    winners: [...s.winners],
    endReason: s.endReason,
    closedBy: s.closedBy ?? null,
    results:
      s.phase === "ended"
        ? s.players.filter((p) => p.inGame).map((p) => ({ id: p.id, cash: p.cash, netWorth: netWorth(s, p.id) }))
        : null,
  };
}

export function privateView(s: GameState, seat: SeatId): PrivateView | null {
  const p = s.players.find((x) => x.id === seat);
  if (!p) return null;
  const mine = (o: { from: SeatId; to: SeatId }) => o.from === seat || o.to === seat;
  return {
    seat,
    cash: p.cash,
    releaseCards: p.releaseCards.map((id) => ({ id, text: CARD_TEXT[id] ?? "" })),
    offers: clone(s.offers.filter(mine)),
    agreed: clone((s.agreed ?? []).filter(mine)),
    closedOffers: clone(s.closedOffers.filter(mine)),
    plans: clone((s.plans ?? []).filter((x) => x.player === seat)),
    missedPlans: clone((s.missedPlans ?? []).filter((x) => x.player === seat)),
  };
}

function publicAuction(a: GameState["auction"]): PublicView["auction"] {
  if (!a) return null;
  const { then: _then, totalLeftMs: _total, ...shown } = clone(a);
  return shown;
}

function debtOfCurrent(s: GameState): ReturnType<typeof publicDebt> | null {
  const d = s.players.find((p) => p.id === s.turn?.player)?.debt;
  return d ? publicDebt(d) : null;
}

function publicDebt(d: Debt): { creditor: Creditor; amount: number; for: DebtFor; square?: number; shares?: SeatId[] } {
  return { creditor: d.creditor, amount: d.amount, for: d.for, ...(d.square !== undefined ? { square: d.square } : {}), ...(d.shares ? { shares: [...d.shares] } : {}) };
}
