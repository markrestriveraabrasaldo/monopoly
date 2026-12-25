import { describe, expect, it, onTestFinished } from "vitest";
import { RULE_SWITCHES } from "../src/types";
import { manilaContent as C } from "../src/content/manila";
import { netWorth, upgradeState } from "../src/engine";
import { publicView } from "../src/views";
import { diceSeq, place, started, types } from "./helpers";

/** This test checks the timer while raising money, which RULE_SWITCHES turns off in play. */
function oldDebtTimer(): void {
  RULE_SWITCHES.debtStopsTurnTimer = false;
  onTestFinished(() => {
    RULE_SWITCHES.debtStopsTurnTimer = true;
  });
}

const START = C.startingCash;

function inDebtToP2(cash = 1000) {
  const g = started(3);
  g.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
  g.prop(place("Sampaloc")).level = 5;
  g.prop(place("Santa Mesa")).level = 5;
  g.prop(place("Quiapo")).level = 5;
  g.p("p1").cash = cash;
  g.rollTo(place("Sampaloc")); // owes 4340
  return g;
}

describe("debt settlement", () => {
  it("says whether a bankrupt player could still have raised money", () => {
    const chose = inDebtToP2();
    chose.give("p1", place("Tondo"));
    expect(chose.do("p1", { type: "declareBankruptcy", confirmed: true }).find((e) => e.type === "out")).toMatchObject({ couldRaise: true });
    expect(publicView(chose.state).players.find((p) => p.id === "p1")!.outDetail).toMatchObject({ couldRaise: true });
    const broke = inDebtToP2();
    broke.give("p1", place("Tondo"));
    broke.prop(place("Tondo")).mortgaged = true;
    expect(broke.do("p1", { type: "declareBankruptcy", confirmed: true }).find((e) => e.type === "out")).toMatchObject({ couldRaise: false });
  });

  it("rent waits until the player chooses to pay, and is paid once", () => {
    const g = inDebtToP2(1200);
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City")); // mortgage values 1600 each
    g.refuse("p1", { type: "payDebt" }, "not_enough_cash");
    g.do("p1", { type: "mortgage", square: place("Salcedo Village"), confirmed: true });
    const ev = g.do("p1", { type: "mortgage", square: place("Bonifacio Global City"), confirmed: true });
    expect(types(ev)).toEqual(["mortgaged"]);
    expect(g.p("p1")).toMatchObject({ cash: 4400, debt: { amount: 4340, for: "rent", square: place("Sampaloc") } });
    expect(g.p("p2").cash).toBe(START);
    g.refuse("p1", { type: "endTurn" }, "in_debt");
    g.refuse("p2", { type: "payDebt" }, "not_your_turn");
    g.refuse(null, { type: "payDebt" });
    const paid = g.do("p1", { type: "payDebt" });
    expect(paid).toEqual([{ type: "debtPaid", player: "p1", creditor: "p2", amount: 4340 }]);
    expect([g.p("p1").cash, g.p("p2").cash]).toEqual([60, START + 4340]);
    g.refuse("p1", { type: "payDebt" }, "not_in_debt");
    g.do("p1", { type: "endTurn" });
  });

  it("after paying, doubles still give the player their next roll", () => {
    const g = started(3);
    g.give("p2", place("Santa Mesa"));
    g.prop(place("Santa Mesa")).level = 5;
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City"), place("Forbes Park"));
    g.p("p1").cash = 1200;
    g.rollTo(place("Santa Mesa"), 4, 4);
    for (const square of [place("Salcedo Village"), place("Bonifacio Global City")]) g.do("p1", { type: "mortgage", square, confirmed: true });
    const owed = g.p("p1").debt!.amount;
    g.p("p1").cash = owed;
    g.do("p1", { type: "payDebt" });
    expect(g.p("p1").cash).toBe(0);
    expect(g.state.turn!.rollOwed).toBe(true);
    g.roll(1, 2);
  });

  it("rent the player can afford is still paid on landing", () => {
    const g = inDebtToP2(4340);
    expect(g.events).toContainEqual({ type: "rentPaid", from: "p1", to: "p2", square: place("Sampaloc"), amount: 4340 });
    expect(g.p("p1").debt).toBeNull();
    g.refuse("p1", { type: "payDebt" }, "not_in_debt");
  });

  it("any other debt is still paid by itself once covered", () => {
    const g = started(3);
    const tax = C.squares.find((q) => q.kind === "tax")!;
    g.setPos("p1", tax.index - 3);
    g.p("p1").cash = 0;
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City"), place("Forbes Park"));
    g.roll(1, 2);
    expect(g.p("p1").debt).toMatchObject({ creditor: "bank", for: "tax" });
    const paid = ["Salcedo Village", "Bonifacio Global City", "Forbes Park"].map(place).flatMap((square) => (g.p("p1").debt ? g.do("p1", { type: "mortgage", square, confirmed: true }) : []));
    expect(types(paid)).toContain("debtPaid");
    expect(g.p("p1").debt).toBeNull();
  });

  it("a player who holds enough can't declare bankruptcy", () => {
    const g = inDebtToP2();
    g.p("p1").cash = 4340;
    g.refuse("p1", { type: "declareBankruptcy", confirmed: true }, "can_pay");
    g.p("p1").cash = 4339;
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(g.p("p1").inGame).toBe(false);
  });

  it.each(["timer", "host"] as const)("the %s pays rent already raised and sells nothing more", (by) => {
    oldDebtTimer();
    const g = inDebtToP2();
    g.give("p1", place("Binondo"), place("Intramuros"), place("Ermita"));
    g.prop(place("Ermita")).level = 1;
    g.p("p1").cash = 5000;
    if (by === "timer") g.tick(150_000);
    else {
      g.do(null, { type: "disconnect", seat: "p1" });
      g.do(g.state.host, { type: "skipTurn" });
    }
    expect(g.p("p1")).toMatchObject({ inGame: true, cash: 660, debt: null });
    expect([g.prop(place("Binondo")).mortgaged, g.prop(place("Intramuros")).mortgaged, g.prop(place("Ermita")).level]).toEqual([false, false, 1]);
    expect(g.turnPlayer).toBe("p2");
  });

  it("refuses rolling and ending the turn while in debt", () => {
    const g = inDebtToP2();
    g.refuse("p1", { type: "endTurn" }, "in_debt");
    g.refuse("p1", { type: "roll" }, "in_debt");
  });

  it("liquidates in a fixed order when the timer runs out, then declares bankruptcy if still short", () => {
    oldDebtTimer();
    const g = inDebtToP2();
    g.give("p1", place("Binondo"), place("Intramuros"), place("Ermita"));
    g.prop(place("Ermita")).level = 1; // sells for 500
    g.tick(150_000);
    // sold 1 building (+500) and mortgaged 12, 13, 15 (+700 +700 +800): 1000 + 2700 = 3700 < 4340
    expect(g.p("p1").inGame).toBe(false);
    expect(g.prop(place("Binondo")).owner).toBe("p2");
    expect(g.turnPlayer).toBe("p2");

    const h = inDebtToP2(3000);
    h.give("p1", place("Binondo"), place("Intramuros"));
    h.tick(150_000);
    // 3000 + 700 + 700 = 4400 covers 4340
    expect(h.p("p1").inGame).toBe(true);
    expect(h.p("p1").cash).toBe(60);
    expect(h.prop(place("Binondo")).mortgaged).toBe(true);
    expect(h.prop(place("Intramuros")).mortgaged).toBe(true);
  });
});

