import { liftCost, manilaContent as C, transferFee, type Bundle, type PrivateView, type PublicView, type Reason, type SeatId } from "@mte/engine";
import { listNames, money, squareName } from "./format";

/**
 * What a player can do with a place, and why not. The answers follow the engine's own checks in the same order
 * (a test compares the two), so a phone never offers something the server refuses, or greys what it allows.
 */

export type PropertyAction = "build" | "sellBuilding" | "mortgage" | "liftMortgage";

export interface WhyNot {
  /** What the server would answer. */
  code: Reason;
  /** The same, in words, for this place. */
  text: string;
}

/** The squares of a district's colour, or null for a station or a utility. */
export function colourOf(i: number): number[] | null {
  const sq = C.squares[i];
  return sq?.kind === "district" ? C.squares.filter((q) => q.kind === "district" && q.set === sq.set).map((q) => q.index) : null;
}

export function setName(i: number): string | null {
  const sq = C.squares[i];
  return sq?.kind === "district" ? (C.sets.find((s) => s.id === sq.set)?.name ?? null) : null;
}

export function buildingCost(i: number): number {
  const sq = C.squares[i];
  return sq?.kind === "district" ? (C.sets.find((s) => s.id === sq.set)?.buildingCost ?? 0) : 0;
}

export const mortgageValue = (i: number): number => {
  const sq = C.squares[i];
  return sq && "mortgageValue" in sq ? sq.mortgageValue : 0;
};

/** "2 houses", "the tower": never a level. */
export const housesText = (level: number): string => (level >= 5 ? "Tower" : `${level} house${level === 1 ? "" : "s"}`);

const ownsWholeColour = (pub: Pick<PublicView, "properties">, i: number, seat: SeatId | null | undefined): boolean => !!seat && !!colourOf(i)?.every((m) => pub.properties[m]?.owner === seat);

/** Whether this place's owner has houses anywhere in its colour. Such a place can't be mortgaged or traded. */
export function colourHasHouses(pub: Pick<PublicView, "properties">, i: number): boolean {
  const owner = pub.properties[i]?.owner;
  return !!colourOf(i)?.some((m) => (pub.properties[m]?.level ?? 0) > 0 && pub.properties[m]?.owner === owner);
}

/** Why the player can't do this with their own place right now, or null when they can. */
export function whyNot(action: PropertyAction, i: number, pub: PublicView, priv: PrivateView): WhyNot | null {
  const no = (code: Reason, text: string): WhyNot => ({ code, text });
  if (pub.phase !== "playing") return no("wrong_phase", "Not now.");
  if (pub.paused) return no("paused", "The game is paused.");
  if (pub.auction) return no("auction_running", "Wait for the auction to finish first.");
  const prop = pub.properties[i];
  const debt = pub.players.find((p) => p.id === priv.seat)?.debt ?? null;
  const onTurn = pub.turn?.player === priv.seat;
  const raising = action === "sellBuilding" || action === "mortgage";
  if (!onTurn && !(raising && debt)) return no("not_your_turn", debt ? "Pay what you owe first." : "You can do this on your turn.");
  if (!raising && debt) return no("in_debt", "Pay what you owe first.");
  const members = colourOf(i);
  if ((action === "build" || action === "sellBuilding") && !members) return no("not_a_district", "Nothing can be built here.");
  if (!prop || prop.owner !== priv.seat) return no("not_owner", "This is not yours.");
  const level = (m: number) => pub.properties[m]?.level ?? 0;
  switch (action) {
    case "build": {
      if (!ownsWholeColour(pub, i, priv.seat)) return no("incomplete_set", `Get all ${members!.length} ${setName(i)} places first.`);
      const mortgaged = members!.filter((m) => pub.properties[m]!.mortgaged);
      if (mortgaged.length) return no("mortgaged", `Lift the mortgage on ${listNames(mortgaged.map(squareName))} first.`);
      if (prop.level >= 5) return no("max_level", "It already has a tower.");
      const low = members!.filter((m) => level(m) < prop.level);
      if (low.length) return no("uneven_building", `Build evenly: ${listNames(low.map(squareName))} first.`);
      if (priv.cash < buildingCost(i)) return no("not_enough_cash", `You need ${money(buildingCost(i) - priv.cash)} more.`);
      return null;
    }
    case "sellBuilding": {
      if (prop.level === 0) return no("no_building", "There are no houses here.");
      const high = members!.filter((m) => level(m) > prop.level);
      if (high.length) return no("uneven_building", `Sell evenly: ${listNames(high.map(squareName))} first.`);
      return null;
    }
    case "mortgage":
      if (prop.mortgaged) return no("mortgaged", "It is already mortgaged.");
      if (colourHasHouses(pub, i)) return no("set_has_buildings", "Sell the houses in this colour first.");
      return null;
    case "liftMortgage":
      if (!prop.mortgaged) return no("not_mortgaged", "It is not mortgaged.");
      if (priv.cash < liftCost(i)) return no("not_enough_cash", `You need ${money(liftCost(i) - priv.cash)} more.`);
      return null;
  }
}

/** Why this player's place can't be in a trade right now, or null when it can. */
export function whyNoTrade(pub: PublicView, i: number, seat: SeatId, promised: readonly number[] = []): string | null {
  if (pub.properties[i]?.owner !== seat) return `${pub.players.find((p) => p.id === seat)?.nickname ?? "That player"} doesn't own it any more.`;
  if (promised.includes(i)) return "Promised in an agreed trade.";
  return colourHasHouses(pub, i) ? "Houses in this colour must be sold first." : null;
}

