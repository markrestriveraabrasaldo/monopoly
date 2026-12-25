import { manilaContent as C, squareIndex as at, type Action, type Bundle, type Card, type ClientMessage, type GameState, type TipId } from "@mte/engine";
import { CHAPTERS } from "../tutorial/script";
import { colour, MAX_SEATS, type Game } from "./game";

/** One thing that happens in a scenario, after the board has finished showing the one before it. */
export type Step =
  /** A player (by number, 0 is the host) does something. `who: null` is the server itself. */
  | { who: number | null; /** Null: nothing to do after all. */ do: Action | ((s: GameState) => Action | null); dice?: number[] }
  /** The clock moves on by this much. */
  | { pass: number }
  /** A message outside the rules, such as the tutorial's buttons. */
  | { who: number; send: ClientMessage };

interface Draft {
  id: string;
  title: string;
  /** What to look for, in plain words. */
  look: string;
  /** Whose phones show, best first. */
  phones: number[];
  /** The fewest players it needs. */
  players?: number;
  /** Exactly this many, whatever the tester chose. */
  exactly?: number;
  /** Plays with the voice's first-time tips, whatever the tester chose. */
  tips?: boolean;
  build: (g: Game) => unknown;
  steps: (g: Game) => Step[];
}

export interface Scenario extends Draft {
  group: string;
}

const bundle = (properties: string[] = [], cash = 0, releaseCards: string[] = []): Bundle => ({ properties: properties.map(at), cash, releaseCards });
const roll = (who: number, a: number, b: number): Step => ({ who, do: { type: "roll" }, dice: [a, b] });
const endTurn = (who: number): Step => ({ who, do: { type: "endTurn" } });
const pay = (who: number): Step => ({ who, do: { type: "payDebt" } });
const buy = (who: number): Step => ({ who, do: { type: "buy", confirmed: true } });
const decline = (who: number): Step => ({ who, do: { type: "decline" } });
const offer = (who: number, to: string, give: Bundle, get: Bundle): Step => ({ who, do: { type: "offer", to, give, get } });
/** The newest open offer, which is the one the step before made. */
const lastOffer = (s: GameState) => s.offers.at(-1)!.id;
const accept = (who: number): Step => ({ who, do: (s) => ({ type: "acceptOffer", offer: lastOffer(s), confirmed: true }) });
const plan = (who: number, kind: "build" | "sellBuilding" | "mortgage" | "liftMortgage", place: string): Step => ({ who, do: { type: "plan", kind, square: at(place), confirmed: true } });
const bid = (who: number, place: string, amount: number): Step => ({ who, do: { type: "bid", square: at(place), amount } });
const pass = (who: number, place: string): Step => ({ who, do: { type: "passAuction", square: at(place) } });
const bankrupt = (who: number): Step => ({ who, do: { type: "declareBankruptcy", confirmed: true } });

/** Buys what is offered, pays what is owed. */
const answer = (s: GameState): Action | null => {
  const p = s.players.find((x) => x.id === s.turn?.player);
  if (p?.debt) return { type: "payDebt" };
  const at = s.turn?.pendingBuy;
  return at === null || at === undefined ? null : { type: "buy", confirmed: true };
};

/** A game under way where player 0 rolls 3 and 4 and stops on this place. */
const landing = (place: string, more?: (g: Game) => unknown) => (g: Game) => {
  g.start().underWay().before(0, place, 7);
  more?.(g);
};

