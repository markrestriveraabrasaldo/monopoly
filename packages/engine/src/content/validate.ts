import type { ColorSetId, GameContent } from "./types";

const EFFECT_TYPES = new Set(["gain", "pay", "moveTo", "moveBy", "nearestTransit", "nearestUtility", "fromEach", "toEach", "goToDetention", "releaseCard", "repairs"]);

const SQUARES = 40;
/** Squares on one side, counting the corner it starts with. */
const SIDE = SQUARES / 4;
/** How many places each colour has. */
const SET_SIZE: Record<ColorSetId, number> = { maroon: 2, leaf: 2, sky: 3, rose: 3, mango: 3, chili: 3, gold: 3, navy: 3 };

/** Returns a list of problems; an empty list means the content is usable. */
export function validateContent(c: GameContent): string[] {
  const problems: string[] = [];
  if (c.squares.length !== SQUARES) problems.push(`expected ${SQUARES} squares, got ${c.squares.length}`);
  c.squares.forEach((sq, i) => {
    if (sq.index !== i) problems.push(`square ${i} has index ${sq.index}`);
  });
  const count = (k: string) => c.squares.filter((s) => s.kind === k).length;
  const expected: Record<string, number> = { start: 1, detention: 1, rest: 1, goToDetention: 1, district: 22, transit: 4, utility: 2, tax: 2, card: 6 };
  for (const [k, n] of Object.entries(expected)) if (count(k) !== n) problems.push(`expected ${n} ${k} squares, got ${count(k)}`);
  for (const [i, k] of [[0, "start"], [SIDE, "detention"], [SIDE * 2, "rest"], [SIDE * 3, "goToDetention"]] as const) {
    if (c.squares[i]?.kind !== k) problems.push(`square ${i} must be ${k}`);
  }
  for (const set of c.sets) {
    const members = c.squares.filter((s) => s.kind === "district" && s.set === set.id);
    const size = SET_SIZE[set.id];
    if (members.length !== size) problems.push(`set ${set.id} has ${members.length} districts, expected ${size}`);
    if (new Set(members.map((s) => Math.floor(s.index / SIDE))).size > 1) problems.push(`set ${set.id} is on more than one side of the board`);
    if (!(set.buildingCost > 0)) problems.push(`set ${set.id} needs a building cost`);
  }
  for (const s of c.squares) {
    if (s.kind === "district") {
      if (s.rent.length !== 6 || s.rent.some((r) => !(r > 0))) problems.push(`${s.name} needs a full rent table`);
      for (let i = 1; i < s.rent.length; i++) if (s.rent[i]! <= s.rent[i - 1]!) problems.push(`${s.name} rent must increase with buildings`);
      if (!c.sets.some((x) => x.id === s.set)) problems.push(`${s.name} has unknown set ${s.set}`);
    }
    if ((s.kind === "district" || s.kind === "transit" || s.kind === "utility") && !(s.price > 0 && s.mortgageValue > 0)) {
      problems.push(`${s.name} needs a price and mortgage value`);
    }
  }
  const stations = c.squares.filter((s) => s.kind === "transit");
  if (c.transitRent.length !== stations.length) problems.push(`expected a rent for each of ${stations.length} stations, got ${c.transitRent.length}`);
  if (new Set(stations.map((s) => Math.floor(s.index / SIDE))).size !== 4) problems.push("each side needs one station");
  const names = c.squares.filter((s) => s.kind !== "card").map((s) => s.name);
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  if (dup.length) problems.push(`duplicate square names: ${dup.join(", ")}`);
  const tokenIds = c.tokens.map((t) => t.id);
  if (c.tokens.length < 8) problems.push("need at least 8 tokens");
  if (new Set(tokenIds).size !== tokenIds.length) problems.push("duplicate token ids");
  for (const [deckId, deck] of Object.entries(c.decks)) {
    if (deck.cards.length === 0) problems.push(`deck ${deckId} is empty`);
    for (const card of deck.cards) {
      if (card.deck !== deckId) problems.push(`card ${card.id} is in the wrong deck`);
      if (!EFFECT_TYPES.has(card.effect.type)) problems.push(`card ${card.id} has unknown effect type ${String(card.effect.type)}`);
      if (card.effect.type === "moveTo" && !c.squares[card.effect.square]) problems.push(`card ${card.id} moves to a missing square`);
    }
  }
  const cardIds = Object.values(c.decks).flatMap((d) => d.cards.map((x) => x.id));
  if (new Set(cardIds).size !== cardIds.length) problems.push("duplicate card ids");
  return problems;
}
