import type { DeckId } from "./content/types";

export type SeatId = string;
export type Creditor = SeatId | "bank";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const NICKNAME_MAX = 16;
export const TURN_SECONDS_DEFAULT = 90;
export const TIME_LIMIT_OPTIONS = [0, 30, 60, 90, 120] as const;
export const TIME_LIMIT_DEFAULT = 90;
export const HOST_HANDOVER_MS = 2 * 60 * 1000;
/** While clocks run the server ticks every 10 s; a longer silence means it was not running. */
export const OUTAGE_GAP_MS = 30 * 1000;
export const KICK_AFTER_AUTO_TURNS = 3;
export const MAX_BUILDING_LEVEL = 5; // 4 houses, then the top-tier tower

export interface Settings {
  /** 0 turns the timer off. */
  turnSeconds: number;
  /** 0 means no limit. */
  timeLimitMinutes: number;
}

export interface Player {
  id: SeatId;
  nickname: string;
  token: string;
  joinOrder: number;
  cash: number;
  position: number;
  inGame: boolean;
  outReason: "bankrupt" | "removed" | "left" | null;
  /** 1 for the first player to go out of this game, 2 for the second, and so on. Public, like the out event. */
  outOrder: number | null;
  outDetail: OutDetail | null;
  /** What this player owes and must raise before rolling or ending a turn. Can be set off-turn (inherited-mortgage fees). */
  debt: Debt | null;
  /** Number of failed release attempts so far, or null when not detained. */
  detention: number | null;
  releaseCards: string[];
  connected: boolean;
  disconnectedAt: number | null;
  /** Turns finished by the turn timer over the whole game. Never reset. */
  autoPlayedTurns: number;
}

export interface PropertyState {
  owner: SeatId | null;
  /** 0-4 houses, 5 = tower. */
  level: number;
  mortgaged: boolean;
}

/** What a bankrupt player could not pay, for the screens. */
export interface OwedNote {
  amount: number;
  for: DebtFor;
  square?: number;
}

/** How a player went out: public, so a phone that reconnects can still explain it. */
export interface OutDetail {
  creditor: Creditor | null;
  /** The squares they owned when they went out. */
  properties: number[];
  owed: OwedNote | null;
  /** Bankrupt with something still to sell or mortgage: they chose to stop. Missing in games saved before this was kept. */
  couldRaise?: boolean;
}

/** What a debt is for, so the screens can explain it. */
export type DebtFor = "rent" | "tax" | "card" | "releaseFee" | "tradeFee" | "liftMortgage" | "inheritFee";

export interface Debt {
  creditor: Creditor;
  amount: number;
  for: DebtFor;
  /** The square the rent or tax was for, when there is one. */
  square?: number;
  /** Movement still owed after paying, e.g. the forced release fee. */
  thenMoveBy?: number;
}

export interface TurnState {
  player: SeatId;
  /** True once the player has made a roll this turn. */
  rolled: boolean;
  /** True when the player may (and must) roll again. */
  rollOwed: boolean;
  doubles: number;
  lastDice: [number, number] | null;
  pendingBuy: number | null;
}

export interface Bundle {
  properties: number[];
  cash: number;
  releaseCards: string[];
}

export interface TradeOffer {
  id: number;
  from: SeatId;
  to: SeatId;
  give: Bundle;
  get: Bundle;
  /** Which of its properties were mortgaged when it was sent: a change to one closes the offer. */
  mortgaged: number[];
}

/** Why an offer closed without a trade. Only its two players ever get this. */
export type OfferEnd = "declined" | "withdrawn" | "turnEnded" | "left" | "failed" | "gone" | "mortgaged" | "lifted" | "built";

export interface ClosedOffer {
  id: number;
  from: SeatId;
  to: SeatId;
  give: Bundle;
  get: Bundle;
  why: OfferEnd;
  /** The property behind "gone", "mortgaged", "lifted" or "built"; null when a release card is gone. */
  square: number | null;
  /** Who had that property or card in the offer. */
  holder: SeatId | null;
  /** True once the turn it closed in is over; it is dropped when the next turn ends. */
  old: boolean;
}

export interface Clocks {
  /** Remaining turn time in ms; null when the timer is off. */
  turnRemainingMs: number | null;
  /** Remaining game time in ms; null when there is no limit. */
  gameRemainingMs: number | null;
  lastSeenAt: number;
}