const before: Draft[] = [
  { id: "lobby", title: "Lobby: someone joins", look: "The QR code stays whole and the new player appears in the list on the TV and on every phone.", phones: [0, 1], players: 3, build: (g) => g.state.players.pop(), steps: (g) => [{ who: null, do: g.joining(g.count - 1) }] },
  { id: "lobby-changes", title: "Lobby: name, vehicle and settings change", look: "The host changes the settings and Ben takes another name and vehicle. Everyone sees it at once.", phones: [0, 1], build: () => {}, steps: () => [{ who: 0, do: { type: "setSettings", turnSeconds: 90, timeLimitMinutes: 60, auctions: false } }, { who: 1, do: { type: "changeMe", nickname: "Benjamin", token: C.tokens[1]!.id } }] },
  { id: "lobby-kick", title: "Lobby: the host removes a player", look: "The removed player's phone says what happened. The others stay.", phones: [0, 2], players: 3, build: () => {}, steps: (g) => [{ who: 0, do: { type: "kick", seat: g.id(2), confirmed: true } }] },
  { id: "first-roll", title: "Who goes first, with a tie", look: "Everyone rolls, the first two tie and roll again, then the order shows.", phones: [0, 1], players: 3, build: () => {}, steps: (g) => [{ who: 0, do: { type: "start" } }, { who: 0, do: { type: "roll" }, dice: [6, 5] }, { who: 1, do: { type: "roll" }, dice: [5, 6] }, ...(g.count > 2 ? [{ who: 0, do: { type: "rollForRest", confirmed: true } as Action, dice: [1, 2, 1, 1, 2, 2, 1, 3, 3, 1, 1, 4] }] : []), { who: 0, do: { type: "roll" }, dice: [6, 3] }, { who: 1, do: { type: "roll" }, dice: [2, 1] }] },
];

const moving: Draft[] = [
  { id: "roll-buy", title: "Roll and buy a place", look: "The dice tumble, the vehicle drives, the sign of the place shows, and the owner's mark lands on it.", phones: [0, 1], build: landing("Intramuros"), steps: () => [roll(0, 3, 4), buy(0), endTurn(0)] },
  { id: "buy-train", title: "Buy a train station", look: "The station's sign, and the phone explains that more stations mean more rent.", phones: [0, 1], build: landing("PNR Tutuban"), steps: () => [roll(0, 3, 4), buy(0)] },
  { id: "buy-utility", title: "Buy a utility", look: "The phone explains that rent depends on the dice.", phones: [0, 1], build: landing("Tubig Works"), steps: () => [roll(0, 3, 4), buy(0)] },
  { id: "cant-buy", title: "Not enough cash to buy", look: "Buy is grey and says how much is missing.", phones: [0, 1], build: landing("Forbes Park", (g) => g.cash(0, 900)), steps: () => [roll(0, 3, 4)] },
  { id: "doubles", title: "Doubles: roll again", look: "The board and the phone say why the same player rolls again.", phones: [0, 1], build: landing("Intramuros", (g) => g.before(0, "Intramuros", 4)), steps: () => [roll(0, 2, 2), buy(0), roll(0, 2, 3)] },
  { id: "three-doubles", title: "Three doubles in a row", look: "The third doubles send the player to Presinto, and the board says why.", phones: [0, 1], build: (g) => { g.start().underWay().before(0, "Pasay", 2); Object.assign(g.state.turn!, { doubles: 2, rolled: true }); }, steps: () => [roll(0, 1, 1)] },
  { id: "pass-start", title: "Pass Kilometer Zero", look: "₱2,000 comes in as the vehicle drives past the corner.", phones: [0, 1], build: landing("Tondo"), steps: () => [roll(0, 3, 4)] },
  { id: "land-start", title: "Stop on Kilometer Zero", look: "The pay is the same as for driving past.", phones: [0, 1], build: landing("Kilometer Zero"), steps: () => [roll(0, 3, 4)] },
  { id: "rest", title: "Luneta Rest Stop", look: "Nothing happens here, and the board says so.", phones: [0, 1], build: landing("Luneta Rest Stop"), steps: () => [roll(0, 3, 4), endTurn(0)] },
  { id: "visit", title: "Just visiting Presinto", look: "The vehicle stands on the visiting side, not inside.", phones: [0, 1], build: landing("Presinto"), steps: () => [roll(0, 3, 4), endTurn(0)] },
  { id: "tax", title: "Pay a tax", look: "Coins go to the bank.", phones: [0, 1], build: landing("Traffic Fine"), steps: () => [roll(0, 3, 4)] },
  { id: "all-one-place", title: "Everyone on one place", look: "All the vehicles stay on their card, and each one can be told apart.", phones: [0, 1], exactly: 6, build: (g) => { g.start().underWay(); for (let i = 1; i < 6; i++) g.on(i, "Sampaloc"); g.before(0, "Sampaloc", 7); }, steps: () => [roll(0, 3, 4), buy(0)] },
  { id: "round", title: "A whole round", look: "Every player rolls, buys or pays, and ends the turn. Good for watching the rhythm.", phones: [0, 1], build: (g) => g.start().underWay(), steps: (g) => Array.from({ length: g.count }, (_, i): Step[] => [roll(i, 1, [4, 6, 5, 4, 5, 4, 2, 2][i]!), { who: i, do: answer }, { who: i, do: (s) => (s.turn?.player === g.id(i) && s.turn.rolled && !s.players.find((p) => p.id === g.id(i))!.debt ? { type: "endTurn" } : null) }]).flat() },
];

