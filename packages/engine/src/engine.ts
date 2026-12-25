import { clone } from "./clone";
import { manilaContent as C } from "./content/manila";
import type { Card, CardEffect, DeckId, OwnableSquare, Square } from "./content/types";
import {
  type Debt,
  AUCTION_BID_MS,
  AUCTION_GAP_MS,
  AUCTION_MAX_MS,
  AUCTION_START_MS,
  AUCTION_STEP,
  HOST_HANDOVER_MS,
  KICK_AFTER_AUTO_TURNS,
  MAX_BUILDING_LEVEL,
  MAX_PLAYERS,
  DEBT_EXTRA_MS,
  RULE_SWITCHES,
  MIN_PLAYERS,
  NICKNAME_MAX,
  OUTAGE_GAP_MS,
  SYSTEM_ACTIONS,
  TIME_LIMIT_DEFAULT,
  TIME_LIMIT_OPTIONS,
  COLOUR_SIGN_MS,
  MOVES_SCENE_MS,
  movesExtraMs,
  TRADE_SCENE_MS,
  TRADE_SCENES_MAX,
  TURN_SECONDS_DEFAULT,
  type Action,
  type AuctionState,
  type Bundle,
  type Context,
  type Creditor,
  type DebtFor,
  type GameEvent,
  type GameState,
  type OfferEnd,
  type OpeningRoll,
  type Plan,
  type PlanKind,
  type Player,
  type Reason,
  type Result,
  type SeatId,
  type TradeOffer,
} from "./types";

const BOARD_SIZE = C.squares.length;
/** Goes up when squares move to other numbers; a saved game on an older board is moved by moveToBoard. */
const BOARD = 2;
const DETENTION_SQUARE = C.squares.findIndex((s) => s.kind === "detention");
/** Tries for doubles a detained player gets before they must pay and move. */
export const MAX_DETENTION_ATTEMPTS = 3;
export const TURN_SECONDS_MIN = 30;
export const TURN_SECONDS_MAX = 300;

class Refusal extends Error {
  reason: Reason;
  constructor(reason: Reason) {
    super(reason);
    this.reason = reason;
  }
}
function refuse(reason: Reason): never {
  throw new Refusal(reason);
}

const CARDS: Record<string, Card> = Object.fromEntries(
  Object.values(C.decks).flatMap((d) => d.cards.map((c) => [c.id, c])),
);

// ---------------------------------------------------------------- creation

export function createGame(now: number): GameState {
  const properties: GameState["properties"] = {};
  for (const sq of C.squares) if (isOwnable(sq)) properties[sq.index] = { owner: null, level: 0, mortgaged: false };
  return {
    version: 1,
    board: BOARD,
    phase: "lobby",
    settings: { turnSeconds: TURN_SECONDS_DEFAULT, timeLimitMinutes: TIME_LIMIT_DEFAULT, auctions: true },
    players: [],
    host: null,
    order: [],
    properties,
    decks: {
      tsismis: C.decks.tsismis.cards.map((c) => c.id),
      suerte: C.decks.suerte.cards.map((c) => c.id),
    },
    turn: null,
    auction: null,
    paused: false,
    finalTurn: false,
    offers: [],
    agreed: [],
    plans: [],
    missedPlans: [],
    closedOffers: [],
    nextOfferId: 1,
    clocks: { turnRemainingMs: null, gameRemainingMs: null, lastSeenAt: now },
    winners: [],
    endReason: null,
  };
}

// ---------------------------------------------------------------- helpers

export function isOwnable(sq: Square | undefined): sq is OwnableSquare {
  return !!sq && (sq.kind === "district" || sq.kind === "transit" || sq.kind === "utility");
}

/** The number of the square with this name. Throws on a wrong name, so nothing can quietly point at another square. */
export function squareIndex(name: string): number {
  const i = C.squares.findIndex((s) => s.name === name);
  if (i < 0) throw new Error(`no square called ${name}`);
  return i;
}

function square(i: number): Square {
  const sq = C.squares[i];
  if (!sq) refuse("not_allowed");
  return sq;
}

function ownable(i: number): OwnableSquare {
  if (!Number.isInteger(i)) refuse("not_allowed");
  const sq = C.squares[i];
  if (!isOwnable(sq)) refuse("not_allowed");
  return sq;
}

export function findPlayer(s: GameState, id: SeatId | null | undefined): Player | undefined {
  return id ? s.players.find((p) => p.id === id) : undefined;
}

function player(s: GameState, id: SeatId | null | undefined): Player {
  const p = findPlayer(s, id);
  if (!p) refuse("unknown_player");
  return p;
}

function setMembers(setId: string): number[] {
  return C.squares.filter((q) => q.kind === "district" && q.set === setId).map((q) => q.index);
}

function setOf(i: number): number[] | null {
  const sq = C.squares[i];
  return sq?.kind === "district" ? setMembers(sq.set) : null;
}

/**
 * Whether a place's owner has buildings on its colour. Someone else's do not count: a game moved from the old
 * board can have houses on Pandacan while Baclaran is still for sale.
 */
function setHasBuildings(s: GameState, i: number): boolean {
  const members = setOf(i);
  const owner = s.properties[i]?.owner;
  return !!members && members.some((m) => s.properties[m]!.level > 0 && s.properties[m]!.owner === owner);
}

function buildingCost(i: number): number {
  const sq = C.squares[i];
  if (sq?.kind !== "district") return 0;
  return C.sets.find((x) => x.id === sq.set)!.buildingCost;
}

export function liftCost(i: number): number {
  return Math.ceil((ownable(i).mortgageValue * 11) / 10);
}

export function transferFee(i: number): number {
  return Math.ceil(ownable(i).mortgageValue / 10);
}

export function validNickname(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const n = raw.trim();
  if (n.length < 1 || [...n].length > NICKNAME_MAX) return null;
  return n;
}

function nicknameTaken(s: GameState, nickname: string, except?: SeatId): boolean {
  const k = nickname.toLocaleLowerCase();
  return s.players.some((p) => p.id !== except && p.nickname.toLocaleLowerCase() === k);
}

export function netWorth(s: GameState, id: SeatId): number {
  const p = findPlayer(s, id);
  if (!p) return 0;
  let total = p.cash;
  for (const [k, prop] of Object.entries(s.properties)) {
    if (prop.owner !== id) continue;
    const i = Number(k);
    const sq = ownable(i);
    total += prop.mortgaged ? sq.price / 2 : sq.price;
    total += prop.level * buildingCost(i);
  }
  return total;
}

/** What landing on a property costs now, from public ownership alone: an amount, or the dice total times a number. */
export type RentQuote = { kind: "amount"; amount: number } | { kind: "perPip"; multiplier: number } | { kind: "none" };

/** The one place rent is worked out, so the rent the screens show is the rent the game charges. */
export function rentQuote(properties: GameState["properties"], i: number): RentQuote {
  const sq = C.squares[i];
  const prop = properties[i];
  if (!isOwnable(sq) || !prop?.owner || prop.mortgaged) return { kind: "none" };
  const owns = (q: number) => properties[q]?.owner === prop.owner;
  if (sq.kind === "district") {
    if (prop.level > 0) return { kind: "amount", amount: sq.rent[prop.level]! };
    return { kind: "amount", amount: setMembers(sq.set).every(owns) ? sq.rent[0] * 2 : sq.rent[0] };
  }
  const sameKind = C.squares.filter((q) => q.kind === sq.kind && owns(q.index)).length;
  if (sq.kind === "transit") return { kind: "amount", amount: C.transitRent[sameKind - 1]! };
  return { kind: "perPip", multiplier: C.utilityMultiplier[sameKind - 1]! };
}

export function rentFor(s: GameState, i: number, diceTotal: number): number {
  const q = rentQuote(s.properties, i);
  return q.kind === "amount" ? q.amount : q.kind === "perPip" ? diceTotal * q.multiplier : 0;
}

function inGamePlayers(s: GameState): Player[] {
  return s.order.map((id) => findPlayer(s, id)!).filter((p) => p.inGame);
}

function current(s: GameState): Player {
  return player(s, s.turn?.player);
}

// ---------------------------------------------------------------- clocks

function turnTimerRunning(s: GameState): boolean {
  if (s.phase !== "playing" || s.paused || !s.turn || s.auction || s.clocks.turnRemainingMs === null) return false;
  if (RULE_SWITCHES.debtStopsTurnTimer && inGamePlayers(s).some((p) => p.debt && p.connected)) return false;
  return findPlayer(s, s.turn.player)?.connected === true;
}

function gameClockRunning(s: GameState): boolean {
  return s.phase === "playing" && !s.paused && !s.opening && s.clocks.gameRemainingMs !== null;
}

function auctionClockRunning(s: GameState): boolean {
  return s.phase === "playing" && !s.paused && !!s.auction;
}

/** True while some clock is counting down, so the server needs to keep ticking. */
export function clocksRunning(s: GameState): boolean {
  return turnTimerRunning(s) || gameClockRunning(s) || auctionClockRunning(s);
}

function resetTurnTimer(s: GameState): void {
  s.clocks.turnRemainingMs = s.settings.turnSeconds > 0 ? s.settings.turnSeconds * 1000 : null;
}

function advanceClocks(s: GameState, now: number, events: GameEvent[], random: () => number): void {
  let delta = now - s.clocks.lastSeenAt;
  if (!(delta > 0) || delta > OUTAGE_GAP_MS) delta = 0;
  if (turnTimerRunning(s)) {
    // The trades between two turns are shown first.
    const hold = s.clocks.holdMs ?? 0;
    if (hold) s.clocks.holdMs = Math.max(0, hold - delta);
    s.clocks.turnRemainingMs = Math.max(0, s.clocks.turnRemainingMs! - Math.max(0, delta - hold));
  }
  if (auctionClockRunning(s) && delta <= AUCTION_GAP_MS) {
    s.auction!.endsInMs = Math.max(0, s.auction!.endsInMs - delta);
    s.auction!.totalLeftMs = Math.max(0, s.auction!.totalLeftMs - delta);
  }
  if (gameClockRunning(s)) s.clocks.gameRemainingMs = Math.max(0, s.clocks.gameRemainingMs! - delta);
  s.clocks.lastSeenAt = Math.max(s.clocks.lastSeenAt, now);

  const host = findPlayer(s, s.host);
  if (host && !host.connected && host.disconnectedAt !== null && now - host.disconnectedAt >= HOST_HANDOVER_MS) {
    const next = hostSuccessor(s);
    if (next) setHost(s, next.id, events);
  }

  if (gameClockRunning(s) && s.clocks.gameRemainingMs === 0 && !s.finalTurn) {
    s.finalTurn = true;
    events.push({ type: "finalTurn" });
  }
  // Never both: the turn timer waits for an auction, and one that has just ended leaves the rest of the turn its time.
  if (auctionClockRunning(s)) {
    if (s.auction!.endsInMs === 0) finishAuction(s, events, random);
  } else if (turnTimerRunning(s) && s.clocks.turnRemainingMs === 0) autoFinishTurn(s, "timer", events, random);
}

