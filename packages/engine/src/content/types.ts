/** Content types: everything themeable lives in data, not in rules code. */

export type ColorSetId = "maroon" | "leaf" | "sky" | "rose" | "mango" | "chili" | "gold" | "navy";
export type DeckId = "tsismis" | "suerte";

export interface ColorSet {
  id: ColorSetId;
  name: string;
  /** Display colour for the flat board. */
  color: string;
  /** Cost of one building level on any district in the set. */
  buildingCost: number;
}

interface SquareBase {
  index: number;
  name: string;
}

export interface DistrictSquare extends SquareBase {
  kind: "district";
  set: ColorSetId;
  price: number;
  mortgageValue: number;
  /** Rent for 0, 1, 2, 3, 4 houses and the top-tier building (6 entries). */
  rent: readonly [number, number, number, number, number, number];
}

export interface TransitSquare extends SquareBase {
  kind: "transit";
  price: number;
  mortgageValue: number;
}

export interface UtilitySquare extends SquareBase {
  kind: "utility";
  price: number;
  mortgageValue: number;
}

export interface TaxSquare extends SquareBase {
  kind: "tax";
  amount: number;
}

export interface CardSquare extends SquareBase {
  kind: "card";
  deck: DeckId;
}

export interface CornerSquare extends SquareBase {
  kind: "start" | "detention" | "rest" | "goToDetention";
}

export type Square =
  | DistrictSquare
  | TransitSquare
  | UtilitySquare
  | TaxSquare
  | CardSquare
  | CornerSquare;

export type OwnableSquare = DistrictSquare | TransitSquare | UtilitySquare;

export type CardEffect =
  | { type: "gain"; amount: number }
  | { type: "pay"; amount: number }
  | { type: "moveTo"; square: number }
  | { type: "moveBy"; steps: number }
  /** `double`: an owner is paid twice the rent. */
  | { type: "nearestTransit"; double?: boolean }
  /** An owner is paid this many times the dice just rolled. */
  | { type: "nearestUtility"; times: number }
  /** Every other player pays the one who drew it, or gets paid by them. */
  | { type: "fromEach"; amount: number }
  | { type: "toEach"; amount: number }
  | { type: "goToDetention" }
  | { type: "releaseCard" }
  | { type: "repairs"; perHouse: number; perTower: number };

export interface Card {
  id: string;
  deck: DeckId;
  text: string;
  effect: CardEffect;
}

export interface Token {
  id: string;
  name: string;
  color: string;
}

export interface GameContent {
  title: string;
  currency: string;
  startingCash: number;
  startPay: number;
  releaseFee: number;
  /** Rent for one, two, three and all four stations owned. */
  transitRent: readonly [number, number, number, number];
  /** Dice multiplier when the owner holds one or both utilities. */
  utilityMultiplier: readonly [number, number];
  sets: readonly ColorSet[];
  squares: readonly Square[];
  decks: Readonly<Record<DeckId, { name: string; cards: readonly Card[] }>>;
  tokens: readonly Token[];
}