export interface PlaceGroup {
  key: string;
  name: string;
  color: string;
  /** Every place of the group, and the ones this player has. */
  all: number[];
  mine: number[];
  /** What this group means for the player right now. */
  says: string;
  whole: boolean;
}

const STATION = "#14378a", UTILITY = "#16a085";

/** A player's own places by colour in board order, then stations, then utilities. */
export function groupsOf(pub: PublicView, seat: SeatId): PlaceGroup[] {
  const has = (i: number) => pub.properties[i]?.owner === seat;
  const colours = C.sets.map((s): PlaceGroup => {
    const all = C.squares.filter((q) => q.kind === "district" && q.set === s.id).map((q) => q.index);
    const mine = all.filter(has);
    const missing = all.filter((i) => !has(i)).map(squareName);
    const whole = missing.length === 0;
    const lift = all.filter((i) => pub.properties[i]?.mortgaged);
    return {
      key: s.id,
      name: s.name,
      color: s.color,
      all,
      mine,
      whole,
      says: !whole
        ? `You need ${listNames(missing)} for double rent and houses.`
        : lift.length
          ? `Complete! Lift the mortgage on ${listNames(lift.map(squareName))} and you can build.`
          : "Complete! Rent is doubled on places without houses, and you can build.",
    };
  });
  const kind = (k: "transit" | "utility", name: string, color: string, more: string): PlaceGroup => {
    const all = C.squares.filter((q) => q.kind === k).map((q) => q.index);
    const mine = all.filter(has);
    return { key: k, name, color, all, mine, whole: mine.length === all.length, says: mine.length === all.length ? `You have them all, so the rent is at its highest.` : more };
  };
  return [...colours, kind("transit", "Stations", STATION, "Each station you add raises the rent of all of them."), kind("utility", "Utilities", UTILITY, "With both, the rent is much higher.")].filter((g) => g.mine.length);
}

// ---------------------------------------------------------------- what a trade does

/** Colours (and nothing else) a player would own in full after these places change hands, and does not own in full now. */
export function coloursCompleted(pub: PublicView, seat: SeatId, gets: readonly number[], gives: readonly number[]): string[] {
  const after = (i: number) => (gets.includes(i) ? true : gives.includes(i) ? false : pub.properties[i]?.owner === seat);
  const ids = new Set(gets.map((i) => C.squares[i]).flatMap((q) => (q?.kind === "district" ? [q.set] : [])));
  return C.sets.filter((s) => ids.has(s.id)).filter((s) => {
    const all = C.squares.filter((q) => q.kind === "district" && q.set === s.id).map((q) => q.index);
    return all.every(after) && !all.every((i) => pub.properties[i]?.owner === seat);
  }).map((s) => s.name);
}

/**
 * Plain facts about a swap, for the player who is about to send or accept it: colours it completes, and the
 * bank's fee for mortgaged places. It never says whether the swap is a good one.
 */
export function tradeFacts(pub: PublicView, me: SeatId, other: SeatId, give: Bundle, get: Bundle): string[] {
  const them = pub.players.find((p) => p.id === other)?.nickname ?? "the other player";
  const facts: string[] = [];
  const mine = coloursCompleted(pub, me, get.properties, give.properties);
  const theirs = coloursCompleted(pub, other, give.properties, get.properties);
  if (mine.length) facts.push(`This completes ${listNames(mine)} for you.`);
  if (theirs.length) facts.push(`This completes ${listNames(theirs)} for ${them}.`);
  const fee = (places: number[]) => places.filter((i) => pub.properties[i]?.mortgaged);
  for (const [places, you] of [[fee(get.properties), true], [fee(give.properties), false]] as const) {
    if (!places.length) continue;
    const amount = places.reduce((t, i) => t + transferFee(i), 0);
    facts.push(`${you ? "You pay" : `${them} pays`} the bank ${money(amount)}, a 10% fee, because ${listNames(places.map(squareName))} ${places.length > 1 ? "are" : "is"} mortgaged.`);
  }
  return facts;
}

/** Everything in this player's agreed trades, on either side: places, release cards, and the cash they give with the bank's fees. */
export function promisedIn(pub: PublicView, priv: PrivateView): { places: number[]; cards: string[]; cash: number } {
  const places: number[] = [];
  const cards: string[] = [];
  let cash = 0;
  for (const o of priv.agreed) {
    const [give, get] = o.from === priv.seat ? [o.give, o.get] : [o.get, o.give];
    places.push(...give.properties, ...get.properties);
    cards.push(...give.releaseCards, ...get.releaseCards);
    cash += give.cash + get.properties.filter((i) => pub.properties[i]?.mortgaged).reduce((t, i) => t + transferFee(i), 0);
  }
  return { places, cards, cash };
}

/** What a player typed as cash: whole pesos, or why it can't be used. Nothing typed means no cash. */
export function readCash(typed: string, have: number | null, promised = 0): { cash: number; error: string | null } {
  const t = typed.replace(/[₱,\s]/g, "");
  if (t === "") return { cash: 0, error: null };
  if (!/^\d{1,9}$/.test(t)) return { cash: 0, error: "Use whole pesos, like 500." };
  const cash = Number(t);
  return have !== null && cash > have ? { cash, error: promised ? `${money(promised)} of your cash is promised, so you can give ${money(have)} at most.` : `You have ${money(have)}, so you can't give more than that.` } : { cash, error: null };
}
