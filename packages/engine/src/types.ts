import type { DeckId } from "./content/types";

export type SeatId = string;
export type Creditor = SeatId | "bank";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
/** Added once per turn when the player on turn first falls short of cash, if the turn timer is on. */
export const DEBT_EXTRA_MS = 60 * 1000;
/**
 * While a player who is still here is short of cash and raising it, the turn timer stops, so nobody is rushed into
 * selling. Set RULE_SWITCHES.debtStopsTurnTimer to false to bring back the timer while raising money (with DEBT_EXTRA_MS as the extra time).
 * If the player who owes leaves, the timer goes on as it does for anyone who leaves, so the game cannot get stuck.
 */
export const RULE_SWITCHES = {
  /** See above. Tests of the timer while raising money turn this off to keep that code checked. */
  debtStopsTurnTimer: true,
};
export const NICKNAME_MAX = 16;
export const TURN_SECONDS_DEFAULT = 90;
export const TIME_LIMIT_OPTIONS = [0, 30, 60, 90, 120] as const;
export const TIME_LIMIT_DEFAULT = 90;
export const HOST_HANDOVER_MS = 2 * 60 * 1000;
/** While clocks run the server ticks every 10 s; a longer silence means it was not running. */
export const OUTAGE_GAP_MS = 30 * 1000;
export const KICK_AFTER_AUTO_TURNS = 3;
export const MAX_BUILDING_LEVEL = 5; // 4 houses, then the top-tier tower

/** The lowest first bid, and how much more than the highest bid the next one must be. */
export const AUCTION_STEP = 100;
export const AUCTION_START_MS = 15 * 1000;
/** Every bid leaves at least this long to answer it. */
export const AUCTION_BID_MS = 8 * 1000;
export const AUCTION_MAX_MS = 90 * 1000;
/** How long the board shows one trade between turns; the next turn's clock starts after it. */
export const TRADE_SCENE_MS = 5 * 1000;
/** More trades than this after one turn: the first ones get their own scene and the rest share the last. */
export const TRADE_SCENES_MAX = 3;
/** A trade that makes a colour whole shows its sign after the scene. */
export const COLOUR_SIGN_MS = 2000;
/** The sign with what waiting players built, sold or mortgaged, for up to four of them, and what each one more adds. */
export const MOVES_SCENE_MS = 5 * 1000;
export const MOVES_EXTRA_MS = 800;
/** What the sign takes longer for this many players. */
export const movesExtraMs = (players: number): number => Math.max(0, players - 4) * MOVES_EXTRA_MS;

/** During an auction the server ticks every 10 s or sooner; a longer silence means it was not running. */
export const AUCTION_GAP_MS = 15 * 1000;

export interface Settings {
  /** 0 turns the timer off. */
  turnSeconds: number;
  /** 0 means no limit. */
  timeLimitMinutes: number;
  /** Places nobody buys are auctioned. */
  auctions: boolean;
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
  /** Debts waiting behind that one, in the order they came. */
  alsoOwes?: Debt[];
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
  /** Owed to these players together. */
  shares?: SeatId[];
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
  /** Players who each get an equal part of it. The creditor is then the bank, which takes over if they go bankrupt. */
  shares?: SeatId[];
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
  /** The extra time for being short of cash was given this turn. */
  extraGiven?: boolean;
}

/** A place going to the highest bidder. All of it is public, and it never holds anyone's cash. */
export interface AuctionState {
  square: number;
  /** Places still to come after this one, when a bankrupt player's places are auctioned. */
  queue: number[];
  /** Which one of how many this is. */
  number: number;
  of: number;
  /** Why it started, and whose place it was or who didn't buy it. */
  why: "declined" | "bankrupt";
  from: SeatId;
  high: { seat: SeatId; amount: number } | null;
  passed: SeatId[];
  /** The highest bidder who went out of the game, so bidding started again. */
  lost: SeatId | null;
  endsInMs: number;
  /** What is left of the longest time one auction may take. */
  totalLeftMs: number;
  /** What happens to the turn when the last auction is over. */
  then: "carryOn" | "autoPlay" | "endTurn";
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
  /** How many more turns may end before it closes by itself. */
  turnsLeft: number;
}

export type PlanKind = "build" | "sellBuilding" | "mortgage" | "liftMortgage";

/** Something a waiting player does with their own place when the turn ends. Only that player ever sees it. */
export interface Plan {
  id: number;
  player: SeatId;
  kind: PlanKind;
  square: number;
}

/** A plan that could not happen when the turn ended, and why. */
export interface MissedPlan extends Plan {
  why: Reason;
  /** How much cash was missing, when that was the reason. */
  short?: number;
}

/** Why an offer closed without a trade. Only its two players ever get this. */
export type OfferEnd = "declined" | "withdrawn" | "turnEnded" | "roundOver" | "left" | "failed" | "gone" | "mortgaged" | "lifted" | "built" | "promised";

export interface ClosedOffer {
  id: number;
  from: SeatId;
  to: SeatId;
  give: Bundle;
  get: Bundle;
  why: OfferEnd;
  /** The property behind "gone", "mortgaged", "lifted", "built" or "promised"; null when a release card is gone. */
  square: number | null;
  /** Who had that property or card in the offer. */
  holder: SeatId | null;
  /** True once the turn it closed in is over; it is dropped when the next turn ends. */
  old: boolean;
}

