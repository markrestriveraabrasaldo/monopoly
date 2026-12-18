import { manilaContent as C, type GameEvent } from "@mte/engine";
import { describe, expect, it } from "vitest";
import { dice, Game, MAX_SEATS, type TestSeat } from "../src/sandbox/game";
import { countFor, SCENARIOS, type Scenario } from "../src/sandbox/scenarios";

const seats: TestSeat[] = Array.from({ length: MAX_SEATS }, (_, i) => ({ id: `s${i + 1}`, secret: `secret-${i}` }));

/** Plays a scenario with the rules alone, as the sandbox does on the server. */
function play(s: Scenario, chosen: number, longNames = false): { game: Game; events: GameEvent[]; refused: string[] } {
  const game = new Game(seats, countFor(s, chosen), longNames, 1_000);
  s.build(game);
  const events: GameEvent[] = [];
  const refused: string[] = [];
  for (const [i, step] of s.steps(game).entries()) {
    try {
      if ("pass" in step) {
        for (let left = step.pass; left > 0; left -= 10_000) {
          game.now += Math.min(10_000, left);
          events.push(...game.act(null, { type: "tick" }));
        }
      } else if ("do" in step) {
        const action = typeof step.do === "function" ? step.do(game.state) : step.do;
        if (action) events.push(...game.act(step.who, action, dice(...(step.dice ?? []))));
      }
    } catch (e) {
      refused.push(`step ${i + 1}, ${(e as Error).message}`);
    }
  }
  return { game, events, refused };
}

describe("the sandbox's scenarios", () => {
  it("have their own names, and say what to look for", () => {
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length);
    for (const s of SCENARIOS) expect([s.title, s.look, s.group].every((x) => x.length > 2), s.id).toBe(true);
  });

  for (const n of [2, 4, 6])
    it(`all play with ${n} players chosen, and no step is refused`, () => {
      expect(SCENARIOS.flatMap((s) => play(s, n, n === 6).refused.map((r) => `${s.id}: ${r}`))).toEqual([]);
    });

  it("show every kind of event", () => {
    // Typed, so a new event that is not listed here does not compile.
    const every: Record<GameEvent["type"], true> = {
      joined: true, renamed: true, kicked: true, settingsChanged: true, started: true, openingBegan: true, openingRolled: true, openingTied: true, turnStarted: true, rolled: true, moved: true, passedStart: true, bought: true, declined: true,
      auctionStarted: true, bid: true, auctionPassed: true, auctionRestarted: true, auctionWon: true, auctionUnsold: true, auctionsSkipped: true, rentPaid: true, fromEach: true, toEach: true, taxPaid: true, paidBank: true, gotFromBank: true, cardDrawn: true,
      detained: true, released: true, stayedDetained: true, inDebt: true, debtPaid: true, debtDropped: true, built: true, soldBuilding: true, mortgaged: true, unmortgaged: true, offerOpened: true, offerClosed: true, traded: true, autoPlayed: true, waiting: true,
      paused: true, resumed: true, hostChanged: true, connected: true, disconnected: true, out: true, finalTurn: true, ended: true,
    };
    const seen = new Set(SCENARIOS.flatMap((s) => play(s, 4).events.map((e) => e.type)));
    expect(Object.keys(every).filter((t) => !seen.has(t as GameEvent["type"]))).toEqual([]);
  });

  it("show every way to get in and out of Presinto, go out and finish", () => {
    const seen = new Set(SCENARIOS.flatMap((s) => play(s, 4).events.flatMap((e) => (e.type === "detained" || e.type === "out" || e.type === "ended" ? [`${e.type} ${e.reason}`] : e.type === "released" ? [`released ${e.how}`] : []))));
    for (const x of ["detained threeDoubles", "detained square", "detained card", "released doubles", "released fee", "released card", "released forced", "out bankrupt", "out left", "out removed", "ended lastStanding", "ended timeLimit", "ended newGame"]) expect(seen, x).toContain(x);
  });

  it("draw every card and stop on every kind of place", () => {
    const all = SCENARIOS.flatMap((s) => play(s, 4).events);
    const drawn = new Set(all.flatMap((e) => (e.type === "cardDrawn" ? [e.text] : [])));
    expect(Object.values(C.decks).flatMap((d) => d.cards).filter((c) => !drawn.has(c.text)).map((c) => c.text)).toEqual([]);
    const stops = new Set(all.flatMap((e) => (e.type === "moved" ? [C.squares[e.to]!.kind] : [])));
    expect([...new Set(C.squares.map((s) => s.kind))].filter((k) => !stops.has(k))).toEqual([]);
  });
});
