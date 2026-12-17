import { isOwnable, manilaContent as C, type GameState } from "@mte/engine";

/** Changes a copy of the game, or throws in plain words and leaves it as it was. */
export type Edit = (s: GameState) => void;

const player = (s: GameState, id: string) => {
  const p = s.players.find((x) => x.id === id && x.inGame);
  if (!p) throw new Error("that player is not in the game");
  return p;
};

export const setCash = (id: string, amount: number): Edit => (s) => {
  if (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000) throw new Error("cash must be a whole number from 0 to 10,000,000");
  player(s, id).cash = amount;
};

export const setPlace = (square: number, owner: string | null, level: number, mortgaged: boolean): Edit => (s) => {
  const sq = C.squares[square];
  if (!sq || !isOwnable(sq)) throw new Error("nobody can own that place");
  if (!Number.isInteger(level) || level < 0 || level > 5) throw new Error("houses go from 0 to 4, and 5 is a tower");
  if (level > 0 && sq.kind !== "district") throw new Error("houses can't stand there");
  if (level > 0 && mortgaged) throw new Error("a mortgaged place can't have houses");
  if (owner !== null) player(s, owner);
  s.properties[square] = { owner, level: owner ? level : 0, mortgaged: owner ? mortgaged : false };
};

export const setPosition = (id: string, square: number): Edit => (s) => {
  if (!C.squares[square]) throw new Error("that place is not on the board");
  const p = player(s, id);
  p.position = square;
  p.detention = null;
};

export const setTurn = (id: string): Edit => (s) => {
  if (s.phase !== "playing" || !s.turn || s.opening) throw new Error("no turn is being played");
  if (s.auction) throw new Error("wait until the auction is over");
  if (s.players.some((p) => p.debt)) throw new Error("someone still owes money");
  player(s, id);
  s.turn = { player: id, rolled: false, rollOwed: true, doubles: 0, lastDice: null, pendingBuy: null };
  s.plans = s.plans?.filter((x) => x.player !== id);
};

export const setNextCard = (card: string): Edit => (s) => {
  const deck = Object.values(s.decks).find((d) => d.includes(card));
  if (!deck) throw new Error("that card is not in its pile; a player may be holding it");
  deck.unshift(...deck.splice(deck.indexOf(card), 1));
};

/** The game as it is after a change, or an error. */
export function edited(s: GameState, edit: Edit): GameState {
  const next = structuredClone(s);
  edit(next);
  return next;
}

export function checkFaces(a: number, b: number): [number, number] {
  for (const f of [a, b]) if (!Number.isInteger(f) || f < 1 || f > 6) throw new Error("a die shows 1 to 6");
  return [a, b];
}