describe("bankruptcy", () => {
  it("passes everything to a player creditor, selling buildings and keeping mortgages", () => {
    const g = inDebtToP2();
    g.give("p1", place("Tondo"), place("Paco"), place("Pandacan"), place("LRT-1 Carriedo"));
    g.prop(place("Tondo")).level = 1;
    g.prop(place("Paco")).level = 1;
    g.prop(place("Pandacan")).level = 1;
    g.prop(place("LRT-1 Carriedo")).mortgaged = true;
    g.p("p1").releaseCards = ["s8"];
    g.refuse("p1", { type: "declareBankruptcy" }, "needs_confirmation");
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(ev).toContainEqual({ type: "out", player: "p1", reason: "bankrupt", creditor: "p2", properties: [place("Tondo"), place("Paco"), place("Pandacan"), place("LRT-1 Carriedo")], owed: { amount: 4340, for: "rent", square: place("Sampaloc") }, couldRaise: true });
    expect(g.p("p1").outDetail).toEqual({ creditor: "p2", properties: [place("Tondo"), place("Paco"), place("Pandacan"), place("LRT-1 Carriedo")], owed: { amount: 4340, for: "rent", square: place("Sampaloc") }, couldRaise: true });
    expect(g.prop(place("Tondo"))).toMatchObject({ owner: "p2", level: 0 });
    expect(g.prop(place("LRT-1 Carriedo"))).toMatchObject({ owner: "p2", mortgaged: true });
    // Classic rule: p2 pays the bank 10% of the mortgage value of square 6, which stays mortgaged.
    expect(ev).toContainEqual({ type: "paidBank", player: "p2", amount: 100, reason: "inheritFee" });
    expect(g.p("p2").cash).toBe(START + 1000 + 750 - 100);
    expect(g.p("p2").releaseCards).toEqual(["s8"]);
    expect(g.p("p1").cash).toBe(0);
    expect(g.turnPlayer).toBe("p2");
  });

  it("passes the turn to the next player in order, not back to the first", () => {
    const g = started(4);
    g.roll(1, 3);
    g.do("p1", { type: "decline" });
    g.do("p1", { type: "endTurn" });
    g.give("p4", place("Sampaloc"));
    g.prop(place("Sampaloc")).level = 5;
    g.p("p2").cash = 10;
    g.rollTo(place("Sampaloc"));
    g.do("p2", { type: "declareBankruptcy", confirmed: true });
    expect(g.turnPlayer).toBe("p3");
  });

  it("passes the turn to the next player when the current player leaves", () => {
    const g = started(4);
    g.roll(1, 3);
    g.do("p1", { type: "decline" });
    g.do("p1", { type: "endTurn" });
    g.do("p2", { type: "leave", confirmed: true });
    expect(g.turnPlayer).toBe("p3");
  });

  it("returns properties to the bank when the creditor is the bank", () => {
    const g = started(3);
    g.give("p1", place("Tondo"), place("Paco"), place("Pandacan"));
    g.prop(place("Tondo")).level = 2;
    g.prop(place("Paco")).mortgaged = true;
    g.p("p1").cash = 100;
    g.roll(2, 3); // tax 2000
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    for (const i of [place("Tondo"), place("Paco"), place("Pandacan")]) expect(g.prop(i)).toEqual({ owner: null, level: 0, mortgaged: false });
  });

  it("refuses declaring bankruptcy when not in debt or on behalf of someone else", () => {
    const g = started(3);
    g.refuse("p1", { type: "declareBankruptcy", confirmed: true }, "not_in_debt");
    const h = inDebtToP2();
    h.refuse("p2", { type: "declareBankruptcy", confirmed: true }, "not_your_turn");
    expect(h.p("p1").inGame).toBe(true);
  });
});