export interface GameState {
  version: 1;
  /** Which board the square numbers in this game belong to. Missing: the first board, with 36 squares. */
  board?: number;
  phase: "lobby" | "playing" | "ended";
  settings: Settings;
  players: Player[];
  host: SeatId | null;
  order: SeatId[];
  /** The roll each player made at the start to decide who goes first (ties rolled again), or null before the start. */
  openingRolls?: OpeningRoll[] | null;
  /** While players roll for the first turn: places so far (tied players share a group) and who still has to roll. */
  opening?: OpeningState | null;
  properties: Record<number, PropertyState>;
  decks: Record<DeckId, string[]>;
  turn: TurnState | null;
  paused: boolean;
  finalTurn: boolean;
  /** Open offers, oldest first. One of the two players is always on turn, and each pair has at most one. */
  offers: TradeOffer[];
  /** Offers that closed in this turn or the one before. */
  closedOffers: ClosedOffer[];
  nextOfferId: number;
  clocks: Clocks;
  winners: SeatId[];
  endReason: "lastStanding" | "timeLimit" | "newGame" | null;
  /** Who closed this game to start a new one: a seat for the host, "board" for the shared screen. */
  closedBy?: SeatId | "board" | null;
}

export type Action =
  // lobby
  | { type: "join"; seat: SeatId; nickname: string; token: string }
  | { type: "setSettings"; turnSeconds?: number; timeLimitMinutes?: number }
  | { type: "rename"; seat: SeatId; nickname: string }
  /** A player gives themself another name or vehicle before the start. */
  | { type: "changeMe"; nickname: string; token: string }
  | { type: "kick"; seat: SeatId; confirmed?: boolean }
  | { type: "start" }
  | { type: "rollForRest"; confirmed?: boolean }
  /** Host (or the board, as a system action) closes this game so everyone can start a new one. */
  | { type: "newGame"; confirmed?: boolean }
  // turn
  | { type: "roll" }
  | { type: "buy"; confirmed?: boolean }
  | { type: "decline" }
  | { type: "endTurn" }
  | { type: "payRelease" }
  | { type: "useReleaseCard" }
  // property
  | { type: "build"; square: number; confirmed?: boolean }
  | { type: "sellBuilding"; square: number }
  | { type: "mortgage"; square: number; confirmed?: boolean }
  | { type: "liftMortgage"; square: number }
  // trade
  | { type: "offer"; to: SeatId; give: Bundle; get: Bundle }
  | { type: "acceptOffer"; offer: number; confirmed?: boolean }
  | { type: "declineOffer"; offer: number }
  | { type: "counterOffer"; offer: number; give: Bundle; get: Bundle }
  | { type: "withdrawOffer"; offer: number }
  // end
  /** Pays rent the player could not afford on landing, once they have raised enough. */
  | { type: "payDebt" }
  | { type: "declareBankruptcy"; confirmed?: boolean }
  // session / host
  | { type: "leave"; confirmed?: boolean }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "skipTurn" }
  | { type: "remove"; seat: SeatId; confirmed?: boolean }
  | { type: "handHost"; seat: SeatId }
  // system (server only)
  | { type: "connect"; seat: SeatId }
  | { type: "disconnect"; seat: SeatId }
  | { type: "tick" };

export type ActionType = Action["type"];

export const SYSTEM_ACTIONS: ReadonlySet<ActionType> = new Set(["join", "connect", "disconnect", "tick"]);

export interface Context {
  /** The seat the action comes from; null for system actions. */
  actor: SeatId | null;
  now: number;
  /** Returns a float in [0, 1). Injected so rules are deterministic in tests. */
  random: () => number;
}

