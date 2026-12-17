import { apply, AUCTION_START_MS, createGame, manilaContent as C, privateView, publicView, squareIndex as at, type Action, type GameEvent, type GameState, type PrivateView, type PublicView } from "@mte/engine";
import type { Shown } from "../anim/plan";
import { describeEvent, nameOf } from "../lib/format";

/**
 * The made-up game the tutorial shows: two example players, Lito and Nena, with a few places, houses and the
 * clock running. Built with the real rules engine and drawn by the game's own screens, so it always looks like
 * the game does today, but it is never sent anywhere and holds no real player's data.
 */
export interface Scene {
  pub: PublicView;
  /** What the middle of the board shows: the sign landed on, a drawn card, a payment. */
  shown: Shown;
  /** The example phone's own view. */
  priv: PrivateView;
  gameMs: number;
  /** What the history box says, newest first. */
  history: string[];
  /** The same players before their game started, for the line about the game settings. */
  lobby: PublicView;
}

const LITO = "d1";
const NENA = "d2";
const TSISMIS = C.squares.findIndex((s) => s.kind === "card" && s.deck === "tsismis");
const SKY = ["Sampaloc", "Santa Mesa", "Quiapo"].map(at);
const MANGO = ["Malate", "Pasay", "Cubao"].map(at);

function baseGame(start = true): GameState {
  let s: GameState = createGame(0);
  const act = (actor: string | null, action: Action) => {
    const r = apply(s, action, { actor, now: 0, random: () => 0.5 });
    if (r.ok) s = r.state;
  };
  act(null, { type: "join", seat: LITO, nickname: "Lito", token: "jeepney" });
  act(null, { type: "join", seat: NENA, nickname: "Nena", token: "bangka" });
  if (!start) return s;
  act(LITO, { type: "start" });
  s.opening = null;
  s.order = [LITO, NENA];
  s.openingRolls = [
    { player: LITO, dice: [5, 4], round: 1 },
    { player: NENA, dice: [3, 2], round: 1 },
  ];
  s.turn = { player: LITO, rolled: false, rollOwed: true, doubles: 0, lastDice: null, pendingBuy: null };
  return s;
}

const LOBBY = publicView(baseGame(false));

const own = (s: GameState, seat: string, squares: number[], level = 0, mortgaged = false) => {
  for (const i of squares) s.properties[i] = { owner: seat, level, mortgaged };
};

/**
 * What has just happened in the example game while this line is spoken, oldest first, so the history box tells
 * the same story as the rest of the screen.
 */
function eventsFor(id: string | null): GameEvent[] {
  const turnOf = (player: string): GameEvent => ({ type: "turnStarted", player });
  const rolled = (player: string, dice: [number, number] = [3, 4]): GameEvent => ({ type: "rolled", player, dice });
  const before: GameEvent[] = [turnOf(NENA), rolled(NENA, [5, 3]), { type: "declined", player: NENA, square: at("Binondo") }];
  const litosTurn = [...before, turnOf(LITO)];
  const debt = { creditor: NENA, amount: 650, for: "rent", square: MANGO[0]! } as const;
  switch (id) {
    case "turn-1":
      return [
        { type: "openingRolled", player: LITO, dice: [5, 4], round: 1, auto: false },
        { type: "openingRolled", player: NENA, dice: [3, 2], round: 1, auto: false },
        turnOf(LITO),
      ];
    case "turn-2":
      return [...litosTurn, rolled(LITO, [4, 4])];
    case "turn-3":
      return [...litosTurn, rolled(LITO), { type: "passedStart", player: LITO, amount: C.startPay }];
    case "turn-4":
      return [...litosTurn, rolled(LITO), { type: "declined", player: LITO, square: at("Pandacan") }];
    case "property-1":
    case "special-5":
      return [...litosTurn, rolled(LITO)];
    case "property-5":
    case "property-6": {
      const square = at("Pandacan");
      const started: GameEvent[] = [...litosTurn, rolled(LITO), { type: "auctionStarted", square, why: "declined", from: LITO, number: 1, of: 1 }];
      return id === "property-5" ? started : [...started, { type: "bid", player: NENA, square, amount: 600 }];
    }
    case "property-2":
      return [turnOf(NENA), rolled(NENA), { type: "rentPaid", from: NENA, to: LITO, square: SKY[0]!, amount: 70 }];
    case "special-1": {
      const card = C.decks.tsismis.cards[0]!;
      return [...litosTurn, rolled(LITO), { type: "cardDrawn", player: LITO, deck: "tsismis", card: card.id, text: card.text }];
    }
    case "special-2":
      return [...litosTurn, rolled(LITO), { type: "taxPaid", player: LITO, square: at("Traffic Fine"), amount: 1000 }];
    case "special-3":
      return [...litosTurn, rolled(LITO), { type: "detained", player: LITO, reason: "square" }];
    case "money-1":
    case "money-2":
    case "money-4":
      return [...litosTurn, rolled(LITO), { type: "inDebt", player: LITO, ...debt }];
    case "money-3":
      return [rolled(LITO), { type: "inDebt", player: LITO, ...debt }, { type: "out", player: LITO, reason: "bankrupt", creditor: NENA, properties: [], owed: null }, turnOf(NENA)];
    case "trade-1":
      return [turnOf(LITO), rolled(LITO), turnOf(NENA)];
    case "trade-2":
      return [turnOf(LITO), rolled(LITO), turnOf(NENA), { type: "offerOpened", from: LITO, to: NENA }];
    default:
      return litosTurn;
  }
}