describe("last player standing", () => {
  it("ends the game when one player remains and refuses later actions", () => {
    const g = started(2);
    g.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    g.prop(place("Sampaloc")).level = 5;
    g.p("p1").cash = 10;
    g.rollTo(place("Sampaloc"));
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(ev.at(-1)).toEqual({ type: "ended", winners: ["p2"], reason: "lastStanding" });
    expect(g.state.phase).toBe("ended");
    g.refuse("p2", { type: "roll" }, "game_over");
    g.refuse("p2", { type: "endTurn" }, "game_over");
  });
});

describe("time limit", () => {
  it("marks the final turn and ends when that turn finishes, richest by net worth wins", () => {
    const g = started(3, { turnSeconds: 0, timeLimitMinutes: 30 });
    g.give("p2", place("Salcedo Village")); // +3200 net worth
    g.tick(30 * 60_000);
    expect(g.state.finalTurn).toBe(true);
    expect(g.state.phase).toBe("playing");
    g.roll(2, 3);
    const ev = g.do("p1", { type: "endTurn" });
    expect(ev.at(-1)).toEqual({ type: "ended", winners: ["p2"], reason: "timeLimit" });
  });

  it("shows no clock with no limit", () => {
    const g = started(3, { timeLimitMinutes: 0, turnSeconds: 0 });
    g.tick(5 * 60 * 60_000);
    expect(g.state.clocks.gameRemainingMs).toBeNull();
    expect(g.state.finalTurn).toBe(false);
  });

  it("does not let a client change the clock", () => {
    const g = started(3);
    g.refuse("p1", { type: "tick" }, "not_allowed");
    g.refuse("p1", { type: "setSettings", timeLimitMinutes: 120 }, "wrong_phase");
  });

  it("computes net worth from cash, property value and building cost", () => {
    const g = started(3);
    g.give("p1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    g.prop(place("Sampaloc")).level = 2; // 2 x 750
    g.prop(place("Santa Mesa")).mortgaged = true; // half of 1000
    expect(netWorth(g.state, "p1")).toBe(START + 1000 + 500 + 1200 + 1500);
  });

  it("declares joint winners on a tie", () => {
    const g = started(3, { turnSeconds: 0, timeLimitMinutes: 30 });
    g.p("p3").cash = 1;
    g.tick(30 * 60_000);
    g.roll(2, 3);
    g.p("p1").cash = START;
    const ev = g.do("p1", { type: "endTurn" });
    expect(ev.at(-1)).toEqual({ type: "ended", winners: ["p1", "p2"], reason: "timeLimit" });
    expect(types(ev)).toContain("ended");
  });
});

/** p1 (on turn) owes rent to p3, who is not next: order is p1, p2, p3, p4. */
function inDebtToP3() {
  const g = started(4);
  g.give("p3", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
  for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) g.prop(i).level = 5;
  g.p("p1").cash = 0;
  g.rollTo(place("Sampaloc")); // owes 4340 to p3
  return g;
}

describe("inherited mortgages (classic rule)", () => {
  it("charges the creditor 10% of each inherited mortgage value, after the bankrupt player's cash arrives", () => {
    const g = inDebtToP3();
    g.give("p1", place("Ermita"), place("Malate")); // Ermita (mortgage 800) mortgaged, Malate not
    g.prop(place("Ermita")).mortgaged = true;
    g.p("p1").cash = 50;
    const before = g.p("p3").cash;
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(ev).toContainEqual({ type: "paidBank", player: "p3", amount: 80, reason: "inheritFee" });
    expect(g.prop(place("Ermita"))).toMatchObject({ owner: "p3", mortgaged: true });
    expect(g.prop(place("Malate"))).toMatchObject({ owner: "p3", mortgaged: false });
    expect(g.p("p3").cash).toBe(before + 50 - 80);
    expect(g.p("p3").debt).toBeNull();
  });

  it("charges nothing when no inherited property is mortgaged", () => {
    const g = inDebtToP3();
    g.give("p1", place("Malate"));
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(types(ev)).not.toContain("paidBank");
  });

  it("charges nothing when the bank is the creditor", () => {
    const g = started(3);
    g.give("p1", place("Ermita"));
    g.prop(place("Ermita")).mortgaged = true;
    g.p("p1").cash = 100;
    const ev = g.roll(2, 3); // tax 2000, more than p1 has
    expect(ev).toContainEqual(expect.objectContaining({ type: "inDebt", player: "p1", creditor: "bank" }));
    const out = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(out.filter((e) => e.type === "paidBank")).toEqual([]);
    expect(g.prop(place("Ermita"))).toMatchObject({ owner: null, mortgaged: false });
  });

  it("puts a creditor who cannot pay the fee into debt settlement owing the bank, off their turn", () => {
    const g = inDebtToP3();
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City")); // mortgage values 1600 each: fees 160 + 160
    g.prop(place("Salcedo Village")).mortgaged = true;
    g.prop(place("Bonifacio Global City")).mortgaged = true;
    g.p("p3").cash = 100;
    g.give("p3", place("Malate")); // something p3 can mortgage (Malate, mortgage value 900)
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(ev).toContainEqual({ type: "inDebt", player: "p3", creditor: "bank", amount: 320, for: "inheritFee" });
    expect(g.p("p3").debt).toMatchObject({ creditor: "bank", amount: 320 });
    expect(g.turnPlayer).toBe("p2");
    expect(g.state.turn!.player).not.toBe("p3");

    // Other devices cannot settle, mortgage for, or declare bankruptcy on p3's behalf.
    g.refuse("p2", { type: "mortgage", square: place("Malate"), confirmed: true }, "not_owner");
    g.refuse("p4", { type: "declareBankruptcy", confirmed: true }, "not_your_turn");

    // p3 mortgages off-turn; the debt is paid automatically once cash covers it.
    const paid = g.do("p3", { type: "mortgage", square: place("Malate"), confirmed: true });
    expect(paid).toContainEqual({ type: "debtPaid", player: "p3", creditor: "bank", amount: 320 });
    expect(g.p("p3").debt).toBeNull();
    expect(g.turnPlayer).toBe("p2");
  });

  it("keeps a creditor in fee debt from rolling on their turn until it is paid", () => {
    const g = inDebtToP3();
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City"));
    g.prop(place("Salcedo Village")).mortgaged = true;
    g.prop(place("Bonifacio Global City")).mortgaged = true;
    g.p("p3").cash = 0;
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    g.do("p2", { type: "roll" }, diceSeq(1, 2));
    while (g.turnPlayer === "p2") {
      if (g.state.turn!.pendingBuy !== null) g.do("p2", { type: "decline" });
      else g.do("p2", { type: "endTurn" });
    }
    expect(g.turnPlayer).toBe("p3");
    expect(g.p("p3").debt).toMatchObject({ creditor: "bank", amount: 320 });
    g.refuse("p3", { type: "roll" }, "in_debt");
    g.refuse("p3", { type: "endTurn" }, "in_debt");
  });

  it("lets the turn timer settle the fee, or make the creditor bankrupt to the bank", () => {
    oldDebtTimer();
    const g = started(4, { turnSeconds: 60 });
    g.give("p3", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) g.prop(i).level = 5;
    g.p("p1").cash = 0;
    g.rollTo(place("Sampaloc"));
    g.give("p1", place("Salcedo Village"), place("Bonifacio Global City"));
    g.prop(place("Salcedo Village")).mortgaged = true;
    g.prop(place("Bonifacio Global City")).mortgaged = true;
    g.p("p3").cash = 0;
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    // p3 owns 31, 34 (already mortgaged) and 7, 8, 10 with buildings: selling raises plenty.
    g.tick(60_000); // p2's turn runs out
    expect(g.turnPlayer).toBe("p3");
    g.tick(60_000); // p3's turn runs out: liquidation pays the fee
    expect(g.p("p3").debt).toBeNull();
    expect(g.p("p3").inGame).toBe(true);
  });

  it("does not charge the fee when the bankruptcy ends the game", () => {
    const g = started(2);
    g.give("p2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) g.prop(i).level = 5;
    g.p("p1").cash = 0;
    g.give("p1", place("Ermita"));
    g.prop(place("Ermita")).mortgaged = true;
    g.rollTo(place("Sampaloc"));
    const ev = g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(types(ev)).toContain("ended");
    expect(ev.filter((e) => e.type === "paidBank")).toEqual([]);
  });
});

describe("saved games from before debt moved to the player", () => {
  it("moves a turn's debt onto the current player", () => {
    const g = inDebtToP3();
    const old = JSON.parse(JSON.stringify(g.state));
    const debt = old.players[0].debt;
    for (const p of old.players) delete p.debt;
    old.turn.debt = debt;
    const s = upgradeState(old);
    expect(s.players[0]!.debt).toEqual(debt);
    expect(s.players[1]!.debt).toBeNull();
    expect("debt" in s.turn!).toBe(false);
  });
});

describe("order of going out (for the result screens)", () => {
  it("numbers players in the order they went out, publicly", () => {
    const g = inDebtToP3();
    expect(g.p("p1").outOrder).toBeNull();
    g.do("p1", { type: "declareBankruptcy", confirmed: true });
    expect(g.p("p1").outOrder).toBe(1);
    g.p("p2").cash = 0;
    g.rollTo(place("Sampaloc")); // p2 lands on a p3 tower
    g.do("p2", { type: "declareBankruptcy", confirmed: true });
    expect(g.p("p2").outOrder).toBe(2);
    expect(publicView(g.state).players.find((p) => p.id === "p2")!.outOrder).toBe(2);
  });
});