// ---------------------------------------------------------------- auctions

/** Everyone who may still win this auction: in the game, owing nothing and not out of the bidding. */
function bidders(s: GameState, a: AuctionState): SeatId[] {
  return inGamePlayers(s)
    .filter((p) => !p.debt && !a.passed.includes(p.id))
    .map((p) => p.id);
}

/** The lowest bid that would be taken now. */
export function nextBid(a: Pick<AuctionState, "high">): number {
  return (a.high?.amount ?? 0) + AUCTION_STEP;
}

function startAuction(s: GameState, a: Pick<AuctionState, "square" | "queue" | "number" | "of" | "why" | "from" | "then">, events: GameEvent[]): void {
  s.auction = { ...a, high: null, passed: [], lost: null, endsInMs: AUCTION_START_MS, totalLeftMs: AUCTION_MAX_MS };
  events.push({ type: "auctionStarted", square: a.square, why: a.why, from: a.from, number: a.number, of: a.of });
}

/** Ends the auction at once when nobody is left who could still bid against the highest one. */
function settleAuction(s: GameState, events: GameEvent[], random: () => number): void {
  while (s.auction && s.phase === "playing") {
    const a = s.auction;
    if (bidders(s, a).some((id) => id !== a.high?.seat)) return;
    finishAuction(s, events, random);
  }
}

/** Sells the place to the highest bidder, or leaves it with the bank, and goes on to the next place or the turn. */
function finishAuction(s: GameState, events: GameEvent[], random: () => number): void {
  const a = s.auction!;
  if (a.high) {
    const p = player(s, a.high.seat);
    p.cash -= a.high.amount;
    s.properties[a.square]!.owner = p.id;
    events.push({ type: "auctionWon", player: p.id, square: a.square, amount: a.high.amount });
  } else events.push({ type: "auctionUnsold", square: a.square });
  const [square, ...queue] = a.queue;
  if (square !== undefined) return startAuction(s, { ...a, square, queue, number: a.number + 1 }, events);
  s.auction = null;
  if (a.then === "endTurn") finishTurn(s, events);
  else if (a.then === "autoPlay") playOn(s, events, random);
}

/** The place the player on turn doesn't buy: auctioned when the host wants auctions, with the bank otherwise. */
function declineBuy(s: GameState, then: AuctionState["then"], events: GameEvent[]): void {
  const t = s.turn!;
  const square = t.pendingBuy!;
  t.pendingBuy = null;
  events.push({ type: "declined", player: t.player, square });
  if (s.settings.auctions) startAuction(s, { square, queue: [], number: 1, of: 1, why: "declined", from: t.player, then }, events);
}

/** A player who goes out takes their bid along. */
function leaveAuction(s: GameState, id: SeatId, events: GameEvent[]): void {
  const a = s.auction;
  if (!a) return;
  if (s.turn?.player === id) a.then = "endTurn";
  if (a.high?.seat !== id) return;
  // Everyone gets a new chance, also those who stopped because the bid was too high for them.
  Object.assign(a, { high: null, passed: [], lost: id, endsInMs: AUCTION_START_MS, totalLeftMs: AUCTION_MAX_MS });
  events.push({ type: "auctionRestarted", player: id, square: a.square });
}

/** The auction a phone means; one that is over, or has moved on to another place, can't be answered. */
function auctionFor(s: GameState, i: unknown): AuctionState {
  if (!s.auction || s.auction.square !== i) refuse("auction_over");
  return s.auction;
}

// ---------------------------------------------------------------- host

function seatingOrder(s: GameState): Player[] {
  if (s.phase === "lobby") return [...s.players].sort((a, b) => a.joinOrder - b.joinOrder);
  return s.order.map((id) => findPlayer(s, id)!).filter(Boolean);
}

/** Everyone after a player in seating order, wrapping round. Works for a player who has just gone out too. */
function seatedAfter(s: GameState, id: SeatId): Player[] {
  const seq = seatingOrder(s);
  const at = seq.findIndex((p) => p.id === id);
  return [...seq.slice(at + 1), ...seq.slice(0, Math.max(0, at))];
}

function nextConnectedAfter(s: GameState, id: SeatId): Player | undefined {
  return seatedAfter(s, id).find((p) => p.inGame && p.connected);
}

/**
 * Who takes over from an absent host: the next connected player. After the game, players who went
 * bankrupt count too, so someone can always start the rematch.
 */
export function hostSuccessor(s: GameState): Player | undefined {
  if (!s.host) return undefined;
  return seatedAfter(s, s.host).find((p) => p.connected && (p.inGame || (s.phase === "ended" && p.outReason === "bankrupt")));
}

function nextInGameAfter(s: GameState, id: SeatId): Player | undefined {
  return seatedAfter(s, id).find((p) => p.inGame);
}

function setHost(s: GameState, id: SeatId, events: GameEvent[]): void {
  if (s.host === id) return;
  s.host = id;
  events.push({ type: "hostChanged", host: id });
}

/** Passes the host role away from a player who is going away. */
function handOffHost(s: GameState, leaving: SeatId, events: GameEvent[]): void {
  if (s.host !== leaving) return;
  const next = nextConnectedAfter(s, leaving) ?? nextInGameAfter(s, leaving);
  if (next) setHost(s, next.id, events);
  else s.host = null;
}

function requireHost(s: GameState, ctx: Context): Player {
  const p = player(s, ctx.actor);
  if (s.host !== p.id) refuse("not_host");
  return p;
}

// ---------------------------------------------------------------- turn flow

function startTurn(s: GameState, id: SeatId, events: GameEvent[]): void {
  s.turn = { player: id, rolled: false, rollOwed: true, doubles: 0, lastDice: null, pendingBuy: null };
  resetTurnTimer(s);
  events.push({ type: "turnStarted", player: id });
  if (!findPlayer(s, id)!.connected) events.push({ type: "waiting", player: id });
}

/** Ends the current turn unconditionally and starts the next one (or ends the game). */
function finishTurn(s: GameState, events: GameEvent[]): void {
  if (s.phase !== "playing" || !s.turn) return;
  const was = s.turn.player;
  // Offers closed during the turn before this one have been shown long enough.
  s.closedOffers = s.closedOffers.filter((c) => !c.old);
  for (const o of [...s.offers]) {
    o.turnsLeft -= 1;
    if (o.turnsLeft <= 0) closeOffer(s, o, "cancelled", "roundOver", events);
  }
  const whole = wholeColours(s);
  const trades = settleAgreed(s, events);
  const signs = [...wholeColours(s)].filter((k) => !whole.has(k)).length;
  const movers = settlePlans(s, was, events);
  for (const c of s.closedOffers) c.old = true;
  if (s.finalTurn) {
    endByTimeLimit(s, events);
    return;
  }
  const next = nextInGameAfter(s, was);
  if (!next) return;
  startTurn(s, next.id, events);
  s.clocks.holdMs = s.clocks.turnRemainingMs === null ? 0 : Math.min(trades, TRADE_SCENES_MAX) * TRADE_SCENE_MS + signs * COLOUR_SIGN_MS + (movers ? MOVES_SCENE_MS + movesExtraMs(movers) : 0);
}

function rollDice(random: () => number): [number, number] {
  const die = () => Math.min(6, Math.floor(random() * 6) + 1);
  return [die(), die()];
}

function doRoll(s: GameState, events: GameEvent[], random: () => number): void {
  const t = s.turn!;
  const p = current(s);
  const dice = rollDice(random);
  const total = dice[0] + dice[1];
  const isDoubles = dice[0] === dice[1];
  t.lastDice = dice;
  t.rolled = true;
  t.rollOwed = false;
  events.push({ type: "rolled", player: p.id, dice });

  if (p.detention !== null) {
    if (isDoubles) {
      p.detention = null;
      events.push({ type: "released", player: p.id, how: "doubles" });
      moveBy(s, p, total, events);
      resolveSquare(s, p, events, random);
      return;
    }
    const attempts = p.detention + 1;
    if (attempts >= MAX_DETENTION_ATTEMPTS) {
      const paid = charge(s, p, "bank", C.releaseFee, { type: "paidBank", player: p.id, amount: C.releaseFee, reason: "releaseFee" }, events, total);
      if (paid) releaseForcedAndMove(s, p, total, events, random);
      return;
    }
    p.detention = attempts;
    events.push({ type: "stayedDetained", player: p.id, tries: attempts });
    finishTurn(s, events);
    return;
  }

  if (isDoubles) {
    t.doubles += 1;
    if (t.doubles >= 3) {
      sendToDetention(s, p, events, "threeDoubles");
      return;
    }
  }
  moveBy(s, p, total, events);
  resolveSquare(s, p, events, random);
  if (s.turn === t && isDoubles && p.detention === null && p.inGame) {
    t.rollOwed = true;
    resetTurnTimer(s);
  }
}

function releaseForcedAndMove(s: GameState, p: Player, steps: number, events: GameEvent[], random: () => number): void {
  p.detention = null;
  events.push({ type: "released", player: p.id, how: "forced" });
  moveBy(s, p, steps, events);
  resolveSquare(s, p, events, random);
}

