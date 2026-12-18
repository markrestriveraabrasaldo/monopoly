import { apply, createGame, manilaContent as C, MAX_PLAYERS, squareIndex, type Action, type GameEvent, type GameState, type Player } from "@mte/engine";

/** A seat of the test room. The sandbox makes these up itself, so the same phones stay in every scenario. */
export interface TestSeat {
  id: string;
  secret: string;
}

export const NAMES: readonly string[] = ["Ana", "Ben", "Carla", "Dodong", "Ella", "Fe", "Gabo", "Hana"];
/** As long and as wide as the game allows. */
const LONG_NAMES = ["Maximiliano Wow", "Wilhelmina Gomez", "MMMMMMMMMMMMMMMM", "Jo", "Bartolome Santos", "Ana Marie Reyes", "Kuya Dodong Wong", "Ate Wwwwwwwwwwww"];
export const MAX_SEATS = MAX_PLAYERS;

/** Every roll ties and every deck keeps its order, so a scenario is the same each time. */
export const keepOrder = () => 0.9999;

/** These faces, then `keepOrder`. */
export function dice(...faces: number[]): () => number {
  const q = [...faces];
  return () => {
    const f = q.shift();
    return f === undefined ? keepOrder() : (f - 1) / 6 + 0.01;
  };
}

/** A game being put into the state a scenario starts from. Player 0 is the host and is on turn. */
export class Game {
  state: GameState;
  now: number;
  constructor(
    readonly seats: readonly TestSeat[],
    readonly count: number,
    readonly longNames = false,
    now = Date.now(),
  ) {
    this.now = now;
    this.state = createGame(now);
    // The turn timer is off unless the scenario is about it: nobody should have to hurry while looking.
    this.state.settings.turnSeconds = 0;
    for (let i = 0; i < count; i++) this.act(null, this.joining(i));
  }
  joining(i: number): Action {
    return { type: "join", seat: this.seats[i]!.id, nickname: (this.longNames ? LONG_NAMES : NAMES)[i]!, token: C.tokens[i]!.id };
  }
  id(i: number): string {
    return this.seats[i]!.id;
  }
  act(who: number | null, action: Action, random: () => number = keepOrder): GameEvent[] {
    const r = apply(this.state, action, { actor: who === null ? null : this.id(who), now: this.now, random });
    if (!r.ok) throw new Error(`${action.type}: ${r.reason}`);
    this.state = r.state;
    return r.events;
  }
  /** Starts the game and settles who goes first, in the order they joined. */
  start(): this {
    this.act(0, { type: "start" });
    while (this.state.opening) this.act(0, { type: "rollForRest", confirmed: true });
    for (const p of this.state.players) p.cash = 6000 + p.joinOrder * 450;
    // Who went first was settled before the scenario: the board should not show it again.
    this.state.openingRolls = [];
    return this;
  }
  player(i: number): Player {
    return this.state.players.find((p) => p.id === this.id(i))!;
  }
  cash(i: number, amount: number): this {
    this.player(i).cash = amount;
    return this;
  }
  /** Gives places to a player, with this many houses (5 is a tower). */
  own(i: number, places: readonly string[], level = 0, mortgaged = false): this {
    for (const name of places) this.state.properties[squareIndex(name)] = { owner: this.id(i), level, mortgaged };
    return this;
  }
  ownColour(i: number, set: string, level = 0): this {
    return this.own(i, colour(set), level);
  }
  /** Puts a player this many squares before a place. */
  before(i: number, name: string, steps: number): this {
    const n = C.squares.length;
    this.player(i).position = (squareIndex(name) - steps + n) % n;
    return this;
  }
  on(i: number, name: string): this {
    return this.before(i, name, 0);
  }
  nextCard(id: string): this {
    for (const deck of Object.values(this.state.decks)) if (deck.includes(id)) deck.unshift(...deck.splice(deck.indexOf(id), 1));
    return this;
  }
  releaseCard(i: number, id: string): this {
    for (const deck of Object.values(this.state.decks)) if (deck.includes(id)) deck.splice(deck.indexOf(id), 1);
    this.player(i).releaseCards.push(id);
    return this;
  }
  turnOf(i: number): this {
    Object.assign(this.state.turn!, { player: this.id(i), rolled: false, rollOwed: true, doubles: 0, pendingBuy: null });
    return this;
  }
  /** The player on turn has rolled already and can end the turn. */
  rolled(): this {
    Object.assign(this.state.turn!, { rolled: true, rollOwed: false });
    return this;
  }
  /** Some places for everyone and tokens spread out, so the board looks like a game under way. */
  underWay(): this {
    const places: [string[], number][] = [
      [["Malate", "Cubao"], 0],
      [["Binondo", "Kuryente Co-op"], 1],
      [["Paco", "Greenhills"], 2],
      [["Rockwell"], 3],
      [["Pandacan"], 4],
      [["Eastwood"], 5],
      [["Ermita"], 6],
      [["Kapitolyo"], 7],
    ];
    for (const [names, i] of places) if (i < this.count) this.own(i, names);
    const stands = ["Kilometer Zero", "Sampaloc", "Luneta Rest Stop", "MRT-3 Ayala", "Tondo", "Cubao", "Pasay", "Ortigas"];
    for (let i = 0; i < this.count; i++) this.on(i, stands[i]!);
    return this;
  }
}

/** The names of the places of one colour. */
export const colour = (set: string): string[] => C.squares.flatMap((s) => (s.kind === "district" && s.set === set ? [s.name] : []));
