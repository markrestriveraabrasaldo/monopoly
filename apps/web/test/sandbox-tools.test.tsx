import { manilaContent as C, squareIndex } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { problemsIn } from "../src/sandbox/check";
import { Game } from "../src/sandbox/game";
import { checkFaces, edited, setCash, setNextCard, setPlace, setPosition, setTurn } from "../src/sandbox/tools";

const seats = Array.from({ length: 8 }, (_, i) => ({ id: `s${i + 1}`, secret: "x" }));
const game = () => new Game(seats, 3, false, 1_000).start().underWay().state;

describe("the sandbox's tools", () => {
  it("change a copy of the game", () => {
    const s = game();
    const before = JSON.stringify(s);
    expect(edited(s, setCash("s2", 50)).players[1]!.cash).toBe(50);
    expect(edited(s, setPlace(squareIndex("Tondo"), "s3", 4, false)).properties[squareIndex("Tondo")]).toEqual({ owner: "s3", level: 4, mortgaged: false });
    expect(edited(s, setPosition("s1", squareIndex("Tondo"))).players[0]!.position).toBe(squareIndex("Tondo"));
    expect(edited(s, setTurn("s2")).turn).toMatchObject({ player: "s2", rolled: false });
    const card = C.decks.tsismis.cards[5]!.id;
    expect(edited(s, setNextCard(card)).decks.tsismis![0]).toBe(card);
    expect(JSON.stringify(s)).toBe(before);
  });
  it("refuse what does not exist, and leave the game as it was", () => {
    const s = game();
    const before = JSON.stringify(s);
    expect(() => checkFaces(7, 1)).toThrow("1 to 6");
    for (const bad of [setCash("s9", 5), setCash("s1", -1), setCash("s1", NaN), setPlace(0, "s1", 0, false), setPlace(squareIndex("Tondo"), "s1", 6, false), setPlace(squareIndex("PNR Tutuban"), "s1", 1, false), setPlace(squareIndex("Tondo"), "s1", 2, true), setPosition("s1", 99), setTurn("nobody"), setNextCard("nope")])
      expect(() => edited(s, bad)).toThrow();
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe("the sandbox's look at a screen", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });
  const box = (el: Element, left: number, top: number, width: number, height: number) => (el.getBoundingClientRect = () => new DOMRect(left, top, width, height));

  it("names text that goes off the screen or out of its box, and nothing else", () => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(320);
    document.body.innerHTML = `<p id="a">Fine</p><p id="b">Too far right</p><div id="c" style="overflow-x:hidden;overflow-y:hidden"><b id="d">Long word</b></div><p id="e" style="visibility:hidden">Hidden</p>`;
    // jsdom draws nothing: a text is where its element is.
    Range.prototype.getBoundingClientRect = function () {
      return (this.startContainer as Element).getBoundingClientRect();
    };
    const el = (id: string) => document.getElementById(id)!;
    box(el("a"), 0, 0, 100, 20);
    box(el("b"), 250, 0, 100, 20);
    box(el("c"), 0, 30, 60, 20);
    box(el("d"), 0, 30, 90, 20);
    box(el("e"), 400, 0, 50, 20);
    expect(problemsIn(window, false)).toEqual(["“Too far right” goes off the screen", "“Long word” is cut off"]);
    box(el("b"), 400, 0, 100, 20);
    expect(problemsIn(window, false, false)).toEqual(["“Long word” is cut off"]);
  });
});