const rent: Draft[] = [
  { id: "rent", title: "Pay rent", look: "Coins drive to the owner, and both phones say how much and for which place.", phones: [0, 1], build: landing("Quiapo", (g) => g.own(1, ["Quiapo"])), steps: () => [roll(0, 3, 4)] },
  { id: "rent-colour", title: "Rent on a full colour", look: "Both phones say the rent is doubled because the owner has the whole colour.", phones: [0, 1], build: landing("Quiapo", (g) => g.ownColour(1, "sky")), steps: () => [roll(0, 3, 4)] },
  { id: "rent-houses", title: "Rent with houses", look: "Both phones name the number of houses.", phones: [0, 1], build: landing("Quiapo", (g) => g.ownColour(1, "sky", 3).cash(0, 9000)), steps: () => [roll(0, 3, 4)] },
  { id: "rent-tower", title: "Rent with a tower", look: "The highest rent of the place.", phones: [0, 1], build: landing("Forbes Park", (g) => g.ownColour(1, "navy", 5).cash(0, 25000)), steps: () => [roll(0, 3, 4)] },
  { id: "rent-trains", title: "Rent on four stations", look: "Both phones explain that the owner has all four.", phones: [0, 1], build: landing("PNR Tutuban", (g) => g.own(1, C.squares.filter((s) => s.kind === "transit").map((s) => s.name))), steps: () => [roll(0, 3, 4)] },
  { id: "rent-utility", title: "Rent on a utility", look: "Both phones show how the dice are multiplied.", phones: [0, 1], build: landing("Kuryente Co-op", (g) => g.own(1, ["Kuryente Co-op", "Tubig Works"])), steps: () => [roll(0, 3, 4)] },
  { id: "rent-mortgaged", title: "Stop on a mortgaged place", look: "No rent, and the board says why.", phones: [0, 1], build: landing("Quiapo", (g) => g.own(1, ["Quiapo"], 0, true)), steps: () => [roll(0, 3, 4)] },
];

/** What a card needs around it to show all it can do. */
const cardSetup = (card: Card) => (g: Game) => {
  g.start().underWay();
  g.ownColour(0, "mango", 2).own(0, ["Malate"], 5);
  g.own(1, C.squares.filter((s) => s.kind === "transit" || s.kind === "utility").map((s) => s.name));
  if (card.effect.type === "moveTo" && card.effect.square > 0 && g.state.properties[card.effect.square]!.owner === null) g.state.properties[card.effect.square]!.owner = g.id(1);
  const square = C.squares.filter((s) => s.kind === "card" && s.deck === card.deck)[1]!;
  g.before(0, square.name, 7);
  g.player(0).position = (square.index - 7 + C.squares.length) % C.squares.length;
  g.nextCard(card.id);
};
const cards: Draft[] = Object.values(C.decks).flatMap((deck) =>
  deck.cards
    .filter((card, i, all) => all.findIndex((x) => x.text === card.text) === i)
    .map((card): Draft => ({
      id: `card-${card.id}`,
      title: `${deck.name}: ${card.text}`,
      look: "The card flips on the TV and on the phone with the same words, and then does what it says.",
      phones: [0, 1],
      build: cardSetup(card),
      steps: () => [roll(0, 3, 4)],
    })),
);