export interface Clocks {
  /** Remaining turn time in ms; null when the timer is off. */
  turnRemainingMs: number | null;
  /** Time the board still needs to show the trades between two turns; the turn timer waits for it. Missing: none. */
  holdMs?: number;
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
  /** The auction that is on. Missing in games saved before there were auctions. */
  auction?: AuctionState | null;
  paused: boolean;
  finalTurn: boolean;
  /** Open offers, oldest first. Each pair has at most one. */
  offers: TradeOffer[];
  /** Trades two waiting players agreed on, in that order. They happen when the turn ends. Missing in older saved games. */
  agreed?: TradeOffer[];
  /** Offers that closed in this turn or the one before. */
  closedOffers: ClosedOffer[];
  nextOfferId: number;
  /** What waiting players do when the turn ends, in the order they planned it. Missing in older saved games. */
  plans?: Plan[];
  /** Plans that could not happen as the last turn ended. */
  missedPlans?: MissedPlan[];
  nextPlanId?: number;
  clocks: Clocks;
  winners: SeatId[];
  endReason: "lastStanding" | "timeLimit" | "newGame" | null;
  /** Who closed this game to start a new one: a seat for the host, "board" for the shared screen. */
  closedBy?: SeatId | "board" | null;
}

export type Action =
  // lobby
  | { type: "join"; seat: SeatId; nickname: string; token: string }
  | { type: "setSettings"; turnSeconds?: number; timeLimitMinutes?: number; auctions?: boolean }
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
  // auction
  /** Names the place and the whole bid, so a late tap can't bid on another place or more than the player saw. */
  | { type: "bid"; square: number; amount: number }
  | { type: "passAuction"; square: number }
  /** Host: the auction that is on finishes, and the ones after it don't happen. */
  | { type: "skipAuctions"; confirmed?: boolean }
  // property
  | { type: "build"; square: number; confirmed?: boolean }
  | { type: "sellBuilding"; square: number }
  | { type: "mortgage"; square: number; confirmed?: boolean }
  | { type: "liftMortgage"; square: number }
  /** While another player is on turn: do this when their turn ends. */
  | { type: "plan"; kind: PlanKind; square: number; confirmed?: boolean }
  | { type: "takeBackPlan"; plan: number }
  // trade
  | { type: "offer"; to: SeatId; give: Bundle; get: Bundle }
  | { type: "acceptOffer"; offer: number; confirmed?: boolean }
  | { type: "declineOffer"; offer: number }
  | { type: "counterOffer"; offer: number; give: Bundle; get: Bundle }
  | { type: "withdrawOffer"; offer: number }
  // end
  /** Pays rent the player could not afford on landing, once they have raised enough. */
  | { type: "payDebt" }
  | { type: "raiseForMe" }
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
  | { type: "auctionStarted"; square: number; why: AuctionState["why"]; from: SeatId; number: number; of: number }
  | { type: "bid"; player: SeatId; square: number; amount: number }
  | { type: "auctionPassed"; player: SeatId; square: number }
  /** The highest bidder left the game, so bidding starts again. */
  | { type: "auctionRestarted"; player: SeatId; square: number }
  | { type: "auctionWon"; player: SeatId; square: number; amount: number }
  | { type: "auctionUnsold"; square: number }
  | { type: "auctionsSkipped"; left: number }
  | { type: "rentPaid"; from: SeatId; to: SeatId; square: number; amount: number; /** A card made it more than normal. */ double?: true; times?: number }
  /** A card: each of `others` paid this player `amount`, or got it from them. */
  | { type: "fromEach"; player: SeatId; others: SeatId[]; amount: number }
  | { type: "toEach"; player: SeatId; others: SeatId[]; amount: number }
  | { type: "taxPaid"; player: SeatId; square: number; amount: number }
  | { type: "paidBank"; player: SeatId; amount: number; reason: "card" | "releaseFee" | "tradeFee" | "liftMortgage" | "inheritFee" }
  | { type: "gotFromBank"; player: SeatId; amount: number }
  | { type: "cardDrawn"; player: SeatId; deck: DeckId; card: string; text: string }
  | { type: "detained"; player: SeatId; reason?: "threeDoubles" | "square" | "card" }
  | { type: "released"; player: SeatId; how: "doubles" | "fee" | "card" | "forced" }
  | { type: "stayedDetained"; player: SeatId; tries?: number }
  | { type: "inDebt"; player: SeatId; creditor: Creditor; amount: number; for: DebtFor; square?: number; /** Owed to these players together. */ shares?: SeatId[] }
  | { type: "debtPaid"; player: SeatId; creditor: Creditor; amount: number }
  /** The one they owed is out, so it is called off. */
  | { type: "debtDropped"; player: SeatId; creditor: SeatId; amount: number }
  /** `planned`: the player planned it while they waited, and it happened as the turn ended. */
  | { type: "built"; player: SeatId; square: number; level: number; planned?: true }
  | { type: "soldBuilding"; player: SeatId; square: number; level: number; planned?: true }
  | { type: "mortgaged"; player: SeatId; square: number; planned?: true }
  | { type: "unmortgaged"; player: SeatId; square: number; planned?: true }
  | { type: "offerOpened"; from: SeatId; to: SeatId }
  | { type: "offerClosed"; from: SeatId; to: SeatId; outcome: "declined" | "withdrawn" | "cancelled" | "countered" | "failed" | "closed" | "agreed" }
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
  | "not_enough_to_raise"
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
  | "promised"
  | "your_turn"
  | "already_planned"
  | "no_plan"
  | "not_party"
  | "player_connected"
  | "player_offline"
  | "player_not_connected"
  | "kick_not_allowed"
  | "not_waiting"
  | "auction_running"
  | "auction_over"
  | "bid_invalid"
  | "bid_too_low"
  | "bid_taken"
  | "highest_bidder"
  | "already_passed"
  | "nothing_to_skip";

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
