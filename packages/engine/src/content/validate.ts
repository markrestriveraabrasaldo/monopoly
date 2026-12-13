import type { GameContent } from "./types";

const EFFECT_TYPES = new Set(["gain", "pay", "moveTo", "moveBy", "nearestTransit", "goToDetention", "releaseCard", "repairs"]);

/** Returns a list of problems; an empty list means the content is usable. */
export function validateContent(c: GameContent): string[] {
  const problems: string[] = [];
  if (c.squares.length !== 36) problems.push(`expected 36 squares, got ${c.squares.length}`);
  c.squares.forEach((sq, i) => {
    if (sq.index !== i) problems.push(`square ${i} has index ${sq.index}`);
  });
  const count = (k: string) => c.squares.filter((s) => s.kind === k).length;
  const expected: Record<string, number> = { start: 1, detention: 1, rest: 1, goToDetention: 1, district: 21, transit: 3, utility: 2, tax: 2, card: 4 };
  for (const [k, n] of Object.entries(expected)) if (count(k) !== n) problems.push(`expected ${n} ${k} squares, got ${count(k)}`);
  for (const [i, k] of [[0, "start"], [9, "detention"], [18, "rest"], [27, "goToDetention"]] as const) {
    if (c.squares[i]?.kind !== k) problems.push(`square ${i} must be ${k}`);
  }
  for (const set of c.sets) {
    const members = c.squares.filter((s) => s.kind === "district" && s.set === set.id);
    if (members.length !== 3) problems.push(`set ${set.id} has ${members.length} districts, expected 3`);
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