const presinto: Draft[] = [
  { id: "caught", title: "Huli Ka!", look: "The siren, the vehicle goes to Presinto, and no pay for passing the start.", phones: [0, 1], build: landing("Huli Ka!"), steps: () => [roll(0, 3, 4)] },
  { id: "out-doubles", title: "Out with doubles", look: "The choices are listed, then doubles open the cell.", phones: [0, 1], build: (g) => inside(g), steps: () => [roll(0, 2, 2)] },
  { id: "stays-in", title: "No doubles: stays in", look: "The board says which try this was.", phones: [0, 1], build: (g) => inside(g), steps: () => [roll(0, 2, 3)] },
  { id: "third-try", title: "Third try: must pay", look: "After the third miss the fee is paid and the vehicle moves.", phones: [0, 1], build: (g) => inside(g, 2), steps: () => [roll(0, 2, 3)] },
  { id: "pay-out", title: "Pay to get out", look: "₱500, then a normal roll.", phones: [0, 1], build: (g) => inside(g), steps: () => [{ who: 0, do: { type: "payRelease" } }, roll(0, 2, 3)] },
  { id: "card-out", title: "Use a card to get out", look: "The card leaves the hand, then a normal roll.", phones: [0, 1], build: (g) => inside(g).releaseCard(0, "t6"), steps: () => [{ who: 0, do: { type: "useReleaseCard" } }, roll(0, 2, 3)] },
];
function inside(g: Game, tries = 0): Game {
  g.start().underWay().on(0, "Presinto");
  g.player(0).detention = tries;
  return g;
}

const building: Draft[] = [
  { id: "full-colour", title: "A full colour", look: "The board celebrates the colour, and the phone offers houses.", phones: [0, 1], build: landing("Quiapo", (g) => g.own(0, ["Sampaloc", "Santa Mesa"])), steps: () => [roll(0, 3, 4), buy(0)] },
  { id: "build", title: "Build houses and a tower", look: "Houses appear one by one, then the tower takes their place.", phones: [0, 1], build: (g) => g.start().underWay().ownColour(0, "sky", 3).own(0, ["Sampaloc"], 4).cash(0, 9000).rolled(), steps: () => [...["Santa Mesa", "Quiapo", "Sampaloc"].map((x): Step => ({ who: 0, do: { type: "build", square: at(x), confirmed: true } }))] },
  { id: "sell-houses", title: "Sell houses", look: "Half the price comes back.", phones: [0, 1], build: (g) => g.start().underWay().ownColour(0, "sky", 2).rolled(), steps: () => [...["Quiapo", "Santa Mesa"].map((x): Step => ({ who: 0, do: { type: "sellBuilding", square: at(x) } }))] },
  { id: "mortgage", title: "Mortgage and lift it", look: "The place turns grey on the board, then gets its colour back.", phones: [0, 1], build: (g) => g.start().underWay().rolled(), steps: () => [{ who: 0, do: { type: "mortgage", square: at("Cubao"), confirmed: true } }, { who: 0, do: { type: "liftMortgage", square: at("Cubao") } }] },
  { id: "full-board", title: "Every place owned, towers everywhere", look: "Nothing on the board is too small to read or lies over something else.", phones: [0, 1], build: (g) => { g.start().underWay(); C.sets.forEach((x, i) => g.ownColour(i % g.count, x.id, [5, 4, 3, 2][i % 4])); C.squares.forEach((x, i) => { if (x.kind === "transit" || x.kind === "utility") g.own(i % g.count, [x.name]); }); g.before(0, "Luneta Rest Stop", 7); }, steps: () => [roll(0, 3, 4)] },
];

