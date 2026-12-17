import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { GameEvent } from "@mte/engine";
import { applySteps, fromPublic, planTimeline } from "../src/anim/plan";
import { DomStage } from "../src/anim/stage";
import { CenterPanel } from "../src/board/BoardApp";
import { drawnCardIn } from "../src/lib/drawnCard";
import { boardHint, nextStep } from "../src/lib/explain";
import { goingOutText, historyRows, nameOf, outStrip } from "../src/lib/format";
import { newsFor } from "../src/lib/news";
import { gotRent } from "../src/phone/usePhoneSounds";
import { dice, place, started, type Fixture } from "./fixtures";

const TSISMIS = 29;
const SUERTE = 18;

/** Ana draws this card with a 3 and a 4. `setup` changes the game first. */
function draw(id: string, setup: (f: Fixture) => void = () => {}, n = 4) {
  const f = started(n);
  setup(f);
  const deck = id[0] === "t" ? "tsismis" : "suerte";
  f.state.decks[deck] = [id, ...f.state.decks[deck].filter((c) => c !== id)];
  f.player("s1").position = (deck === "tsismis" ? TSISMIS : SUERTE) - 7;
  const before = fromPublic(f.pub());
  f.do("s1", { type: "roll" }, dice(3, 4));
  const { steps } = planTimeline(f.events, before);
  return { f, steps, shown: applySteps(before, steps), events: f.events };
}
const own = (f: Fixture, seat: string, ...names: string[]) => names.forEach((n) => (f.state.properties[place(n)]!.owner = seat));
const history = (f: Fixture, events: GameEvent[]) => events.flatMap((e) => historyRows(e, nameOf(f.pub())) ?? []);
const center = (d: ReturnType<typeof draw>) => render(<CenterPanel pub={d.f.pub()} shown={d.shown} />).container.textContent!;

describe("cards between players, on the screens", () => {
  it("the birthday: one payment on the TV, with coins from everyone", () => {
    const d = draw("t13");
    expect(d.steps.filter((s) => s.kind === "coins")).toEqual([expect.objectContaining({ to: "s1", amount: 500, each: { side: "from", ids: ["s2", "s3", "s4"], all: true } })]);
    expect(center(d)).toContain("Ana gets ₱500 from each player");
    expect(screen.getByText("Ayos!")).toBeTruthy();
    expect(history(d.f, d.events)).toContain("Ana got ₱500 from each player");
  });

  it("the birthday: the phones say who pays and why", () => {
    const { f, events } = draw("t13");
    expect(drawnCardIn(events, f.pub(), "s1")!.then).toBe("You got ₱1,500 in all, ₱500 from each player.");
    expect(newsFor(events, f.pub(), "s2")).toContainEqual(expect.objectContaining({ mine: true, title: "It's Ana's birthday!", amount: -500 }));
  });

  it("the birthday when Ben can't pay: nobody reads that he did", () => {
    const d = draw("t13", (f) => (f.player("s2").cash = 200));
    expect(center(d)).toContain("Ana gets ₱500 each from 2 players");
    expect(drawnCardIn(d.events, d.f.pub(), "s1")!.then).toContain("Ben still owes you ₱500");
    const ben = newsFor(d.events, d.f.pub(), "s2");
    expect(ben.some((n) => n.amount !== undefined)).toBe(false);
    expect(ben).toContainEqual(expect.objectContaining({ title: "You owe money", text: expect.stringContaining("₱500 to Ana") }));
    expect(nextStep(d.f.pub(), "s2")).toMatch(/^You owe ₱500 to Ana\. Sell buildings or mortgage/);
    expect(JSON.stringify(d.f.pub())).not.toContain('"cash"');
  });

  it("the bet: Ana pays everyone, and each of them is told", () => {
    const d = draw("s13");
    expect(center(d)).toContain("Ana pays ₱500 to each player");
    expect(drawnCardIn(d.events, d.f.pub(), "s1")!.then).toBe("You paid ₱1,500 in all, ₱500 to each player.");
    expect(newsFor(d.events, d.f.pub(), "s3")).toContainEqual(expect.objectContaining({ title: "Libre for you!", amount: 500 }));
    expect(gotRent({ public: d.f.pub(), private: d.f.priv("s3"), events: d.events, receivedAt: 0, fresh: false })).toBe(true);
  });

  it("the bet she can't pay: owed to the other players, never to the bank", () => {
    const d = draw("s13", (f) => (f.player("s1").cash = 100));
    const pub = d.f.pub();
    for (const line of [nextStep(pub, "s1"), boardHint(pub), drawnCardIn(d.events, pub, "s1")!.then, ...history(d.f, d.events).filter((l) => l.includes("owes"))]) {
      expect(line).toContain("the other players");
      expect(line).not.toContain("the bank");
    }
    d.f.do("s1", { type: "declareBankruptcy", confirmed: true });
    expect(goingOutText(d.f.pub(), "s1")!.why).toContain("You owed the other players");
    const out = d.f.events.find((e) => e.type === "out")!;
    if (out.type === "out") expect(outStrip("Ana", "bankrupt", out.creditor, out.owed, 0, nameOf(d.f.pub())).why).toContain("to the other players");
  });

  it("tells a player that a debt is called off", () => {
    const { f } = draw("t13", (g) => (g.player("s2").cash = 0));
    f.do("s1", { type: "leave", confirmed: true });
    expect(newsFor(f.events, f.pub(), "s2")).toContainEqual(expect.objectContaining({ title: "Nothing to pay", text: "Ana is out of the game, so you no longer owe them ₱500." }));
    expect(history(f, f.events)).toContain("Ben no longer owes Ana ₱500");
  });

  it("plays the coins of all players together, and finishes", async () => {
    const step = draw("t13").steps.find((s) => s.kind === "coins")!;
    document.body.innerHTML = "<div data-payment></div>";
    const stage = new DomStage(() => document.body, { simple: () => false, onSlow: vi.fn() });
    await expect(stage.play(step, 1)).resolves.toBeUndefined();
  });
});

describe("cards that charge more", () => {
  it("labels double rent on the sign, the card and the history line", () => {
    const d = draw("s15", (f) => own(f, "s2", "PNR Tutuban", "LRT-2 Recto"));
    expect(center(d)).toContain("Double rent ₱1,000");
    expect(drawnCardIn(d.events, d.f.pub(), "s1")!.then).toBe("You moved to PNR Tutuban and you paid Ben ₱1,000 double rent.");
    expect(newsFor(d.events, d.f.pub(), "s3").map((n) => n.text)).toContain("Ana paid ₱1,000 double rent to Ben for PNR Tutuban.");
  });

  it("labels 100 × dice, and plain rent stays Rent", () => {
    expect(center(draw("s14", (f) => own(f, "s2", "Tubig Works")))).toContain("100 × dice ₱700");
    document.body.innerHTML = "";
    const plain = center(draw("s17", (f) => own(f, "s2", "PNR Tutuban")));
    expect(plain).toContain("Rent ₱250");
    expect(plain).not.toContain("Double");
  });

  it("says the rent once on Hand after a card, and pops it up as before without one", () => {
    const { f, events } = draw("s15", (g) => own(g, "s2", "PNR Tutuban"));
    expect(newsFor(events, f.pub(), "s1").find((n) => n.title === "You paid rent")).toMatchObject({ onHand: true, amount: -500 });
    const g = started(3);
    own(g, "s2", "Sampaloc");
    g.rollTo("s1", "Sampaloc");
    expect(newsFor(g.events, g.pub(), "s1").find((n) => n.title === "You paid rent")!.onHand).toBe(false);
  });
});
