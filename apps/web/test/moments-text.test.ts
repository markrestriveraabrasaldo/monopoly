import type { PublicView } from "@mte/engine";
import { describe, expect, it } from "vitest";
import {
  decidingLine,
  goingOutText,
  inheritFeeLine,
  myResult,
  nameOf,
  nudgeText,
  outStrip,
  pendingAction,
  receivedText,
  standings,
  tradeFeeLine,
  tradeSummary,
  describeEvent,
} from "../src/lib/format";
import { dice, started, type Fixture, place } from "./fixtures";

const names = (f: Fixture) => nameOf(f.pub());

/** s1 lands on a tower Ben (s2) owns and cannot pay; plays order s1, s2, s3 (, s4). */
function owesBen(n = 3): Fixture {
  const f = started(n);
  for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
  f.player("s1").cash = 0;
  f.rollTo("s1", "Sampaloc");
  return f;
}

describe("going out (finish-look-and-feel)", () => {
  it("bankrupt to a player: who, why and where the properties went", () => {
    const strip = outStrip("Ben", "bankrupt", "s1", { amount: 1200, for: "rent", square: place("Pasay") }, 3, (id) => (id === "s1" ? "Mark" : String(id)), false);
    expect(strip).toEqual({ head: "BEN IS OUT", why: "Couldn't pay ₱1,200 rent to Mark, even after selling everything.", where: "Ben's 3 properties go to Mark" });
  });

  it("bankrupt by choice, or in a game saved before that was kept: nothing says they sold everything", () => {
    const why = (couldRaise?: boolean) => outStrip("Ben", "bankrupt", "s1", { amount: 1200, for: "rent" }, 3, () => "Mark", couldRaise).why;
    expect(why(true)).toBe("Couldn't pay ₱1,200 rent to Mark and chose to go bankrupt.");
    expect(why()).toBe("Couldn't pay ₱1,200 rent to Mark.");
  });

  it("bankrupt to the bank", () => {
    const strip = outStrip("Ana", "bankrupt", "bank", { amount: 2000, for: "tax", square: place("Barangay Clearance Fee") }, 2, () => "x");
    expect(strip.why).toContain("to the bank");
    expect(strip.where).toBe("Ana's 2 properties go back to the bank");
  });

  it("owning nothing", () => {
    expect(outStrip("Ana", "bankrupt", "s2", null, 0, () => "Ben").where).toBe("Ana had no properties");
  });

  it("the phone of a player who went bankrupt says why, where things went and that they can keep watching", () => {
    const f = owesBen();
    f.state.properties[place("Tondo")] = { owner: "s1", level: 0, mortgaged: false };
    f.state.properties[place("Paco")] = { owner: "s1", level: 0, mortgaged: false };
    f.do("s1", { type: "declareBankruptcy", confirmed: true });
    const t = goingOutText(f.pub(), "s1")!;
    expect(t.title).toBe("You're out of the game");
    expect(t.line).toBe("You went bankrupt, Ana.");
    expect(t.why).toBe("You owed Ben ₱4,340 rent and couldn't pay it, so you chose to go bankrupt.");
    expect(t.where).toBe("All 2 of your properties now belong to Ben, with any cash you had left.");
    expect(t.next).toMatch(/watch the board until the game ends/);
    expect(goingOutText(f.pub(), "s2")).toBeNull();
  });

  it("with nothing left to sell or mortgage it says so, and an old save says neither", () => {
    const f = owesBen();
    f.state.properties[place("Tondo")] = { owner: "s1", level: 0, mortgaged: true };
    f.do("s1", { type: "declareBankruptcy", confirmed: true });
    expect(goingOutText(f.pub(), "s1")!.why).toBe("You owed Ben ₱4,340 rent and couldn't pay it, even after selling everything you could.");
    delete f.player("s1").outDetail!.couldRaise;
    expect(goingOutText(f.pub(), "s1")!.why).toBe("You owed Ben ₱4,340 rent and couldn't pay it.");
  });

  it("the creditor's phone lists what they received and the inherited-mortgage fee with its reason", () => {
    expect(receivedText("Ben", [place("Ermita"), place("Malate")], 80)).toBe(
      "Ben went bankrupt owing you, so you received Ermita, Malate and Ben's cash. You paid the bank ₱80: 10% of the mortgage value of each mortgaged property you received. They stay mortgaged and earn no rent until you lift the mortgage.",
    );
    expect(receivedText("Ben", [], 0)).toBe("Ben went bankrupt owing you, so you received Ben's cash.");
  });

  it("history explains the inherited fee and the trade fee", () => {
    const n = () => "Mark";
    expect(describeEvent({ type: "paidBank", player: "s1", amount: 80, reason: "inheritFee" }, n)).toBe(inheritFeeLine("Mark", 80));
    expect(describeEvent({ type: "paidBank", player: "s1", amount: 80, reason: "tradeFee" }, n)).toBe(tradeFeeLine("Mark", 80));
    expect(tradeFeeLine("Mark", 80)).toMatch(/because a property Mark received is mortgaged/);
  });
});

