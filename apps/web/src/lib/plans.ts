import { liftCost, type MissedPlan, type Plan, type PrivateView, type PublicView } from "@mte/engine";
import { listNames, money, squareName } from "./format";
import { buildingCost, mortgageValue, promisedIn, setName, whyNot, type PropertyAction, type WhyNot } from "./property";

/** What a waiting player planned for when the turn ends. Like the engine, it counts the earlier plans first. */

/** The money one planned thing brings (above 0) or costs (below 0). */
export const moneyOf = ({ kind, square }: Pick<Plan, "kind" | "square">): number =>
  kind === "build" ? -buildingCost(square) : kind === "sellBuilding" ? buildingCost(square) / 2 : kind === "mortgage" ? mortgageValue(square) : -liftCost(square);

const UNDOES: Record<PropertyAction, PropertyAction> = { build: "sellBuilding", sellBuilding: "build", mortgage: "liftMortgage", liftMortgage: "mortgage" };

/** True while this player can plan: someone else is on turn and nothing is owed. */
export const canPlan = (pub: PublicView, priv: PrivateView): boolean => !!pub.turn && pub.turn.player !== priv.seat && !pub.players.find((p) => p.id === priv.seat)?.debt;

/**
 * The player's places and free cash as they will be when their plans have happened, as things are now.
 * `problems` has the plans that could not happen any more, by number.
 */
export function afterPlans(pub: PublicView, priv: PrivateView): { pub: PublicView; priv: PrivateView; problems: Map<number, WhyNot> } {
  const properties = { ...pub.properties };
  const then: PublicView = { ...pub, properties, paused: false, auction: null, turn: pub.turn && { ...pub.turn, player: priv.seat } };
  const me: PrivateView = { ...priv, cash: priv.cash - promisedIn(pub, priv).cash };
  const problems = new Map<number, WhyNot>();
  for (const x of priv.plans) {
    const no = whyNot(x.kind, x.square, then, me);
    if (no) {
      problems.set(x.id, no);
      continue;
    }
    const was = properties[x.square]!;
    me.cash += moneyOf(x);
    properties[x.square] = x.kind === "build" ? { ...was, level: was.level + 1 } : x.kind === "sellBuilding" ? { ...was, level: was.level - 1 } : { ...was, mortgaged: x.kind === "mortgage" };
  }
  return { pub: then, priv: me, problems };
}

/** The cash this player gets in trades that happen before their plans. */
export const comingIn = (priv: PrivateView): number => priv.agreed.reduce((n, o) => n + (o.from === priv.seat ? o.get.cash : o.give.cash), 0);

/** Why this can't be planned now, or null when it can. */
export function whyNotPlan(action: PropertyAction, i: number, pub: PublicView, priv: PrivateView): WhyNot | null {
  if (pub.paused || pub.auction || !canPlan(pub, priv)) return whyNot(action, i, pub, priv) ?? { code: "your_turn", text: "It's your turn now." };
  const planned = (kind: PropertyAction) => priv.plans.some((x) => x.kind === kind && x.square === i);
  if (planned(UNDOES[action])) return { code: "already_planned", text: "Take back your plan for this place first." };
  if (pub.properties[i]?.owner === priv.seat) {
    const { places } = promisedIn(pub, priv);
    const colour = action === "build" ? Object.keys(pub.properties).map(Number).filter((m) => setName(m) !== null && setName(m) === setName(i)) : [];
    const taken = [i, ...colour].find((m) => places.includes(m));
    if (taken !== undefined) return { code: "promised", text: taken === i ? "Promised in an agreed trade." : `${squareName(taken)} is promised in an agreed trade.` };
  }
  const after = afterPlans(pub, priv);
  const no = whyNot(action, i, after.pub, after.priv);
  if (!no) return null;
  // Say it in terms of the plan when it is the plan that is in the way.
  if ((action === "mortgage" || action === "liftMortgage") && planned(action)) return { ...no, text: "You planned this already." };
  if (no.code === "no_building" && planned("sellBuilding")) return { ...no, text: "You planned to sell them all." };
  if (no.code === "set_has_buildings" && priv.plans.some((x) => x.kind === "build" && setName(x.square) === setName(i))) return { ...no, text: "You planned houses in this colour." };
  return no;
}

/** What could not happen as the turn ended, for the player who planned it: what, and why. */
export function missedText(x: MissedPlan): { title: string; text: string } {
  const place = squareName(x.square);
  const colour = setName(x.square) ?? "this colour";
  const title = { build: "House not built", sellBuilding: "House not sold", mortgage: "Not mortgaged", liftMortgage: "Mortgage not lifted" }[x.kind];
  const end = x.kind === "build" || x.kind === "liftMortgage" ? "so nothing was paid" : "so nothing changed";
  const why: Partial<Record<MissedPlan["why"], string>> = {
    not_enough_cash: `You were ${money(x.short ?? 0)} short ${x.kind === "build" ? `for a house on ${place}` : `to lift the mortgage on ${place}`}`,
    not_owner: `You no longer own ${place}`,
    incomplete_set: `You no longer own all of ${colour}, which a house on ${place} needs`,
    in_debt: x.kind === "build" ? `You owed money, and a house on ${place} has to wait for that` : `You owed money, and the mortgage on ${place} has to wait for that`,
    mortgaged: x.kind === "build" ? `A place in ${colour} is mortgaged, which a house on ${place} can't have` : `${place} was already mortgaged`,
    uneven_building: `Houses in ${colour} must stay even, and ${place} would not be`,
    set_has_buildings: `${colour} has houses, which a mortgage on ${place} can't have`,
  };
  return { title, text: `${why[x.why] ?? `${place} had changed by then`}, ${end}.` };
}

export interface Move {
  type: "built" | "soldBuilding" | "mortgaged" | "unmortgaged";
  square: number;
  /** The level after building or selling. */
  level?: number;
}

/** "built 3 houses in Sky and mortgaged LRT-2 Recto": what one player did, in the order it first happened. */
export function movesText(moves: readonly Move[]): string {
  const kinds: { key: string; list: Move[] }[] = [];
  for (const m of moves) {
    const tower = m.type === "built" ? m.level === 5 : m.type === "soldBuilding" && m.level === 4;
    const key = `${m.type}${tower ? " tower" : ""}`;
    const k = kinds.find((x) => x.key === key);
    if (k) k.list.push(m);
    else kinds.push({ key, list: [m] });
  }
  // With this much to say, the names of the places would not fit.
  const brief = kinds.length > 2;
  return listNames(
    kinds.map(({ key, list }) => {
      const n = list.length;
      const place = squareName(list[0]!.square);
      if (key.startsWith("built") || key.startsWith("sold")) {
        const thing = key.endsWith("tower") ? "tower" : "house";
        const colours = [...new Set(list.map((m) => setName(m.square)))];
        const where = brief ? "" : n === 1 ? ` on ${place}` : colours.length === 1 ? ` in ${colours[0]}` : "";
        return `${key.startsWith("built") ? "built" : "sold"} ${n === 1 ? `a ${thing}` : `${n} ${thing}s`}${where}`;
      }
      const what = n === 1 ? place : n === 2 && kinds.length === 1 ? listNames(list.map((m) => squareName(m.square))) : `${n} places`;
      return key === "mortgaged" ? `mortgaged ${what}` : `lifted the mortgage on ${what}`;
    }),
  );
}