const planning: Draft[] = [
  { id: "plans", title: "Plans happen between turns", look: "Ben planned a mortgage and houses. When the turn ends the TV shows MGA NAGANAP!, then Ben can roll.", phones: [1, 0], build: (g) => g.start().underWay().ownColour(1, "sky").own(1, ["LRT-2 Recto"]).rolled(), steps: () => [plan(1, "mortgage", "LRT-2 Recto"), plan(1, "build", "Quiapo"), plan(1, "build", "Santa Mesa"), endTurn(0)] },
  { id: "plans-missed", title: "A plan that can't happen", look: "Ben has no cash left when the turn ends. The phone says which house was not built and why.", phones: [1, 0], build: (g) => { g.start().underWay().ownColour(1, "sky").cash(1, 900).rolled(); g.act(1, { type: "plan", kind: "build", square: at("Quiapo"), confirmed: true }); g.cash(1, 400); }, steps: () => [endTurn(0)] },
  { id: "plans-everyone", title: "Every waiting player planned something", look: "One line for each player on the TV, and all of them fit.", phones: [1, 0], build: (g) => g.start().underWay().rolled(), steps: (g) => [...Array.from({ length: g.count - 1 }, (_, i): Step => ({ who: i + 1, do: (s) => ({ type: "plan", kind: "mortgage", square: Number(Object.keys(s.properties).find((k) => s.properties[Number(k)]!.owner === g.id(i + 1))), confirmed: true }) })), endTurn(0)] },
];

const trading: Draft[] = [
  { id: "trade", title: "A trade on your turn", look: "Ben gets the offer, says yes, and both places change owner on the TV.", phones: [1, 0], build: (g) => g.start().underWay().rolled(), steps: (g) => [offer(0, g.id(1), bundle(["Malate"], 500), bundle(["Binondo"])), accept(1)] },
  { id: "trade-no", title: "An offer is turned down", look: "Only the two players hear about it.", phones: [1, 0], build: (g) => g.start().underWay().rolled(), steps: (g) => [offer(0, g.id(1), bundle(["Malate"]), bundle(["Binondo"])), { who: 1, do: (s) => ({ type: "declineOffer", offer: lastOffer(s) }) }] },
  { id: "trade-counter", title: "A different offer back", look: "Ben changes the offer and Ana sees the new one.", phones: [0, 1], build: (g) => g.start().underWay().rolled(), steps: (g) => [offer(0, g.id(1), bundle(["Malate"]), bundle(["Binondo"])), { who: 1, do: (s) => ({ type: "counterOffer", offer: lastOffer(s), give: bundle(["Binondo"]), get: bundle(["Malate"], 800) }) }] },
  { id: "trade-back", title: "An offer is taken back", look: "It disappears from the other phone.", phones: [1, 0], build: (g) => g.start().underWay().rolled(), steps: (g) => [offer(0, g.id(1), bundle(["Malate"]), bundle(["Binondo"])), { who: 0, do: (s) => ({ type: "withdrawOffer", offer: lastOffer(s) }) }] },
  { id: "trade-mortgaged", title: "Trade a mortgaged place and a card", look: "The new owner pays a fee, and the phone explained it first.", phones: [1, 0], build: (g) => g.start().underWay().own(0, ["Malate"], 0, true).releaseCard(0, "t6").rolled(), steps: (g) => [offer(0, g.id(1), bundle(["Malate"], 0, ["t6"]), bundle(["Binondo"])), accept(1)] },
  { id: "trade-waiting", title: "Two waiting players trade", look: "It waits for the turn to end. Then the TV shows KASUNDUAN.", phones: [1, 2], players: 3, build: (g) => g.start().underWay().rolled(), steps: (g) => [offer(1, g.id(2), bundle(["Binondo"], 700), bundle(["Paco"])), accept(2), endTurn(0)] },
  { id: "trade-many", title: "Many trades after one turn", look: "The first two get a scene each and the rest share one list.", phones: [1, 2], exactly: 6, build: (g) => g.start().underWay().rolled(), steps: (g) => [...([[1, 2], [3, 4], [5, 3], [4, 2]] as const).flatMap(([a, b], i) => [offer(a, g.id(b), bundle([], 300 + i), bundle(i === 3 ? ["Greenhills"] : [["Paco"], ["Pandacan"], ["Rockwell"]][i])), accept(b)]), endTurn(0)] },
  { id: "offers-many", title: "Offers from everyone", look: "The phone shows how many wait, and on your own turn only the number on Trade.", phones: [0, 1], players: 4, build: (g) => g.start().underWay(), steps: (g) => Array.from({ length: g.count - 1 }, (_, i) => offer(i + 1, g.id(0), bundle([], 1000 + i * 111), bundle(["Cubao"]))) },
];