export type GameEvent =
  | { type: "joined"; player: SeatId }
  | { type: "renamed"; player: SeatId; nickname: string }
  | { type: "kicked"; player: SeatId }
  | { type: "settingsChanged"; settings: Settings }
  | { type: "started"; order: SeatId[]; rolls?: OpeningRoll[] }
  | { type: "openingBegan" }
  | { type: "openingRolled"; player: SeatId; dice: [number, number]; round: number; auto: boolean }
  | { type: "openingTied"; players: SeatId[]; round: number }
  | { type: "turnStarted"; player: SeatId }
  | { type: "rolled"; player: SeatId; dice: [number, number] }
  /** `steps` is how many squares the token travelled; negative when it went backwards. */
  | { type: "moved"; player: SeatId; to: number; steps: number }
  | { type: "passedStart"; player: SeatId; amount: number }
  | { type: "bought"; player: SeatId; square: number; price: number }
  | { type: "declined"; player: SeatId; square: number }
  | { type: "rentPaid"; from: SeatId; to: SeatId; square: number; amount: number }
  | { type: "taxPaid"; player: SeatId; square: number; amount: number }
  | { type: "paidBank"; player: SeatId; amount: number; reason: "card" | "releaseFee" | "tradeFee" | "liftMortgage" | "inheritFee" }
  | { type: "gotFromBank"; player: SeatId; amount: number }
  | { type: "cardDrawn"; player: SeatId; deck: DeckId; card: string; text: string }
  | { type: "detained"; player: SeatId; reason?: "threeDoubles" | "square" | "card" }
  | { type: "released"; player: SeatId; how: "doubles" | "fee" | "card" | "forced" }
  | { type: "stayedDetained"; player: SeatId; tries?: number }
  | { type: "inDebt"; player: SeatId; creditor: Creditor; amount: number; for: DebtFor; square?: number }
  | { type: "debtPaid"; player: SeatId; creditor: Creditor; amount: number }
  | { type: "built"; player: SeatId; square: number; level: number }
  | { type: "soldBuilding"; player: SeatId; square: number; level: number }
  | { type: "mortgaged"; player: SeatId; square: number }
  | { type: "unmortgaged"; player: SeatId; square: number }
  | { type: "offerOpened"; from: SeatId; to: SeatId }
  | { type: "offerClosed"; from: SeatId; to: SeatId; outcome: "declined" | "withdrawn" | "cancelled" | "countered" | "failed" | "closed" }
  | { type: "traded"; a: SeatId; b: SeatId; aGave: { properties: number[]; releaseCards: number; cash: boolean }; bGave: { properties: number[]; releaseCards: number; cash: boolean } }
  | { type: "autoPlayed"; player: SeatId; by: "timer" | "host" }
  | { type: "waiting"; player: SeatId }
  | { type: "paused" }
  | { type: "resumed" }
  | { type: "hostChanged"; host: SeatId }
  | { type: "connected"; player: SeatId }
  | { type: "disconnected"; player: SeatId }
  | { type: "out"; player: SeatId; reason: "bankrupt" | "removed" | "left"; creditor: Creditor | null; properties: number[]; owed: OwedNote | null; couldRaise?: boolean }
  | { type: "finalTurn" }
  | { type: "ended"; winners: SeatId[]; reason: "lastStanding" | "timeLimit" | "newGame"; by?: SeatId | "board" };

export type Reason =
  | "unknown_action"
  | "not_allowed"
  | "not_host"
  | "not_your_turn"
  | "wrong_phase"
  | "game_over"
  | "paused"
  | "needs_confirmation"
  | "room_full"
  | "nickname_invalid"
  | "nickname_taken"
  | "token_invalid"
  | "token_taken"
  | "already_seated"
  | "not_enough_players"
  | "invalid_setting"
  | "unknown_player"
  | "already_rolled"
  | "roll_owed"
  | "nothing_to_buy"
  | "not_enough_cash"
  | "in_debt"
  | "not_in_debt"
  | "can_pay"
  | "not_detained"
  | "no_release_card"
  | "pending_purchase"
  | "not_owner"
  | "incomplete_set"
  | "uneven_building"
  | "max_level"
  | "no_building"
  | "set_has_buildings"
  | "mortgaged"
  | "not_mortgaged"
  | "not_a_district"
  | "offer_invalid"
  | "offer_open"
  | "no_offer"
  | "not_party"
  | "player_connected"
  | "player_offline"
  | "player_not_connected"
  | "kick_not_allowed"
  | "not_waiting";

export type Result =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; reason: Reason };

/** One player's roll for the first turn; `round` counts re-rolls after a tie, from 1. */
export interface OpeningRoll {
  player: SeatId;
  dice: [number, number];
  round: number;
}

export interface OpeningState {
  /** Groups in place order; a group of two or more is a tie still to settle. */
  groups: SeatId[][];
  /** Tie-break round, from 1. */
  round: number;
  /** This round's rolls so far. */
  rolled: Record<SeatId, [number, number]>;
}