describe("trade summary", () => {
  const n = (id: string | null) => ({ s1: "Ana", s2: "Mark" })[id as "s1"] ?? "?";
  it('says "+ cash" without the amount', () => {
    const line = tradeSummary({ a: "s1", b: "s2", aGave: { properties: [place("Pasay")], releaseCards: 0, cash: true }, bGave: { properties: [place("LRT-1 Carriedo")], releaseCards: 0, cash: false } }, n);
    expect(line).toBe("Ana gave Pasay + cash · Mark gave LRT-1 Carriedo");
    expect(line).not.toMatch(/₱/);
  });

  it("a trade without cash does not mention cash", () => {
    const line = tradeSummary({ a: "s1", b: "s2", aGave: { properties: [place("Tondo")], releaseCards: 1, cash: false }, bGave: { properties: [], releaseCards: 0, cash: false } }, n);
    expect(line).toBe("Ana gave Tondo, a release card · Mark gave nothing");
  });

  it("cash only", () => {
    expect(tradeSummary({ a: "s1", b: "s2", aGave: { properties: [], releaseCards: 0, cash: true }, bGave: { properties: [place("Paco")], releaseCards: 0, cash: false } }, n)).toBe("Ana gave cash · Mark gave Paco");
  });
});

describe("what the current player is deciding, and the nudge", () => {
  it("deciding to buy", () => {
    const f = started();
    f.rollTo("s1", "Kuryente Co-op");
    const pub = f.pub();
    expect(pendingAction(pub)).toBe("buy or skip Kuryente Co-op");
    expect(decidingLine(pub)).toBe("Ana is deciding whether to buy Kuryente Co-op");
    expect(nudgeText(pub)).toBe("Ana, it's still your turn: buy or skip Kuryente Co-op on your phone.");
  });

  it("rolling, ending the turn, debt and detention", () => {
    const f = started();
    expect(nudgeText(f.pub())).toBe("Ana, it's still your turn: roll the dice on your phone.");
    expect(decidingLine(f.pub())).toBe("Ana is about to roll");
    f.do("s1", { type: "roll" }, dice(2, 3)); // tax
    expect(pendingAction(f.pub())).toBe("end the turn");
    const d = owesBen();
    expect(pendingAction(d.pub())).toBe("pay or raise the ₱4,340 owed to Ben");
    expect(decidingLine(d.pub())).toBe("Ana is raising ₱4,340 to pay Ben");
    const j = started();
    j.player("s1").detention = 0;
    j.player("s1").position = place("Presinto");
    expect(pendingAction(j.pub())).toBe("try for doubles or pay to leave Presinto");
  });

  it("an offline player's nudge says they are offline instead of telling them to tap", () => {
    const f = started();
    f.player("s1").connected = false;
    expect(nudgeText(f.pub())).toBe("Ana's phone is offline. The game waits for Ana to reconnect and roll the dice.");
  });

  it("nothing outside play", () => {
    const f = started();
    const ended = { ...f.pub(), phase: "ended" } as PublicView;
    expect(nudgeText(ended)).toBeNull();
    expect(decidingLine(ended)).toBeNull();
  });
});

describe("results", () => {
  /** Four players; s1, s4 and s2 go bankrupt in that order; s3 wins. */
  function threeBankrupt(): Fixture {
    const f = started(4);
    const out = (id: string) => {
      const p = f.player(id);
      p.inGame = false;
      p.outReason = "bankrupt";
      p.outOrder = f.state.players.filter((x) => x.outOrder !== null).length + 1;
      p.outDetail = { creditor: "bank", properties: [], owed: null };
    };
    out("s1");
    out("s4");
    out("s2");
    f.state.phase = "ended";
    f.state.winners = ["s3"];
    f.state.endReason = "lastStanding";
    return f;
  }

  it("orders places: winner, then the last to go out", () => {
    const rows = standings(threeBankrupt().pub());
    expect(rows.map((r) => [r.id, r.place])).toEqual([
      ["s3", 1],
      ["s2", 2],
      ["s4", 3],
      ["s1", 4],
    ]);
    expect(rows[1]!.why).toBe("The third to go bankrupt");
    expect(rows[0]!.why).toBe("Last one standing");
  });

  it("the winner's phone and another player's phone", () => {
    const pub = threeBankrupt().pub();
    expect(myResult(pub, "s3")).toEqual({
      title: "PANALO KA!",
      sub: "Congrats, Carla!",
      place: "You finished 1st",
      worth: expect.any(Number),
      why: "Your net worth: cash plus everything you own. Everyone else went bankrupt.",
    });
    expect(myResult(pub, "s2")).toEqual({ title: "PANALO!", sub: "Carla wins!", place: "You finished 2nd", worth: null, why: "You were the third to go bankrupt. Carla outlasted everyone. Good game!" });
  });

  it("a tie at the time limit: both winners share 1st and others name both", () => {
    const f = started(3);
    f.state.phase = "ended";
    f.state.winners = ["s1", "s2"];
    f.state.endReason = "timeLimit";
    const pub = f.pub();
    const rows = standings(pub);
    expect(rows.filter((r) => r.place === 1).map((r) => r.id).sort()).toEqual(["s1", "s2"]);
    expect(rows.find((r) => r.id === "s3")!.why).toMatch(/^Net worth ₱[\d,]+ when time ran out$/);
    expect(myResult(pub, "s1")!.place).toBe("You share 1st with Ben");
    expect(myResult(pub, "s3")!.sub).toBe("Ana and Ben win!");
  });

  it("two players: no third place", () => {
    const f = started(2);
    f.state.phase = "ended";
    f.state.winners = ["s2"];
    f.state.endReason = "lastStanding";
    f.player("s1").inGame = false;
    f.player("s1").outReason = "bankrupt";
    f.player("s1").outOrder = 1;
    expect(standings(f.pub()).map((r) => r.place)).toEqual([1, 2]);
  });

  it("names come from the public view only", () => {
    const f = threeBankrupt();
    expect(names(f)("s3")).toBe("Carla");
  });
});