const auctions: Draft[] = [
  { id: "auction", title: "An auction with a winner", look: "Nobody has to hurry to understand it: the place, the highest bid and the clock are clear.", phones: [1, 0], players: 3, build: landing("Pasay"), steps: (g) => [roll(0, 3, 4), decline(0), bid(1, "Pasay", 100), bid(2, "Pasay", 600), bid(1, "Pasay", 700), ...others(g, [1]).map((i) => pass(i, "Pasay")), { pass: 10_000 }] },
  { id: "auction-none", title: "Nobody bids", look: "The place stays with the bank and the game goes on.", phones: [1, 0], build: landing("Pasay"), steps: (g) => [roll(0, 3, 4), decline(0), ...others(g, []).map((i) => pass(i, "Pasay")), { pass: 10_000 }] },
  { id: "auction-off", title: "Auctions are off", look: "A place nobody buys simply stays unowned.", phones: [0, 1], build: landing("Pasay", (g) => (g.state.settings.auctions = false)), steps: () => [roll(0, 3, 4), decline(0)] },
  { id: "auction-leader-leaves", title: "The highest bidder leaves", look: "Bidding starts again, and everyone is told why.", phones: [0, 1], players: 4, build: landing("Pasay"), steps: () => [roll(0, 3, 4), decline(0), bid(2, "Pasay", 600), { who: 2, do: { type: "leave", confirmed: true } }] },
  { id: "auction-bankrupt", title: "A bankrupt player's places", look: "They are auctioned one by one. After the first one the host skips the rest.", phones: [0, 1], players: 4, build: (g) => { g.start().underWay().turnOf(3).before(3, "Traffic Fine", 7).own(3, ["Rockwell", "Alabang", "MRT-3 Ayala"], 0, true).cash(3, 50); }, steps: () => [roll(3, 3, 4), bankrupt(3), { who: 0, do: { type: "skipAuctions", confirmed: true } }] },
];
/** Every player except these. */
const others = (g: Game, but: number[]) => Array.from({ length: g.count }, (_, i) => i).filter((i) => !but.includes(i));