function moveBy(s: GameState, p: Player, steps: number, events: GameEvent[]): void {
  const raw = p.position + steps;
  if (steps > 0 && raw >= BOARD_SIZE) payStart(p, events);
  p.position = ((raw % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
  events.push({ type: "moved", player: p.id, to: p.position, steps });
}

function moveForwardTo(s: GameState, p: Player, target: number, events: GameEvent[]): void {
  const steps = (target - p.position + BOARD_SIZE) % BOARD_SIZE || BOARD_SIZE;
  moveBy(s, p, steps, events);
}

function payStart(p: Player, events: GameEvent[]): void {
  p.cash += C.startPay;
  events.push({ type: "passedStart", player: p.id, amount: C.startPay });
}

function sendToDetention(s: GameState, p: Player, events: GameEvent[], reason: "threeDoubles" | "square" | "card"): void {
  p.position = DETENTION_SQUARE;
  p.detention = 0;
  events.push({ type: "detained", player: p.id, reason });
  if (s.turn?.player === p.id) {
    s.turn.rollOwed = false;
    s.turn.pendingBuy = null;
    if (!p.debt) finishTurn(s, events);
  }
}

/** `special`: what a card makes an owner get instead of the normal rent. */
function resolveSquare(s: GameState, p: Player, events: GameEvent[], random: () => number, special: { double?: true; times?: number } = {}): void {
  const t = s.turn!;
  const sq = square(p.position);
  if (isOwnable(sq)) {
    const prop = s.properties[sq.index]!;
    if (prop.owner === null) {
      t.pendingBuy = sq.index;
      return;
    }
    if (prop.owner === p.id || prop.mortgaged) return;
    const owner = findPlayer(s, prop.owner);
    if (!owner?.inGame) return;
    const dice = t.lastDice ? t.lastDice[0] + t.lastDice[1] : 0;
    const amount = special.times ? dice * special.times : rentFor(s, sq.index, dice) * (special.double ? 2 : 1);
    charge(s, p, owner.id, amount, { type: "rentPaid", from: p.id, to: owner.id, square: sq.index, amount, ...special }, events);
    return;
  }
  switch (sq.kind) {
    case "tax":
      charge(s, p, "bank", sq.amount, { type: "taxPaid", player: p.id, square: sq.index, amount: sq.amount }, events);
      return;
    case "goToDetention":
      sendToDetention(s, p, events, "square");
      return;
    case "card":
      drawCard(s, p, sq.deck, events, random);
      return;
    default:
      return;
  }
}

function drawCard(s: GameState, p: Player, deck: DeckId, events: GameEvent[], random: () => number): void {
  const pile = s.decks[deck];
  const id = pile.shift();
  if (!id) return;
  const card = CARDS[id]!;
  events.push({ type: "cardDrawn", player: p.id, deck, card: id, text: card.text });
  if (card.effect.type === "releaseCard") p.releaseCards.push(id);
  else pile.push(id);
  applyCardEffect(s, p, card.effect, events, random);
}

export function applyCardEffect(s: GameState, p: Player, effect: CardEffect, events: GameEvent[], random: () => number): void {
  switch (effect.type) {
    case "gain":
      p.cash += effect.amount;
      events.push({ type: "gotFromBank", player: p.id, amount: effect.amount });
      return;
    case "pay":
      charge(s, p, "bank", effect.amount, { type: "paidBank", player: p.id, amount: effect.amount, reason: "card" }, events);
      return;
    case "moveTo":
      moveForwardTo(s, p, effect.square, events);
      resolveSquare(s, p, events, random);
      return;
    case "moveBy":
      moveBy(s, p, effect.steps, events);
      resolveSquare(s, p, events, random);
      return;
    case "nearestTransit": {
      const target = [...C.squares.slice(p.position + 1), ...C.squares].find((q) => q.kind === "transit")!;
      moveForwardTo(s, p, target.index, events);
      resolveSquare(s, p, events, random, effect.double ? { double: true } : {});
      return;
    }
    case "nearestUtility": {
      const target = [...C.squares.slice(p.position + 1), ...C.squares].find((q) => q.kind === "utility")!;
      moveForwardTo(s, p, target.index, events);
      resolveSquare(s, p, events, random, { times: effect.times });
      return;
    }
    case "fromEach": {
      const paid: SeatId[] = [];
      const short: Player[] = [];
      for (const o of othersInGame(s, p)) {
        // Someone who is raising money for another debt keeps it for that one.
        if (o.debt || o.cash < effect.amount) {
          short.push(o);
          continue;
        }
        o.cash -= effect.amount;
        p.cash += effect.amount;
        paid.push(o.id);
      }
      if (paid.length) events.push({ type: "fromEach", player: p.id, others: paid, amount: effect.amount });
      for (const o of short) owe(s, o, { creditor: p.id, amount: effect.amount, for: "card" }, events);
      return;
    }
    case "toEach": {
      const others = othersInGame(s, p).map((o) => o.id);
      const amount = effect.amount * others.length;
      if (p.debt || p.cash < amount) {
        owe(s, p, { creditor: "bank", amount, for: "card", shares: others }, events);
        return;
      }
      p.cash -= amount;
      for (const id of others) player(s, id).cash += effect.amount;
      events.push({ type: "toEach", player: p.id, others, amount: effect.amount });
      return;
    }
    case "goToDetention":
      sendToDetention(s, p, events, "card");
      return;
    case "releaseCard":
      return;
    case "repairs": {
      let amount = 0;
      for (const prop of Object.values(s.properties)) {
        if (prop.owner !== p.id || prop.level === 0) continue;
        amount += prop.level === MAX_BUILDING_LEVEL ? effect.perTower : prop.level * effect.perHouse;
      }
      if (amount > 0) charge(s, p, "bank", amount, { type: "paidBank", player: p.id, amount, reason: "card" }, events);
      return;
    }
    default: {
      const unknown: never = effect;
      throw new Error(`unknown card effect ${JSON.stringify(unknown)}`);
    }
  }
}

const othersInGame = (s: GameState, p: Player): Player[] => inGamePlayers(s).filter((o) => o.id !== p.id);

/** Puts a debt on a player. One they already have comes first, and this one waits in line. */
function owe(s: GameState, p: Player, debt: Debt, events: GameEvent[]): void {
  if (p.debt) (p.alsoOwes ??= []).push(debt);
  else p.debt = debt;
  // New players need time to decide: the player on turn gets more time once per turn when they first fall short.
  const t = s.turn;
  if (!RULE_SWITCHES.debtStopsTurnTimer && t && t.player === p.id && !t.extraGiven && s.clocks.turnRemainingMs !== null) {
    t.extraGiven = true;
    s.clocks.turnRemainingMs += DEBT_EXTRA_MS;
  }
  const { thenMoveBy: _then, ...shown } = debt;
  events.push({ type: "inDebt", player: p.id, ...shown });
}

/** The next debt in line, if any, becomes the one to settle. */
function nextDebt(p: Player): void {
  p.debt = p.alsoOwes?.shift() ?? null;
  if (!p.alsoOwes?.length) delete p.alsoOwes;
}

/** When a player goes out, what others owed them goes to whoever got their things, or is called off. */
function passOnDebts(s: GameState, gone: SeatId, heir: Creditor, events: GameEvent[]): void {
  for (const p of inGamePlayers(s)) {
    const debts = [...(p.debt ? [p.debt] : []), ...(p.alsoOwes ?? [])];
    if (!debts.some((d) => d.creditor === gone || d.shares?.includes(gone))) continue;
    const kept = debts.flatMap((d): Debt[] => {
      if (d.creditor === gone) {
        if (heir === "bank" || heir === p.id) {
          events.push({ type: "debtDropped", player: p.id, creditor: gone, amount: d.amount });
          return [];
        }
        const moved = { ...d, creditor: heir };
        events.push({ type: "inDebt", player: p.id, creditor: heir, amount: d.amount, for: d.for, ...(d.square !== undefined ? { square: d.square } : {}) });
        return [moved];
      }
      if (!d.shares?.includes(gone)) return [d];
      const each = d.amount / d.shares.length;
      events.push({ type: "debtDropped", player: p.id, creditor: gone, amount: each });
      const shares = d.shares.filter((x) => x !== gone);
      return shares.length ? [{ ...d, shares, amount: d.amount - each }] : [];
    });
    delete p.alsoOwes;
    p.debt = kept.shift() ?? null;
    if (kept.length) p.alsoOwes = kept;
  }
}

/** Pays now if possible; otherwise puts the player into debt settlement. */
function charge(
  s: GameState,
  p: Player,
  creditor: Creditor,
  amount: number,
  paidEvent: GameEvent,
  events: GameEvent[],
  thenMoveBy?: number,
): boolean {
  if (amount <= 0) return true;
  if (!p.debt && p.cash >= amount) {
    p.cash -= amount;
    if (creditor !== "bank") player(s, creditor).cash += amount;
    events.push(paidEvent);
    return true;
  }
  const why: { for: DebtFor; square?: number } =
    paidEvent.type === "rentPaid" ? { for: "rent", square: paidEvent.square } : paidEvent.type === "taxPaid" ? { for: "tax", square: paidEvent.square } : { for: paidEvent.type === "paidBank" ? paidEvent.reason : "card" };
  owe(s, p, { creditor, amount, ...why, ...(thenMoveBy !== undefined ? { thenMoveBy } : {}) }, events);
  return false;
}

/**
 * After a sale, mortgage or trade: pays the player's debt automatically once cash covers it. Rent is the
 * exception: it waits until the player chooses to pay it, so they can keep raising money first.
 */
function settleDebtIfCovered(s: GameState, p: Player, events: GameEvent[], random: () => number): void {
  if (!p.debt || p.debt.for === "rent") return;
  payDebtNow(s, p, events, random);
}

/** True while a player owes rent and already holds enough to pay it. */
const canPayRent = (p: Player, cash = p.cash): boolean => p.debt?.for === "rent" && cash >= p.debt.amount;

/** Pays what the player owes, if their cash covers it, and carries on with the turn. */
function payDebtNow(s: GameState, p: Player, events: GameEvent[], random: () => number): void {
  const debt = p.debt;
  if (!debt || p.cash < debt.amount) return;
  p.cash -= debt.amount;
  if (debt.shares) {
    const each = debt.amount / debt.shares.length;
    for (const id of debt.shares) player(s, id).cash += each;
    events.push({ type: "toEach", player: p.id, others: debt.shares, amount: each });
  } else {
    if (debt.creditor !== "bank") player(s, debt.creditor).cash += debt.amount;
    events.push({ type: "debtPaid", player: p.id, creditor: debt.creditor, amount: debt.amount });
  }
  nextDebt(p);
  const onTurn = s.turn?.player === p.id;
  if (debt.thenMoveBy !== undefined && onTurn) releaseForcedAndMove(s, p, debt.thenMoveBy, events, random);
  else if (onTurn && !p.debt && p.detention !== null && !s.turn!.rollOwed) finishTurn(s, events);
}

/** One thing the game sells or mortgages to raise cash, and what it brings in. */
export interface RaiseStep {
  kind: "sell" | "mortgage";
  square: number;
  gain: number;
}

/**
 * What the game would sell and mortgage to raise `amount`, in its fixed order: the highest building first, then the
 * lowest place. The timer and "Raise it for me" both follow it, so the preview on the phone is what happens.
 */
export function raisePlan(properties: GameState["properties"], owner: SeatId, cash: number, amount: number): { steps: RaiseStep[]; cashAfter: number; covers: boolean } {
  const own = Object.entries(properties)
    .filter(([, v]) => v.owner === owner)
    .map(([k, v]) => ({ i: Number(k), level: v.level, mortgaged: v.mortgaged }));
  const steps: RaiseStep[] = [];
  while (cash < amount) {
    const built = own.filter((x) => x.level > 0).sort((a, b) => b.level - a.level || b.i - a.i)[0];
    if (!built) break;
    built.level -= 1;
    const gain = buildingCost(built.i) / 2;
    cash += gain;
    steps.push({ kind: "sell", square: built.i, gain });
  }
  while (cash < amount) {
    const m = own.filter((x) => !x.mortgaged).sort((a, b) => a.i - b.i)[0];
    if (!m) break;
    m.mortgaged = true;
    const gain = ownable(m.i).mortgageValue;
    cash += gain;
    steps.push({ kind: "mortgage", square: m.i, gain });
  }
  return { steps, cashAfter: cash, covers: cash >= amount };
}

/** Raises cash in the fixed order of `raisePlan`. Used when the timer runs out and for "Raise it for me". */
function liquidate(s: GameState, p: Player, events: GameEvent[]): void {
  for (const step of raisePlan(s.properties, p.id, p.cash, p.debt!.amount).steps) {
    if (step.kind === "sell") sellOneLevel(s, p, step.square, events);
    else doMortgage(s, p, step.square, events);
  }
}

function sellOneLevel(s: GameState, p: Player, i: number, events: GameEvent[]): void {
  const prop = s.properties[i]!;
  prop.level -= 1;
  p.cash += buildingCost(i) / 2;
  events.push({ type: "soldBuilding", player: p.id, square: i, level: prop.level });
}

function doMortgage(s: GameState, p: Player, i: number, events: GameEvent[]): void {
  s.properties[i]!.mortgaged = true;
  p.cash += ownable(i).mortgageValue;
  events.push({ type: "mortgaged", player: p.id, square: i });
}

/** Builds, sells, mortgages or lifts a mortgage on a player's own place. Every way to do it goes through these checks. */
function manage(s: GameState, p: Player, kind: PlanKind, square: number, events: GameEvent[], random: () => number, confirm: () => void = () => {}): void {
  if (p.debt && (kind === "build" || kind === "liftMortgage")) refuse("in_debt");
  const sq = ownable(square);
  const prop = s.properties[sq.index]!;
  const levels = () => {
    if (sq.kind !== "district") refuse("not_a_district");
    return setMembers(sq.set).map((m) => s.properties[m]!);
  };
  switch (kind) {
    case "build": {
      const members = levels();
      if (prop.owner !== p.id) refuse("not_owner");
      if (!members.every((m) => m.owner === p.id)) refuse("incomplete_set");
      if (members.some((m) => m.mortgaged)) refuse("mortgaged");
      if (prop.level >= MAX_BUILDING_LEVEL) refuse("max_level");
      if (prop.level > Math.min(...members.map((m) => m.level))) refuse("uneven_building");
      const cost = buildingCost(sq.index);
      if (p.cash < cost) refuse("not_enough_cash");
      confirm();
      p.cash -= cost;
      prop.level += 1;
      events.push({ type: "built", player: p.id, square: sq.index, level: prop.level });
      return;
    }
    case "sellBuilding": {
      const members = levels();
      if (prop.owner !== p.id) refuse("not_owner");
      if (prop.level === 0) refuse("no_building");
      if (prop.level < Math.max(...members.map((m) => m.level))) refuse("uneven_building");
      confirm();
      sellOneLevel(s, p, sq.index, events);
      settleDebtIfCovered(s, p, events, random);
      return;
    }
    case "mortgage": {
      if (prop.owner !== p.id) refuse("not_owner");
      if (prop.mortgaged) refuse("mortgaged");
      if (setHasBuildings(s, sq.index)) refuse("set_has_buildings");
      confirm();
      doMortgage(s, p, sq.index, events);
      settleDebtIfCovered(s, p, events, random);
      return;
    }
    case "liftMortgage": {
      if (prop.owner !== p.id) refuse("not_owner");
      if (!prop.mortgaged) refuse("not_mortgaged");
      const cost = liftCost(sq.index);
      if (p.cash < cost) refuse("not_enough_cash");
      confirm();
      p.cash -= cost;
      prop.mortgaged = false;
      events.push({ type: "unmortgaged", player: p.id, square: sq.index });
      return;
    }
  }
}

// ---------------------------------------------------------------- plans

/** The plan that takes back what another one does. Taking the first one back does the same for free. */
const UNDOES: Record<PlanKind, PlanKind> = { build: "sellBuilding", sellBuilding: "build", mortgage: "liftMortgage", liftMortgage: "mortgage" };

/** Does one planned thing, or says why it can't be done. Nothing changes when it can't. */
function tryPlan(s: GameState, p: Player, x: Pick<Plan, "kind" | "square">, events: GameEvent[]): Reason | null {
  try {
    // Only a player on turn can owe a forced move, so no dice are needed here.
    manage(s, p, x.kind, x.square, events, () => 0);
    return null;
  } catch (e) {
    if (e instanceof Refusal) return e.reason;
    throw e;
  }
}

/** Refuses a plan that could not happen after the ones this player already has, if the turn ended now. */
function checkPlan(s: GameState, p: Player, kind: PlanKind, square: number): void {
  const sq = ownable(square);
  const mine = (s.plans ?? []).filter((x) => x.player === p.id);
  if (mine.some((x) => x.square === square && x.kind === UNDOES[kind])) refuse("already_planned");
  if (s.properties[square]!.owner === p.id) {
    const touched = kind === "build" && sq.kind === "district" ? setMembers(sq.set) : [square];
    if (promisedThing(s, { properties: touched, cash: 0, releaseCards: [] })) refuse("promised");
  }
  const then = clone(s);
  const me = player(then, p.id);
  me.cash -= promisedCash(s, p.id);
  for (const x of mine) tryPlan(then, me, x, []);
  const why = tryPlan(then, me, { kind, square }, []);
  if (why) refuse(why);
}

/** Does what waiting players planned, starting with the player who is next. Returns how many players did something. */
function settlePlans(s: GameState, was: SeatId, events: GameEvent[]): number {
  const plans = s.plans ?? [];
  s.plans = [];
  s.missedPlans = [];
  let players = 0;
  for (const p of seatedAfter(s, was).filter((x) => x.inGame)) {
    let did = false;
    for (const x of plans.filter((y) => y.player === p.id)) {
      const done: GameEvent[] = [];
      const why = tryPlan(s, p, x, done);
      if (why) {
        const cost = x.kind === "build" ? buildingCost(x.square) : liftCost(x.square);
        s.missedPlans.push({ ...x, why, ...(why === "not_enough_cash" ? { short: cost - p.cash } : {}) });
        continue;
      }
      did = true;
      for (const e of done) events.push(e.type === "built" || e.type === "soldBuilding" || e.type === "mortgaged" || e.type === "unmortgaged" ? { ...e, planned: true } : e);
    }
    if (did) players++;
  }
  return players;
}

/** Finishes the current turn safely: used by the turn timer and by the host's skip. */
function autoFinishTurn(s: GameState, by: "timer" | "host", events: GameEvent[], random: () => number): void {
  const t = s.turn;
  if (!t) return;
  const p = current(s);
  if (by === "timer") p.autoPlayedTurns += 1;
  events.push({ type: "autoPlayed", player: p.id, by });
  playOn(s, events, random);
}

/** Plays the rest of the turn without its player. An auction comes first: the turn goes on when it is over. */
function playOn(s: GameState, events: GameEvent[], random: () => number): void {
  const t = s.turn;
  if (!t) return;
  const p = current(s);
  for (let guard = 0; guard < 50 && s.turn === t && s.phase === "playing" && !s.auction; guard++) {
    if (p.debt) {
      liquidate(s, p, events);
      if (p.cash >= p.debt.amount) payDebtNow(s, p, events, random);
      else goOut(s, p, "bankrupt", p.debt.creditor, events);
    } else if (t.pendingBuy !== null) {
      declineBuy(s, "autoPlay", events);
    } else if (t.rollOwed) {
      doRoll(s, events, random);
    } else {
      finishTurn(s, events);
    }
  }
}

// ---------------------------------------------------------------- going out and ending

/** Whether a player still has a building to sell or a place to mortgage. Both are public. */
export function canRaise(s: Pick<GameState, "properties">, id: SeatId): boolean {
  return Object.values(s.properties).some((p) => p.owner === id && (p.level > 0 || !p.mortgaged));
}

function goOut(s: GameState, p: Player, reason: "bankrupt" | "removed" | "left", creditor: Creditor, events: GameEvent[]): void {
  if (!p.inGame) return;
  const wasCurrent = s.turn?.player === p.id;
  const inherited: number[] = [];
  const owned = Object.entries(s.properties).filter(([, prop]) => prop.owner === p.id).map(([k]) => Number(k));
  const owed = reason === "bankrupt" && p.debt ? { amount: p.debt.amount, for: p.debt.for, ...(p.debt.square !== undefined ? { square: p.debt.square } : {}), ...(p.debt.shares ? { shares: p.debt.shares } : {}) } : null;
  const couldRaise = reason === "bankrupt" ? { couldRaise: canRaise(s, p.id) } : {};
  for (const [k, prop] of Object.entries(s.properties)) {
    if (prop.owner !== p.id) continue;
    const i = Number(k);
    if (creditor !== "bank") {
      p.cash += (prop.level * buildingCost(i)) / 2;
      prop.level = 0;
      prop.owner = creditor;
      if (prop.mortgaged) inherited.push(i);
    } else {
      prop.level = 0;
      prop.owner = null;
      prop.mortgaged = false;
    }
  }
  if (creditor !== "bank") {
    const c = player(s, creditor);
    c.cash += p.cash;
    c.releaseCards.push(...p.releaseCards);
  } else {
    for (const id of p.releaseCards) s.decks[CARDS[id]!.deck].push(id);
  }
  p.releaseCards = [];
  p.cash = 0;
  p.inGame = false;
  p.outReason = reason;
  p.outOrder = s.players.filter((x) => x.outOrder !== null && x.outOrder !== undefined).length + 1;
  p.detention = null;
  p.debt = null;
  delete p.alsoOwes;
  p.outDetail = { creditor: reason === "bankrupt" ? creditor : null, properties: owned, owed, ...couldRaise };
  events.push({ type: "out", player: p.id, reason, creditor: reason === "bankrupt" ? creditor : null, properties: owned, owed, ...couldRaise });
  s.plans = (s.plans ?? []).filter((x) => x.player !== p.id);
  passOnDebts(s, p.id, creditor, events);
  if (creditor !== "bank") chargeInheritFee(s, player(s, creditor), inherited, events);
  for (const o of [...s.offers, ...(s.agreed ?? [])].filter((x) => x.from === p.id || x.to === p.id)) closeOffer(s, o, "cancelled", "left", events);
  handOffHost(s, p.id, events);
  if (inGamePlayers(s).length <= 1) {
    endLastStanding(s, events);
    return;
  }
  if (s.auction) {
    leaveAuction(s, p.id, events);
    return;
  }
  // Nobody waits for the places of someone who left or was removed: they are simply free again.
  if (reason === "bankrupt" && creditor === "bank" && s.settings.auctions && owned.length) {
    const [square, ...queue] = owned.sort((a, b) => a - b);
    if (wasCurrent) Object.assign(s.turn!, { pendingBuy: null, rollOwed: false });
    startAuction(s, { square: square!, queue, number: 1, of: owned.length, why: "bankrupt", from: p.id, then: wasCurrent ? "endTurn" : "carryOn" }, events);
    return;
  }
  if (wasCurrent) finishTurn(s, events);
}

/**
 * Classic rule: a player who receives mortgaged properties from a bankrupt player pays the bank
 * 10 percent of each one's mortgage value at once (the same fee as a trade). If they cannot,
 * they owe it to the bank and settle it like any other debt, on or off their turn.
 */
function chargeInheritFee(s: GameState, c: Player, inherited: number[], events: GameEvent[]): void {
  const fee = inherited.reduce((t, i) => t + transferFee(i), 0);
  // When this bankruptcy ends the game there is nothing left to settle.
  if (fee <= 0 || !c.inGame || inGamePlayers(s).length <= 1) return;
  // Already owing the bank: one bigger debt. Any other debt comes first, and the fee waits in line.
  if (c.debt?.creditor === "bank" && !c.debt.shares) {
    c.debt.amount += fee;
    events.push({ type: "inDebt", player: c.id, creditor: "bank", amount: c.debt.amount, for: c.debt.for });
    return;
  }
  charge(s, c, "bank", fee, { type: "paidBank", player: c.id, amount: fee, reason: "inheritFee" }, events);
}

function endGame(s: GameState, winners: SeatId[], reason: "lastStanding" | "timeLimit", events: GameEvent[]): void {
  s.phase = "ended";
  s.turn = null;
  s.auction = null;
  s.opening = null;
  s.offers = [];
  s.agreed = [];
  s.plans = [];
  s.winners = winners;
  s.endReason = reason;
  s.clocks.turnRemainingMs = null;
  events.push({ type: "ended", winners, reason });
}

function endLastStanding(s: GameState, events: GameEvent[]): void {
  endGame(s, inGamePlayers(s).map((p) => p.id), "lastStanding", events);
}

function endByTimeLimit(s: GameState, events: GameEvent[]): void {
  const remaining = inGamePlayers(s);
  const worth = remaining.map((p) => ({ id: p.id, w: netWorth(s, p.id) }));
  const best = Math.max(...worth.map((x) => x.w));
  endGame(s, worth.filter((x) => x.w === best).map((x) => x.id), "timeLimit", events);
}

// ---------------------------------------------------------------- trading

type OfferOutcome = Extract<GameEvent, { type: "offerClosed" }>["outcome"];

/** Closes one offer without a trade. Everyone learns that it closed; only its two players get the reason. */
function closeOffer(s: GameState, o: TradeOffer, outcome: OfferOutcome, why: OfferEnd, events: GameEvent[], square: number | null = null, holder: SeatId | null = null): void {
  s.offers = s.offers.filter((x) => x.id !== o.id);
  s.agreed = (s.agreed ?? []).filter((x) => x.id !== o.id);
  s.closedOffers.push({ id: o.id, from: o.from, to: o.to, give: o.give, get: o.get, why, square, holder, old: false });
  events.push({ type: "offerClosed", from: o.from, to: o.to, outcome });
}

function samePair(a: { from: SeatId; to: SeatId }, b: { from: SeatId; to: SeatId }): boolean {
  return (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);
}

/** The open offer an answer names. A number that is closed or never existed is refused before asking whose it was. */
function findOffer(s: GameState, id: unknown, actor: SeatId | null, role: "from" | "to"): TradeOffer {
  const o = s.offers.find((x) => x.id === id);
  if (!o) refuse("no_offer");
  if (o[role] !== actor) refuse("not_party");
  return o;
}

/**
 * Closes offers that can no longer happen: a listed property or card changed owner, was mortgaged or had
 * its mortgage lifted, or its colour got a building. Cash is never a reason here, because closing for it
 * would tell the sender that the other player has less than that amount.
 */
function closeImpossibleOffers(s: GameState, events: GameEvent[]): void {
  // A player who owes the bank may still mortgage or sell what they promised: the debt comes first, and the trade is off.
  for (const o of [...(s.agreed ?? []), ...s.offers]) {
    for (const [seat, b] of [[o.from, o.give], [o.to, o.get]] as const) {
      const gone = b.properties.find((i) => s.properties[i]!.owner !== seat);
      const built = b.properties.find((i) => setHasBuildings(s, i));
      const changed = b.properties.find((i) => s.properties[i]!.mortgaged !== o.mortgaged.includes(i));
      if (gone !== undefined) closeOffer(s, o, "closed", "gone", events, gone, seat);
      else if (!b.releaseCards.every((c) => player(s, seat).releaseCards.includes(c))) closeOffer(s, o, "closed", "gone", events, null, seat);
      else if (built !== undefined) closeOffer(s, o, "closed", "built", events, built, seat);
      else if (changed !== undefined) closeOffer(s, o, "closed", s.properties[changed]!.mortgaged ? "mortgaged" : "lifted", events, changed, seat);
      else continue;
      break;
    }
  }
}

function cleanBundle(raw: unknown): Bundle {
  const b = raw as Partial<Bundle> | null;
  if (!b || typeof b !== "object") refuse("offer_invalid");
  const properties = Array.isArray(b.properties) ? b.properties : [];
  const releaseCards = Array.isArray(b.releaseCards) ? b.releaseCards : [];
  const cash = b.cash ?? 0;
  if (!properties.every((x) => Number.isInteger(x)) || !releaseCards.every((x) => typeof x === "string")) refuse("offer_invalid");
  if (new Set(properties).size !== properties.length || new Set(releaseCards).size !== releaseCards.length) refuse("offer_invalid");
  if (typeof cash !== "number" || !Number.isInteger(cash) || cash < 0) refuse("offer_invalid");
  return { properties: [...properties], cash, releaseCards: [...releaseCards] };
}

function bundleValid(s: GameState, owner: Player, b: Bundle): boolean {
  if (b.cash > owner.cash) return false;
  if (!b.releaseCards.every((c) => owner.releaseCards.includes(c))) return false;
  return b.properties.every((i) => isOwnable(C.squares[i]) && s.properties[i]!.owner === owner.id && !setHasBuildings(s, i));
}

function isEmpty(b: Bundle): boolean {
  return b.cash === 0 && b.properties.length === 0 && b.releaseCards.length === 0;
}

function openOffer(s: GameState, fromId: SeatId, toId: SeatId, giveRaw: unknown, getRaw: unknown, events: GameEvent[]): void {
  const from = player(s, fromId);
  const to = findPlayer(s, toId);
  if (!to || !to.inGame || !from.inGame || to.id === from.id) refuse("offer_invalid");
  // Who goes first is still being rolled for.
  if (!s.turn) refuse("wrong_phase");
  if (s.offers.some((o) => samePair(o, { from: from.id, to: to.id }))) refuse("offer_open");
  const give = cleanBundle(giveRaw);
  const get = cleanBundle(getRaw);
  if (isEmpty(give) && isEmpty(get)) refuse("offer_invalid");
  if (promisedThing(s, give, get) !== undefined) refuse("promised");
  if (give.cash > from.cash - promisedCash(s, from.id)) refuse("offer_invalid");
  if (!bundleValid(s, from, give) || !bundleValid(s, to, get)) refuse("offer_invalid");
  const mortgaged = [...give.properties, ...get.properties].filter((i) => s.properties[i]!.mortgaged);
  const o: TradeOffer = { id: s.nextOfferId++, from: from.id, to: to.id, give, get, mortgaged, turnsLeft: inGamePlayers(s).length };
  s.offers.push(o);
  s.closedOffers = s.closedOffers.filter((c) => !samePair(c, o));
  events.push({ type: "offerOpened", from: from.id, to: to.id });
}

/** What a player has already promised to pay in agreed trades, with the bank's fee for mortgaged places they get. */
export function promisedCash(s: Pick<GameState, "agreed" | "properties">, id: SeatId, except?: number): number {
  return (s.agreed ?? [])
    .filter((o) => o.id !== except && (o.from === id || o.to === id))
    .reduce((n, o) => {
      const [pays, gets] = o.from === id ? [o.give, o.get] : [o.get, o.give];
      return n + pays.cash + gets.properties.filter((i) => s.properties[i]!.mortgaged).reduce((t, i) => t + transferFee(i), 0);
    }, 0);
}

/** The first place or release card in these bundles that is part of an agreed trade, if any. */
function promisedThing(s: GameState, ...bundles: Bundle[]): { square: number | null; holder: SeatId } | undefined {
  for (const o of s.agreed ?? [])
    for (const [holder, b] of [[o.from, o.give], [o.to, o.get]] as const) {
      const square = b.properties.find((i) => bundles.some((x) => x.properties.includes(i)));
      if (square !== undefined) return { square, holder };
      if (b.releaseCards.some((c) => bundles.some((x) => x.releaseCards.includes(c)))) return { square: null, holder };
    }
  return undefined;
}

/** Two waiting players agreed: it happens when the turn ends, and nothing in it can be promised again. */
function agreeOffer(s: GameState, o: TradeOffer, events: GameEvent[]): void {
  if (!tradeCash(s, o)) {
    closeOffer(s, o, "failed", "failed", events);
    return;
  }
  s.offers = s.offers.filter((x) => x.id !== o.id);
  (s.agreed ??= []).push(o);
  events.push({ type: "offerClosed", from: o.from, to: o.to, outcome: "agreed" });
  for (const x of [...s.offers]) {
    const taken = promisedThing(s, x.give, x.get);
    if (taken) closeOffer(s, x, "closed", "promised", events, taken.square, taken.holder);
  }
}

/** Makes the trades waiting players agreed on, in the order they agreed. Returns how many went through. */
/** Every colour one player has all of, with its owner. */
function wholeColours(s: GameState): Set<string> {
  const out = new Set<string>();
  for (const { id } of C.sets) {
    const owners = new Set(C.squares.filter((q) => q.kind === "district" && q.set === id).map((q) => s.properties[q.index]!.owner));
    const [owner] = owners;
    if (owners.size === 1 && owner) out.add(`${owner}:${id}`);
  }
  return out;
}

function settleAgreed(s: GameState, events: GameEvent[]): number {
  let made = 0;
  for (const o of [...(s.agreed ?? [])]) {
    s.agreed = s.agreed!.filter((x) => x.id !== o.id);
    const before = events.length;
    // In the order they were agreed: when someone is short by now, the first ones still happen.
    // Only a player on turn can owe a forced move, so no dice are needed here.
    executeOffer(s, o, events, () => 0, false);
    if (events.slice(before).some((e) => e.type === "traded")) made++;
  }
  return made;
}

/** What both players have left after a trade and the bank's fees, or null when it can't go through. */
function tradeCash(s: GameState, o: TradeOffer, promises = true): { aCash: number; bCash: number; aFee: number; bFee: number } | null {
  const a = player(s, o.from);
  const b = player(s, o.to);
  const feeFor = (props: number[]) => props.filter((i) => s.properties[i]!.mortgaged).reduce((t, i) => t + transferFee(i), 0);
  const aFee = feeFor(o.get.properties);
  const bFee = feeFor(o.give.properties);
  const aCash = a.cash - o.give.cash + o.get.cash - aFee;
  const bCash = b.cash - o.get.cash + o.give.cash - bFee;
  const ok = a.inGame && b.inGame && bundleValid(s, a, o.give) && bundleValid(s, b, o.get);
  // Rent money already raised can't be traded away. It closes like any trade that can't go through, so the other player learns nothing.
  const dodges = (p: Player, left: number) => canPayRent(p) && !canPayRent(p, left);
  // Cash promised in another trade can't be spent on this one.
  const short = (p: Player, left: number, pays: number) => left < 0 || (promises && pays > 0 && left < promisedCash(s, p.id, o.id));
  if (!ok || short(a, aCash, o.give.cash + aFee) || short(b, bCash, o.get.cash + bFee) || dodges(a, aCash) || dodges(b, bCash)) return null;
  return { aCash, bCash, aFee, bFee };
}

function executeOffer(s: GameState, o: TradeOffer, events: GameEvent[], random: () => number, promises = true): void {
  const a = player(s, o.from);
  const b = player(s, o.to);
  const cash = tradeCash(s, o, promises);
  if (!cash) {
    closeOffer(s, o, "failed", "failed", events);
    return;
  }
  const { aFee, bFee } = cash;
  for (const i of o.give.properties) s.properties[i]!.owner = b.id;
  for (const i of o.get.properties) s.properties[i]!.owner = a.id;
  a.cash = cash.aCash;
  b.cash = cash.bCash;
  a.releaseCards = a.releaseCards.filter((c) => !o.give.releaseCards.includes(c)).concat(o.get.releaseCards);
  b.releaseCards = b.releaseCards.filter((c) => !o.get.releaseCards.includes(c)).concat(o.give.releaseCards);
  s.offers = s.offers.filter((x) => x.id !== o.id);
  events.push({
    type: "traded",
    a: a.id,
    b: b.id,
    aGave: { properties: o.give.properties, releaseCards: o.give.releaseCards.length, cash: o.give.cash > 0 },
    bGave: { properties: o.get.properties, releaseCards: o.get.releaseCards.length, cash: o.get.cash > 0 },
  });
  if (aFee > 0) events.push({ type: "paidBank", player: a.id, amount: aFee, reason: "tradeFee" });
  if (bFee > 0) events.push({ type: "paidBank", player: b.id, amount: bFee, reason: "tradeFee" });
  settleDebtIfCovered(s, a, events, random);
  settleDebtIfCovered(s, b, events, random);
}

// ---------------------------------------------------------------- saved games

/**
 * Brings a state saved by an older version up to date. Debt used to live on the turn (only the
 * current player could owe money); it now lives on the player. There used to be one open offer; now there is a list.
 */
export function upgradeState(state: GameState): GameState {
  const s = state as GameState & { turn: (GameState["turn"] & { debt?: Player["debt"] }) | null; offer?: Omit<TradeOffer, "mortgaged"> | null };
  for (const p of s.players) {
    if (p.debt === undefined) p.debt = null;
    if (p.outOrder === undefined) p.outOrder = null;
    if (p.outDetail === undefined) p.outDetail = null;
  }
  // Only one offer could be open at a time before.
  if (s.offers === undefined) {
    const o = s.offer ?? null;
    s.offers = o ? [{ ...o, turnsLeft: s.order.length, mortgaged: [...o.give.properties, ...o.get.properties].filter((i) => s.properties[i]?.mortgaged) }] : [];
    delete s.offer;
  }
  if (s.closedOffers === undefined) s.closedOffers = [];
  // Offers used to close when the turn ended; now they stay for a round, and waiting players can agree on trades.
  for (const o of s.offers) o.turnsLeft ??= inGamePlayers(s).length;
  if (s.agreed === undefined) s.agreed = [];
  // Games from before players could plan while they wait.
  if (s.plans === undefined) s.plans = [];
  if (s.missedPlans === undefined) s.missedPlans = [];
  // Games from before there were auctions carry on without them.
  if (s.settings.auctions === undefined) s.settings.auctions = false;
  if (s.auction === undefined) s.auction = null;
  if (s.turn && "debt" in s.turn) {
    const old = s.turn.debt ?? null;
    delete s.turn.debt;
    const p = s.players.find((x) => x.id === s.turn!.player);
    if (old && p && !p.debt) p.debt = { ...old, for: old.for ?? (old.creditor === "bank" ? "tax" : "rent") };
  }
  if ((s.board ?? 1) < BOARD) moveToBoard(s);
  return s;
}

/**
 * Where each square of the first board (36 squares, numbered from Kilometer Zero) is now: the same named place,
 * and for Tsismis and Suerte the card square beside the same neighbour.
 */
const FROM_36: readonly number[] = [
  0, 1, 3, 2, 4, 5, 6, 11, 12, // Kilometer Zero, Tondo, Tsismis, Paco, Pandacan, Barangay Clearance Fee, LRT-1 Carriedo, Sampaloc, Santa Mesa
  10, 14, 9, 16, 17, 18, 19, 21, 22, // Presinto, Quiapo, Kuryente Co-op, Binondo, Intramuros, Suerte, Ermita, Malate, Pasay
  20, 23, 29, 25, 26, 13, 28, 31, 27, // Luneta Rest Stop, Cubao, Tsismis, Eastwood, Kapitolyo, LRT-2 Recto, Ortigas, Rockwell, Tubig Works
  30, 32, 33, 34, 35, 36, 37, 38, 39, // Huli Ka!, Greenhills, Alabang, Suerte, Salcedo Village, MRT-3 Ayala, Traffic Fine, Bonifacio Global City, Forbes Park
];

/** Moves a game saved on the 36-square board to this one, place by place. Places that are new start unowned. */
function moveToBoard(s: GameState): void {
  const to = (i: number) => FROM_36[i] ?? i;
  const properties = createGame(0).properties;
  for (const [i, prop] of Object.entries(s.properties)) properties[to(Number(i))] = prop;
  s.properties = properties;
  for (const p of s.players) {
    p.position = to(p.position);
    if (p.debt?.square !== undefined) p.debt.square = to(p.debt.square);
    if (p.outDetail) {
      p.outDetail.properties = p.outDetail.properties.map(to);
      if (p.outDetail.owed?.square !== undefined) p.outDetail.owed.square = to(p.outDetail.owed.square);
    }
  }
  if (s.turn && s.turn.pendingBuy !== null) s.turn.pendingBuy = to(s.turn.pendingBuy);
  for (const o of [...s.offers, ...s.closedOffers]) {
    o.give.properties = o.give.properties.map(to);
    o.get.properties = o.get.properties.map(to);
  }
  for (const o of s.offers) o.mortgaged = o.mortgaged.map(to);
  for (const o of s.closedOffers) if (o.square !== null) o.square = to(o.square);
  s.board = BOARD;
}

// ---------------------------------------------------------------- reducer

const LOBBY_ACTIONS = new Set(["join", "setSettings", "rename", "changeMe", "kick", "start", "leave", "handHost", "connect", "disconnect", "tick"]);
/** What can happen while a place is being auctioned. Everything else waits, so no cash changes under a bid. */
const AUCTION_ACTIONS = new Set(["bid", "passAuction", "skipAuctions", "leave", "kick", "remove", "pause", "resume", "handHost", "newGame", "connect", "disconnect", "tick"]);
const ALWAYS_ALLOWED = new Set(["connect", "disconnect", "tick"]);
const ALLOWED_WHILE_PAUSED = new Set(["resume", "handHost", "newGame", "connect", "disconnect", "tick"]);

export function apply(state: GameState, action: Action, ctx: Context): Result {
  const s = clone(state);
  const events: GameEvent[] = [];
  try {
    if (!action || typeof action !== "object" || typeof action.type !== "string") refuse("unknown_action");
    const type = action.type;
    if (!HANDLERS[type]) refuse("unknown_action");
    if (SYSTEM_ACTIONS.has(type) && ctx.actor !== null) refuse("not_allowed");
    // The board may close the game for a new one; it acts as the system, not as a seat.
    const boardClosing = type === "newGame" && ctx.actor === null;
    if (!SYSTEM_ACTIONS.has(type) && !boardClosing) {
      const actor = player(s, ctx.actor);
      if (s.phase === "playing" && !actor.inGame) refuse("not_allowed");
    }
    if (s.phase === "ended" && !ALWAYS_ALLOWED.has(type)) refuse("game_over");
    if (s.phase === "lobby" && !LOBBY_ACTIONS.has(type)) refuse("wrong_phase");
    advanceClocks(s, ctx.now, events, ctx.random);
    if (s.phase === "ended" && !ALWAYS_ALLOWED.has(type)) refuse("game_over");
    if (s.paused && !ALLOWED_WHILE_PAUSED.has(type)) refuse("paused");
    if (s.auction && !AUCTION_ACTIONS.has(type)) refuse("auction_running");
    (HANDLERS[type] as Handler<typeof action>)(s, action, ctx, events);
    // Someone leaving or being removed can finish the opening roll.
    if (s.opening) settleOpening(s, events);
    settleAuction(s, events, ctx.random);
    // Money can also come from someone else's move, or the next debt in line may already be covered.
    for (const p of s.players) while (s.phase === "playing" && !s.auction && p.inGame && p.debt && p.debt.for !== "rent" && p.cash >= p.debt.amount) payDebtNow(s, p, events, ctx.random);
    if (s.phase === "playing") closeImpossibleOffers(s, events);
    return { ok: true, state: s, events };
  } catch (e) {
    if (e instanceof Refusal) return { ok: false, reason: e.reason };
    throw e;
  }
}

type Handler<A extends Action> = (s: GameState, a: A, ctx: Context, events: GameEvent[]) => void;
type Handlers = { [K in Action["type"]]: Handler<Extract<Action, { type: K }>> };

function requireTurn(s: GameState, ctx: Context): Player {
  if (s.phase !== "playing" || !s.turn) refuse("wrong_phase");
  if (s.turn.player !== ctx.actor) refuse("not_your_turn");
  return current(s);
}

function requireConfirmed(a: { confirmed?: boolean }): void {
  if (a.confirmed !== true) refuse("needs_confirmation");
}

function requireNoDebt(s: GameState): void {
  if (s.turn && current(s).debt) refuse("in_debt");
}

/** The acting player, on their own turn or while they are settling a debt off-turn. */
function requireTurnOrDebt(s: GameState, ctx: Context): Player {
  if (s.phase !== "playing") refuse("wrong_phase");
  const p = findPlayer(s, ctx.actor);
  if (p && p.inGame && p.debt && s.turn?.player !== p.id) return p;
  return requireTurn(s, ctx);
}

const HANDLERS: Handlers = {
  // ---- lobby
  join(s, a, _ctx, events) {
    if (s.phase !== "lobby") refuse("wrong_phase");
    if (typeof a.seat !== "string" || !a.seat) refuse("not_allowed");
    if (findPlayer(s, a.seat)) refuse("already_seated");
    if (s.players.length >= MAX_PLAYERS) refuse("room_full");
    const nickname = validNickname(a.nickname);
    if (!nickname) refuse("nickname_invalid");
    if (nicknameTaken(s, nickname)) refuse("nickname_taken");
    if (!C.tokens.some((t) => t.id === a.token)) refuse("token_invalid");
    if (s.players.some((p) => p.token === a.token)) refuse("token_taken");
    const joinOrder = s.players.reduce((m, p) => Math.max(m, p.joinOrder + 1), 0);
    s.players.push({
      id: a.seat,
      nickname,
      token: a.token,
      joinOrder,
      cash: 0,
      position: 0,
      inGame: true,
      outReason: null,
      outOrder: null,
      outDetail: null,
      debt: null,
      detention: null,
      releaseCards: [],
      connected: true,
      disconnectedAt: null,
      autoPlayedTurns: 0,
    });
    events.push({ type: "joined", player: a.seat });
    if (!s.host) setHost(s, a.seat, events);
  },
  setSettings(s, a, ctx, events) {
    requireHost(s, ctx);
    if (s.phase !== "lobby") refuse("wrong_phase");
    const next = { ...s.settings };
    if (a.turnSeconds !== undefined) {
      const v = a.turnSeconds;
      if (!Number.isInteger(v) || (v !== 0 && (v < TURN_SECONDS_MIN || v > TURN_SECONDS_MAX))) refuse("invalid_setting");
      next.turnSeconds = v;
    }
    if (a.timeLimitMinutes !== undefined) {
      if (!(TIME_LIMIT_OPTIONS as readonly number[]).includes(a.timeLimitMinutes)) refuse("invalid_setting");
      next.timeLimitMinutes = a.timeLimitMinutes;
    }
    if (a.auctions !== undefined) {
      if (typeof a.auctions !== "boolean") refuse("invalid_setting");
      next.auctions = a.auctions;
    }
    s.settings = next;
    events.push({ type: "settingsChanged", settings: next });
  },
  rename(s, a, ctx, events) {
    requireHost(s, ctx);
    if (s.phase !== "lobby") refuse("wrong_phase");
    const target = player(s, a.seat);
    const nickname = validNickname(a.nickname);
    if (!nickname) refuse("nickname_invalid");
    if (nicknameTaken(s, nickname, target.id)) refuse("nickname_taken");
    target.nickname = nickname;
    events.push({ type: "renamed", player: target.id, nickname });
  },
  changeMe(s, a, ctx, events) {
    if (s.phase !== "lobby") refuse("wrong_phase");
    const me = player(s, ctx.actor);
    const nickname = validNickname(a.nickname);
    if (!nickname) refuse("nickname_invalid");
    if (nicknameTaken(s, nickname, me.id)) refuse("nickname_taken");
    if (!C.tokens.some((t) => t.id === a.token)) refuse("token_invalid");
    if (s.players.some((p) => p.id !== me.id && p.token === a.token)) refuse("token_taken");
    me.token = a.token;
    if (me.nickname === nickname) return;
    me.nickname = nickname;
    events.push({ type: "renamed", player: me.id, nickname });
  },
  kick(s, a, ctx, events) {
    const host = requireHost(s, ctx);
    const target = player(s, a.seat);
    if (target.id === host.id) refuse("not_allowed");
    if (s.phase === "lobby") {
      s.players = s.players.filter((p) => p.id !== target.id);
      events.push({ type: "kicked", player: target.id });
      return;
    }
    requireConfirmed(a);
    if (!target.inGame) refuse("unknown_player");
    if (!target.connected) refuse("player_not_connected");
    if (target.autoPlayedTurns < KICK_AFTER_AUTO_TURNS) refuse("kick_not_allowed");
    events.push({ type: "kicked", player: target.id });
    goOut(s, target, "removed", "bank", events);
  },
  start(s, _a, ctx, events) {
    requireHost(s, ctx);
    if (s.phase !== "lobby") refuse("wrong_phase");
    if (s.players.length < MIN_PLAYERS) refuse("not_enough_players");
    // Joining keeps a room to six. A lobby saved before the limit was six may still start with more.
    // Join order until the opening roll settles who goes first.
    const order = [...s.players].sort((a, b) => a.joinOrder - b.joinOrder).map((p) => p.id);
    s.order = order;
    s.openingRolls = [];
    s.opening = { groups: [order], round: 1, rolled: {} };
    for (const p of s.players) {
      p.cash = C.startingCash;
      p.position = 0;
    }
    shuffle(s.decks.tsismis, ctx.random);
    shuffle(s.decks.suerte, ctx.random);
    s.phase = "playing";
    s.clocks.gameRemainingMs = s.settings.timeLimitMinutes > 0 ? s.settings.timeLimitMinutes * 60_000 : null;
    s.clocks.lastSeenAt = ctx.now;
    events.push({ type: "openingBegan" });
  },
  newGame(s, a, ctx, events) {
    if (s.phase !== "playing") refuse("wrong_phase");
    if (ctx.actor !== null) {
      requireHost(s, ctx);
      requireConfirmed(a);
    }
    s.closedBy = ctx.actor ?? "board";
    s.phase = "ended";
    s.turn = null;
    s.auction = null;
    s.offers = [];
    s.agreed = [];
    s.plans = [];
    s.missedPlans = [];
    s.closedOffers = [];
    s.opening = null;
    s.paused = false;
    s.winners = [];
    s.endReason = "newGame";
    s.clocks.turnRemainingMs = null;
    events.push({ type: "ended", winners: [], reason: "newGame", by: s.closedBy });
  },
  rollForRest(s, a, ctx, events) {
    requireHost(s, ctx);
    if (!s.opening) refuse("wrong_phase");
    requireConfirmed(a);
    for (const id of openingWaiting(s)) openingRoll(s, id, true, events, ctx.random);
    settleOpening(s, events);
  },

  // ---- turn
  roll(s, _a, ctx, events) {
    if (s.opening) {
      if (!openingWaiting(s).includes(ctx.actor!)) refuse(openingNeeds(s, ctx.actor!) ? "already_rolled" : "not_your_turn");
      openingRoll(s, ctx.actor!, false, events, ctx.random);
      settleOpening(s, events);
      return;
    }
    const t = s.turn;
    requireTurn(s, ctx);
    requireNoDebt(s);
    if (t!.pendingBuy !== null) refuse("pending_purchase");
    if (!t!.rollOwed) refuse("already_rolled");
    doRoll(s, events, ctx.random);
  },
  buy(s, a, ctx, events) {
    const p = requireTurn(s, ctx);
    const t = s.turn!;
    if (t.pendingBuy === null) refuse("nothing_to_buy");
    requireConfirmed(a);
    const sq = ownable(t.pendingBuy);
    if (p.cash < sq.price) refuse("not_enough_cash");
    p.cash -= sq.price;
    s.properties[sq.index]!.owner = p.id;
    t.pendingBuy = null;
    events.push({ type: "bought", player: p.id, square: sq.index, price: sq.price });
  },
  decline(s, _a, ctx, events) {
    requireTurn(s, ctx);
    const t = s.turn!;
    if (t.pendingBuy === null) refuse("nothing_to_buy");
    declineBuy(s, "carryOn", events);
  },
  endTurn(s, _a, ctx, events) {
    requireTurn(s, ctx);
    const t = s.turn!;
    requireNoDebt(s);
    if (t.pendingBuy !== null) refuse("pending_purchase");
    if (t.rollOwed) refuse("roll_owed");
    finishTurn(s, events);
  },
  payRelease(s, _a, ctx, events) {
    const p = requireTurn(s, ctx);
    if (p.detention === null) refuse("not_detained");
    if (s.turn!.rolled) refuse("already_rolled");
    if (p.cash < C.releaseFee) refuse("not_enough_cash");
    p.cash -= C.releaseFee;
    p.detention = null;
    events.push({ type: "paidBank", player: p.id, amount: C.releaseFee, reason: "releaseFee" });
    events.push({ type: "released", player: p.id, how: "fee" });
  },
  useReleaseCard(s, _a, ctx, events) {
    const p = requireTurn(s, ctx);
    if (p.detention === null) refuse("not_detained");
    if (s.turn!.rolled) refuse("already_rolled");
    const id = p.releaseCards.shift();
    if (!id) refuse("no_release_card");
    s.decks[CARDS[id]!.deck].push(id);
    p.detention = null;
    events.push({ type: "released", player: p.id, how: "card" });
  },

  // ---- auction
  bid(s, a, ctx, events) {
    const auction = auctionFor(s, a.square);
    const p = player(s, ctx.actor);
    if (p.debt) refuse("in_debt");
    if (auction.passed.includes(p.id)) refuse("already_passed");
    if (auction.high?.seat === p.id) refuse("highest_bidder");
    if (!Number.isInteger(a.amount) || a.amount <= 0) refuse("bid_invalid");
    if (auction.high && a.amount <= auction.high.amount) refuse("bid_taken");
    if (a.amount < nextBid(auction)) refuse("bid_too_low");
    if (a.amount > p.cash - promisedCash(s, p.id)) refuse("not_enough_cash");
    auction.high = { seat: p.id, amount: a.amount };
    auction.endsInMs = Math.min(auction.totalLeftMs, Math.max(auction.endsInMs, AUCTION_BID_MS));
    events.push({ type: "bid", player: p.id, square: auction.square, amount: a.amount });
  },
  passAuction(s, a, ctx, events) {
    const auction = auctionFor(s, a.square);
    const p = player(s, ctx.actor);
    if (p.debt) refuse("in_debt");
    if (auction.passed.includes(p.id)) refuse("already_passed");
    if (auction.high?.seat === p.id) refuse("highest_bidder");
    auction.passed.push(p.id);
    events.push({ type: "auctionPassed", player: p.id, square: auction.square });
  },
  skipAuctions(s, a, ctx, events) {
    requireHost(s, ctx);
    if (!s.auction?.queue.length) refuse("nothing_to_skip");
    requireConfirmed(a);
    events.push({ type: "auctionsSkipped", left: s.auction.queue.length });
    s.auction.queue = [];
    s.auction.of = s.auction.number;
  },

  // ---- property
  build(s, a, ctx, events) {
    manage(s, requireTurn(s, ctx), "build", a.square, events, ctx.random, () => requireConfirmed(a));
  },
  sellBuilding(s, a, ctx, events) {
    manage(s, requireTurnOrDebt(s, ctx), "sellBuilding", a.square, events, ctx.random);
  },
  mortgage(s, a, ctx, events) {
    manage(s, requireTurnOrDebt(s, ctx), "mortgage", a.square, events, ctx.random, () => requireConfirmed(a));
  },
  liftMortgage(s, a, ctx, events) {
    manage(s, requireTurn(s, ctx), "liftMortgage", a.square, events, ctx.random);
  },
  plan(s, a, ctx) {
    if (s.phase !== "playing" || !s.turn) refuse("wrong_phase");
    const p = player(s, ctx.actor);
    if (s.turn.player === p.id) refuse("your_turn");
    if (p.debt) refuse("in_debt");
    if (!Object.hasOwn(UNDOES, a.kind)) refuse("not_allowed");
    checkPlan(s, p, a.kind, a.square);
    if (a.kind === "build" || a.kind === "mortgage") requireConfirmed(a);
    s.nextPlanId = (s.nextPlanId ?? 0) + 1;
    (s.plans ??= []).push({ id: s.nextPlanId, player: p.id, kind: a.kind, square: a.square });
  },
  takeBackPlan(s, a, ctx) {
    const mine = (s.plans ?? []).find((x) => x.id === a.plan && x.player === ctx.actor);
    if (!mine) refuse("no_plan");
    s.plans = s.plans!.filter((x) => x !== mine);
  },

  // ---- trade
  offer(s, a, ctx, events) {
    if (s.phase !== "playing") refuse("wrong_phase");
    openOffer(s, ctx.actor!, a.to, a.give, a.get, events);
  },
  acceptOffer(s, a, ctx, events) {
    const o = findOffer(s, a.offer, ctx.actor, "to");
    requireConfirmed(a);
    // With the player on turn it happens at once: they may need it to pay rent or to build.
    if (s.turn?.player === o.from || s.turn?.player === o.to) executeOffer(s, o, events, ctx.random);
    else agreeOffer(s, o, events);
  },
  declineOffer(s, a, ctx, events) {
    closeOffer(s, findOffer(s, a.offer, ctx.actor, "to"), "declined", "declined", events);
  },
  counterOffer(s, a, ctx, events) {
    const original = findOffer(s, a.offer, ctx.actor, "to");
    s.offers = s.offers.filter((x) => x.id !== original.id);
    openOffer(s, original.to, original.from, a.give, a.get, events);
    events.splice(events.length - 1, 0, { type: "offerClosed", from: original.from, to: original.to, outcome: "countered" });
  },
  withdrawOffer(s, a, ctx, events) {
    closeOffer(s, findOffer(s, a.offer, ctx.actor, "from"), "withdrawn", "withdrawn", events);
  },

  // ---- end
  payDebt(s, _a, ctx, events) {
    const p = requireTurnOrDebt(s, ctx);
    if (!p.debt) refuse("not_in_debt");
    if (p.cash < p.debt.amount) refuse("not_enough_cash");
    payDebtNow(s, p, events, ctx.random);
  },
  raiseForMe(s, _a, ctx, events) {
    const p = requireTurnOrDebt(s, ctx);
    if (!p.debt) refuse("not_in_debt");
    // Never a surprise bankruptcy: only when selling and mortgaging covers what is owed.
    if (!raisePlan(s.properties, p.id, p.cash, p.debt.amount).covers) refuse("not_enough_to_raise");
    liquidate(s, p, events);
    payDebtNow(s, p, events, ctx.random);
  },
  declareBankruptcy(s, a, ctx, events) {
    const p = requireTurnOrDebt(s, ctx);
    const debt = p.debt;
    if (!debt) refuse("not_in_debt");
    if (canPayRent(p)) refuse("can_pay");
    requireConfirmed(a);
    goOut(s, p, "bankrupt", debt.creditor, events);
  },

  // ---- session / host
  leave(s, a, ctx, events) {
    const p = player(s, ctx.actor);
    requireConfirmed(a);
    if (s.phase === "lobby") {
      handOffHost(s, p.id, events);
      s.players = s.players.filter((x) => x.id !== p.id);
      events.push({ type: "out", player: p.id, reason: "left", creditor: null, properties: [], owed: null });
      return;
    }
    handOffHost(s, p.id, events);
    goOut(s, p, "left", "bank", events);
  },
  pause(s, _a, ctx, events) {
    requireHost(s, ctx);
    if (s.phase !== "playing") refuse("wrong_phase");
    if (s.paused) refuse("paused");
    s.paused = true;
    events.push({ type: "paused" });
  },
  resume(s, _a, ctx, events) {
    requireHost(s, ctx);
    if (!s.paused) refuse("not_allowed");
    s.paused = false;
    s.clocks.lastSeenAt = ctx.now;
    events.push({ type: "resumed" });
  },
  skipTurn(s, _a, ctx, events) {
    requireHost(s, ctx);
    if (s.phase !== "playing" || !s.turn) refuse("wrong_phase");
    if (current(s).connected) refuse("not_waiting");
    autoFinishTurn(s, "host", events, ctx.random);
  },
  remove(s, a, ctx, events) {
    const host = requireHost(s, ctx);
    if (s.phase !== "playing") refuse("wrong_phase");
    const target = player(s, a.seat);
    if (target.id === host.id || !target.inGame) refuse("not_allowed");
    if (target.connected) refuse("player_connected");
    requireConfirmed(a);
    goOut(s, target, "removed", "bank", events);
  },
  handHost(s, a, ctx, events) {
    const host = requireHost(s, ctx);
    const target = player(s, a.seat);
    if (target.id === host.id || !target.inGame) refuse("not_allowed");
    // A host who is not there could not resume, skip or start anything.
    if (!target.connected) refuse("player_offline");
    setHost(s, target.id, events);
  },

  // ---- system
  connect(s, a, ctx, events) {
    const p = player(s, a.seat);
    if (p.connected) return;
    p.connected = true;
    p.disconnectedAt = null;
    s.clocks.lastSeenAt = Math.max(s.clocks.lastSeenAt, ctx.now);
    events.push({ type: "connected", player: p.id });
  },
  disconnect(s, a, ctx, events) {
    const p = player(s, a.seat);
    if (!p.connected) return;
    p.connected = false;
    p.disconnectedAt = ctx.now;
    events.push({ type: "disconnected", player: p.id });
    if (s.phase === "playing" && s.turn?.player === p.id) events.push({ type: "waiting", player: p.id });
  },
  tick() {
    // Clocks were advanced before dispatch.
  },
};

/** Rounds of re-rolls for a tie before tied players keep the order they joined in. */
const MAX_ORDER_ROUNDS = 5;

/** True if this player is in a group that still has to settle its places. */
function openingNeeds(s: GameState, id: SeatId): boolean {
  return !!s.opening?.groups.some((g) => g.length > 1 && g.includes(id));
}

/** Players who still have to roll in this round of the opening roll. */
export function openingWaiting(s: GameState): SeatId[] {
  const o = s.opening;
  if (!o) return [];
  return o.groups.filter((g) => g.length > 1).flat().filter((id) => !o.rolled[id] && findPlayer(s, id)?.inGame);
}

function openingRoll(s: GameState, id: SeatId, auto: boolean, events: GameEvent[], random: () => number): void {
  const o = s.opening!;
  const dice = rollDice(random);
  o.rolled[id] = dice;
  (s.openingRolls ??= []).push({ player: id, dice, round: o.round });
  events.push({ type: "openingRolled", player: id, dice: [...dice], round: o.round, auto });
}

/** Once everyone in a tie has rolled, splits the ties by total; when no ties are left (or after the last round), play starts. */
function settleOpening(s: GameState, events: GameEvent[]): void {
  const o = s.opening;
  if (!o || s.phase !== "playing") return;
  o.groups = o.groups.map((g) => g.filter((id) => findPlayer(s, id)?.inGame)).filter((g) => g.length > 0);
  if (openingWaiting(s).length > 0) return;
  const total = (id: SeatId) => o.rolled[id]![0] + o.rolled[id]![1];
  o.groups = o.groups.flatMap((g) => {
    if (g.length < 2) return [g];
    const totals = [...new Set(g.map(total))].sort((a, b) => b - a);
    return totals.map((t) => g.filter((id) => total(id) === t));
  });
  const ties = o.groups.filter((g) => g.length > 1);
  if (ties.length && o.round < MAX_ORDER_ROUNDS) {
    o.round += 1;
    o.rolled = {};
    for (const g of ties) events.push({ type: "openingTied", players: [...g], round: o.round });
    return;
  }
  // Out-of-game players keep no place; still-tied players keep their join order.
  const order = o.groups.flat();
  const out = s.order.filter((id) => !order.includes(id));
  s.order = [...order, ...out];
  s.opening = null;
  events.push({ type: "started", order: [...order], rolls: (s.openingRolls ?? []).map((r) => ({ ...r, dice: [...r.dice] as [number, number] })) });
  startTurn(s, order[0]!, events);
}

/**
 * Everyone rolls two dice; the highest total goes first, then the next highest, and so on.
 * Players who tie roll again among themselves to settle their places. Used by simulations and tests.
 */
export function rollForOrder(players: SeatId[], random: () => number): { order: SeatId[]; rolls: OpeningRoll[] } {
  const rolls: OpeningRoll[] = [];
  const settle = (group: SeatId[], round: number): SeatId[] => {
    if (group.length < 2 || round > MAX_ORDER_ROUNDS) return group;
    const totals = new Map<SeatId, number>();
    for (const id of group) {
      const dice = rollDice(random);
      rolls.push({ player: id, dice, round });
      totals.set(id, dice[0] + dice[1]);
    }
    const byTotal = [...new Set(totals.values())].sort((a, b) => b - a);
    return byTotal.flatMap((t) => settle(group.filter((id) => totals.get(id) === t), round + 1));
  };
  return { order: settle(players, 1), rolls };
}

function shuffle<T>(arr: T[], random: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
}

export { C as content };