/** The example game as it should look while the line with this id is spoken. */
export function sceneFor(id: string | null): Scene {
  const s = baseGame();
  const lito = s.players.find((p) => p.id === LITO)!;
  const nena = s.players.find((p) => p.id === NENA)!;
  const turn = s.turn!;
  let show: Partial<Pick<Shown, "landed" | "card" | "payment">> = {};
  let seat = LITO;
  let gameMs = 90 * 60_000;

  // Before the first roll nobody has moved or bought anything yet.
  if (id !== "turn-1") {
    own(s, LITO, SKY, 2);
    own(s, LITO, [at("LRT-1 Carriedo")]);
    own(s, LITO, [at("Ermita")], 0, true);
    own(s, NENA, MANGO, 1);
    own(s, NENA, [at("Tondo"), at("Kuryente Co-op")]);
    lito.position = at("Pandacan");
    nena.position = at("Binondo");
  }
  /** Lito has rolled and stopped here. */
  const land = (square: number) => {
    lito.position = square;
    Object.assign(turn, { rolled: true, rollOwed: false, lastDice: [3, 4] });
    show = { landed: square };
  };
  const owes = (cash: number) => {
    land(MANGO[0]!);
    lito.cash = cash;
    lito.debt = { creditor: NENA, amount: 650, for: "rent", square: MANGO[0]! };
  };

  switch (id) {
    case "turn-2":
      Object.assign(turn, { rolled: true, rollOwed: true, doubles: 1, lastDice: [4, 4] });
      break;
    case "turn-3":
      land(0);
      show = { landed: 0, payment: { from: "bank", to: LITO, amount: C.startPay } };
      break;
    case "turn-4":
      Object.assign(turn, { rolled: true, rollOwed: false, lastDice: [3, 4] });
      break;
    case "property-1":
      for (const i of SKY) delete s.properties[i];
      land(SKY[0]!);
      turn.pendingBuy = SKY[0]!;
      break;
    case "property-2":
      for (const i of SKY) delete s.properties[i];
      own(s, LITO, [SKY[0]!]);
      land(SKY[0]!);
      lito.position = at("Pandacan");
      // Nena has just paid; her vehicle is drawn elsewhere so it does not cover the badge and the rent.
      turn.player = NENA;
      show = { landed: SKY[0]!, payment: { from: NENA, to: LITO, amount: 70, square: SKY[0]! } };
      break;
    case "property-5":
    case "property-6":
      // Lito did not buy Pandacan. Nena bids first, and Lito's phone shows what he can do about it.
      Object.assign(turn, { rolled: true, rollOwed: false, lastDice: [3, 4] });
      s.auction = {
        square: at("Pandacan"),
        queue: [],
        number: 1,
        of: 1,
        why: "declined",
        from: LITO,
        high: id === "property-6" ? { seat: NENA, amount: 600 } : null,
        passed: [],
        lost: null,
        endsInMs: id === "property-6" ? 9_000 : AUCTION_START_MS,
        totalLeftMs: 60_000,
        then: "carryOn",
      };
      break;
    case "special-1":
      land(TSISMIS);
      show = { landed: TSISMIS, card: { deck: "tsismis", text: C.decks.tsismis.cards[0]!.text } };
      break;
    case "special-2":
      land(at("Traffic Fine"));
      show = { landed: at("Traffic Fine"), payment: { from: LITO, to: "bank", amount: 1000 } };
      break;
    case "special-3":
      land(at("Huli Ka!"));
      break;
    case "special-4":
      lito.position = at("Presinto");
      lito.detention = 0;
      lito.releaseCards = ["t6"];
      break;
    case "special-5":
      land(at("Luneta Rest Stop"));
      break;
    case "money-1":
    case "money-2":
      owes(500);
      break;
    case "money-4":
      owes(1350);
      break;
    case "money-3":
      for (const p of Object.values(s.properties)) if (p.owner === LITO) p.owner = NENA;
      Object.assign(lito, { inGame: false, outReason: "bankrupt", cash: 0, outOrder: 1 });
      turn.player = NENA;
      break;
    case "phone-4":
      // The line says a release card can be offered too, so Lito has one to offer.
      lito.releaseCards = ["t6"];
      break;
    case "trade-1":
      // The line is about trading while you wait: Nena is on turn and Lito sends her an offer.
      turn.player = NENA;
      break;
    case "trade-2":
      // Nena's phone, on her turn, answering the offer Lito just sent.
      turn.player = NENA;
      seat = NENA;
      s.offers = [{
        id: 1,
        from: LITO,
        to: NENA,
        give: { properties: [at("LRT-1 Carriedo")], cash: 500, releaseCards: [] },
        get: { properties: [at("Kuryente Co-op")], cash: 0, releaseCards: [] },
        mortgaged: [],
        turnsLeft: 3,
      }];
      break;
    case "end-1":
      gameMs = 60_000;
      break;
  }
  const pub = publicView(s);
  const history = eventsFor(id).map((e) => describeEvent(e, nameOf(pub))).filter((x): x is string => x !== null).reverse();
  return { pub, history, shown: { pub, landed: null, card: null, sold: null, note: null, payment: null, moment: null, ...show }, priv: privateView(s, seat)!, gameMs, lobby: LOBBY };
}

/** The place Lito has open on Properties. */
export const DEMO_PLACE = SKY[0]!;

/** The offer Lito is putting together while the trading line is spoken. */
export const DEMO_DRAFT = {
  to: NENA,
  give: { properties: [at("LRT-1 Carriedo")], cash: 500, releaseCards: [] },
  get: { properties: [at("Kuryente Co-op")], cash: 0, releaseCards: [] },
  counters: null,
};