const trouble: Draft[] = [
  { id: "short", title: "Short of cash: raise it and pay", look: "The phone says how much is missing and leads to selling and mortgaging.", phones: [0, 1], build: landing("Quiapo", (g) => g.ownColour(1, "sky", 2).cash(0, 300)), steps: () => [roll(0, 3, 4), { who: 0, do: { type: "mortgage", square: at("Malate"), confirmed: true } }, pay(0)] },
  { id: "raise-for-me", title: "Short of cash: Raise it for me", look: "The turn clock waits while the player is short of cash, and the phone says so. Raise it for me shows what the game will sell or mortgage, then does it and pays.", phones: [0, 1], build: landing("Quiapo", (g) => { g.ownColour(1, "sky", 2).cash(0, 300); g.state.settings.turnSeconds = 90; g.state.clocks.turnRemainingMs = 5_000; }), steps: () => [roll(0, 3, 4), { who: 0, do: { type: "raiseForMe" } }] },
  { id: "short-clock", title: "Short of cash: the clock waits", look: "With 12 seconds of the turn left, 13 seconds pass: the turn clock stays still and nothing is sold, because the player is still raising the money.", phones: [0, 1], build: landing("Quiapo", (g) => { g.ownColour(1, "sky", 2).cash(0, 300); g.state.settings.turnSeconds = 90; g.state.clocks.turnRemainingMs = 12_000; g.state.turn!.extraGiven = true; }), steps: () => [roll(0, 3, 4), { pass: 13_000 }] },
  { id: "bankrupt-player", title: "Bankrupt to a player", look: "The tow truck, then every place goes to the one who was owed.", phones: [0, 1], players: 3, build: landing("Forbes Park", (g) => g.ownColour(1, "navy", 5).cash(0, 300)), steps: () => [roll(0, 3, 4), bankrupt(0)] },
  { id: "bankrupt-bank", title: "Bankrupt to the bank, no auctions", look: "The places go back to the bank.", phones: [0, 1], players: 3, build: landing("Traffic Fine", (g) => { g.cash(0, 100); g.state.settings.auctions = false; }), steps: () => [roll(0, 3, 4), bankrupt(0)] },
  { id: "debt-off", title: "The one you owe leaves", look: "The debt is called off, and the phone says so.", phones: [0, 1], players: 3, build: landing("Quiapo", (g) => g.ownColour(1, "sky", 3).cash(0, 300)), steps: () => [roll(0, 3, 4), { who: 1, do: { type: "leave", confirmed: true } }] },
  { id: "birthday-debt", title: "A card others can't pay", look: "It is your birthday, but Ben has no cash. His phone asks him to raise it.", phones: [1, 0], players: 3, build: (g) => { cardSetup(C.decks.tsismis.cards.find((c) => c.effect.type === "fromEach")!)(g); g.cash(1, 100); }, steps: () => [roll(0, 3, 4), { who: 1, do: { type: "mortgage", square: at("Binondo"), confirmed: true } }] },
];

const people: Draft[] = [
  { id: "offline", title: "The player on turn loses connection", look: "The board says who it waits for. The host can skip the turn.", phones: [0, 2], players: 3, build: (g) => g.start().underWay().turnOf(1), steps: (g) => [{ who: null, do: { type: "disconnect", seat: g.id(1) } }, { who: 0, do: { type: "skipTurn" } }, { who: null, do: { type: "connect", seat: g.id(1) } }] },
  { id: "timer", title: "The turn timer runs out", look: "The clock turns red, then the turn plays itself.", phones: [0, 1], build: (g) => { g.start().underWay(); g.state.settings.turnSeconds = 60; g.state.clocks.turnRemainingMs = 12_000; }, steps: () => [{ pass: 13_000 }] },
  { id: "pause", title: "Pause and go on", look: "Everything stops, also the clocks, and the board says who can go on.", phones: [0, 1], build: (g) => g.start().underWay(), steps: () => [{ who: 0, do: { type: "pause" } }, { who: 0, do: { type: "resume" } }] },
  { id: "new-host", title: "Another host", look: "Ben's phone gets the host's buttons.", phones: [0, 1], build: (g) => g.start().underWay(), steps: (g) => [{ who: 0, do: { type: "handHost", seat: g.id(1) } }] },
  { id: "leaves", title: "A player leaves", look: "Their places are free again or auctioned.", phones: [0, 2], players: 3, build: (g) => { g.start().underWay(); g.state.settings.auctions = false; }, steps: () => [{ who: 2, do: { type: "leave", confirmed: true } }] },
  { id: "removed", title: "The host removes an offline player", look: "The host is asked first, and the game goes on without them.", phones: [0, 1], players: 3, build: (g) => { g.start().underWay(); g.state.settings.auctions = false; }, steps: (g) => [{ who: null, do: { type: "disconnect", seat: g.id(2) } }, { who: 0, do: { type: "remove", seat: g.id(2), confirmed: true } }] },
];

const ending: Draft[] = [
  { id: "win-last", title: "Last one standing", look: "The short bankruptcy strip, then the winner's party and the final list.", phones: [1, 0], exactly: 2, build: landing("Forbes Park", (g) => g.ownColour(1, "navy", 5).cash(0, 300)), steps: () => [roll(0, 3, 4), bankrupt(0)] },
  { id: "win-time", title: "The time is up", look: "The final turn sign, the round ends, and the richest player wins.", phones: [0, 1], build: (g) => { g.start().underWay().rolled(); g.state.clocks.gameRemainingMs = 9_000; }, steps: () => [{ pass: 10_000 }, endTurn(0)] },
  { id: "win-tie", title: "Two winners", look: "Both names fit, and both phones say they won.", phones: [0, 1], players: 3, build: (g) => { g.start().rolled(); g.state.players.forEach((p, i) => (p.cash = i < 2 ? 9000 : 4000)); g.state.clocks.gameRemainingMs = 9_000; }, steps: () => [{ pass: 10_000 }, endTurn(0)] },
  { id: "close", title: "The host starts a new game", look: "Everyone is told that this game was closed.", phones: [0, 1], build: (g) => g.start().underWay(), steps: () => [{ who: 0, do: { type: "newGame", confirmed: true } }] },
];

/** The tutorial starts in the lobby; Next goes to the following part. */
const tutorial: Draft[] = CHAPTERS.map((chapter, i) => ({
  id: `tutorial-${i + 1}`,
  title: `Part ${i + 1}: ${chapter.title.en}`,
  look: "The words under the picture fit and nothing important is covered. Choose the language on Ana's phone.",
  phones: [0, 1],
  build: () => {},
  steps: () => [{ who: 0, send: { t: "tutorial", cmd: "start" } }, ...Array.from({ length: i }, (): Step => ({ who: 0, send: { t: "tutorial", cmd: "next" } }))],
}));

/** Each first-time tip, at the moment that brings it up. */
const TIP_MOMENTS: Record<TipId, [string, string]> = { doubles: ["Doubles", "doubles"], presinto: ["Sent to Presinto", "caught"], build: ["A full colour", "full-colour"], debt: ["Short of cash", "short"], offer: ["A trade offer", "trade"] };
const tips: Draft[] = Object.entries(TIP_MOMENTS).map(([id, [title, from]]) => {
  const s = [...moving, ...presinto, ...building, ...trading, ...trouble].find((x) => x.id === from)!;
  return { ...s, id: `tip-${id}`, title: `Tip: ${title}`, look: "The voice and the tip's box explain it once. The box covers nothing important.", tips: true };
});

const groups: [string, Draft[]][] = [
  ["Before the game", before],
  ["Rolling and moving", moving],
  ["Rent", rent],
  ["Cards", cards],
  ["Presinto", presinto],
  ["Colours, houses, mortgages", building],
  ["Planning while you wait", planning],
  ["Trading", trading],
  ["Auctions", auctions],
  ["Money trouble", trouble],
  ["Connection and host", people],
  ["The end", ending],
  ["Tutorial", tutorial],
  ["First-time tips", tips],
];

export const SCENARIOS: readonly Scenario[] = groups.flatMap(([group, list]) => list.map((s) => ({ ...s, group })));
export const GROUPS: readonly string[] = groups.map(([g]) => g);
/** For the tools: every place someone can own. */
export const PLACES = C.squares.filter((s) => "price" in s).map((s) => s.name);
export const COLOURS = C.sets.map((s) => ({ id: s.id, name: s.name, places: colour(s.id) }));

/** How many players a scenario has when the tester chose this many. */
export const countFor = (s: Pick<Scenario, "players" | "exactly">, chosen: number): number => s.exactly || Math.min(MAX_SEATS, Math.max(2, s.players ?? 2, chosen));
