import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GoingOut, momentFor, PhoneMomentCard, ResultScreen } from "../src/phone/Moments";
import { started, type Fixture, place } from "./fixtures";

/** s1 lands on Ben's (s2) towers on the light-blue set and cannot pay. */
function bankrupt(n = 3, owned: number[] = [place("Tondo"), place("Paco")]): Fixture {
  const f = started(n);
  for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
  for (const i of owned) f.state.properties[i] = { owner: "s1", level: 0, mortgaged: false };
  f.player("s1").cash = 0;
  f.rollTo("s1", "Sampaloc");
  f.do("s1", { type: "declareBankruptcy", confirmed: true });
  return f;
}

function timeUp(f: Fixture, winners: string[]) {
  f.state.phase = "ended";
  f.state.winners = winners;
  f.state.endReason = "timeLimit";
  return f.pub();
}

describe("phone result screen (finish-look-and-feel 5.1)", () => {
  it("the winner sees PANALO KA!, a drawn crown on their vehicle, and confetti when they saw the end live", () => {
    const f = bankrupt(2);
    const { container } = render(<ResultScreen pub={f.pub()} seat="s2" celebrate reduce={false} />);
    expect(screen.getByText("PANALO KA!")).toBeTruthy();
    expect(screen.getByText("Congrats, Ben!")).toBeTruthy();
    expect(screen.getByText("You finished 1st")).toBeTruthy();
    expect(container.querySelector("svg.result-crown")).not.toBeNull();
    expect(container.querySelector(".phone-confetti")).not.toBeNull();
    expect(screen.getAllByRole("img", { name: "Gold medal" }).length).toBeGreaterThan(0);
  });

  it("no confetti when opened after the end or with reduce motion", () => {
    const late = render(<ResultScreen pub={bankrupt(2).pub()} seat="s2" celebrate={false} reduce={false} />);
    expect(late.container.querySelector(".phone-confetti")).toBeNull();
    late.unmount();
    const reduced = render(<ResultScreen pub={bankrupt(2).pub()} seat="s2" celebrate reduce />);
    expect(reduced.container.querySelector(".phone-confetti")).toBeNull();
  });

  it("everyone else sees who won, their own place and why, with their row highlighted", () => {
    const f = bankrupt(3);
    f.player("s2").cash = 20000;
    f.player("s3").cash = 9000;
    const pub = timeUp(f, ["s2"]);
    const { container } = render(<ResultScreen pub={pub} seat="s3" celebrate reduce={false} />);
    expect(screen.getByText("PANALO!")).toBeTruthy();
    expect(screen.getByText("Ben wins!")).toBeTruthy();
    expect(screen.getByText("You finished 2nd")).toBeTruthy();
    expect(screen.getByText(/That was your net worth when time ran out/)).toBeTruthy();
    expect(container.querySelector(".result-worth")!.textContent).toBe("₱9,000");
    expect(container.querySelector(".phone-confetti")).toBeNull();
    const mine = container.querySelector("li[aria-current='true']")!;
    expect(mine.textContent).toContain("Carla");
    expect(screen.getByLabelText("Final standings").querySelectorAll("li")).toHaveLength(3);
  });

  it("a player who went bankrupt sees the place it earned them", () => {
    const f = bankrupt(3);
    const pub = timeUp(f, ["s2"]);
    render(<ResultScreen pub={pub} seat="s1" celebrate reduce={false} />);
    expect(screen.getByText("You finished 3rd")).toBeTruthy();
    expect(screen.getByText("You were the first to go bankrupt. Good game!")).toBeTruthy();
  });

  it("a tie: both winners share 1st", () => {
    const f = started(3);
    f.player("s1").cash = 15000;
    f.player("s2").cash = 15000;
    const pub = timeUp(f, ["s1", "s2"]);
    render(<ResultScreen pub={pub} seat="s1" celebrate={false} reduce={false} />);
    expect(screen.getByText("You share 1st with Ben")).toBeTruthy();
  });
});

describe("going out on the phone (5.2)", () => {
  it("says why, where things went and that they can keep watching; their actions are refused", () => {
    const f = bankrupt(3);
    render(<GoingOut pub={f.pub()} seat="s1" />);
    expect(screen.getByText("Sira na!")).toBeTruthy();
    expect(screen.getByText("You're out of the game")).toBeTruthy();
    expect(screen.getByText("You owed Ben ₱4,340 rent and couldn't pay it, even after selling everything you could.")).toBeTruthy();
    expect(screen.getByText("All 2 of your properties now belong to Ben, with any cash you had left.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(() => f.do("s1", { type: "offer", to: "s2", give: { properties: [], cash: 0, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } })).toThrow(/refused/);
  });
});

describe("trade card (5.3)", () => {
  function tradeWithCash(mortgaged = false) {
    const f = started(3);
    f.state.properties[place("Tondo")] = { owner: "s1", level: 0, mortgaged: false };
    f.state.properties[place("LRT-1 Carriedo")] = { owner: "s2", level: 0, mortgaged };
    f.do("s1", { type: "offer", to: "s2", give: { properties: [place("Tondo")], cash: 500, releaseCards: [] }, get: { properties: [place("LRT-1 Carriedo")], cash: 0, releaseCards: [] } });
    const offer = f.priv("s1").offers;
    const before = f.pub();
    f.do("s2", { type: "acceptOffer", offer: 1, confirmed: true });
    return { f, offer, before };
  }

  it("the trader who sent the offer sees amounts they gave and got", () => {
    const { f, offer, before } = tradeWithCash();
    const m = momentFor(f.events, f.pub(), "s1", offer, before)!;
    expect(m).toMatchObject({ kind: "traded", gave: { properties: [place("Tondo")], cash: 500 }, got: { properties: [place("LRT-1 Carriedo")], cash: 0 }, fee: null, other: "Ben" });
    render(<PhoneMomentCard moment={m} onClose={() => {}} />);
    expect(screen.getByText("KASUNDUAN!")).toBeTruthy();
    expect(screen.getByRole("group", { name: "You gave" }).textContent).toMatch(/Tondo.*₱500/);
    expect(screen.getByRole("group", { name: "You got" }).textContent).toContain("LRT-1 Carriedo");
    expect(screen.getByRole("button", { name: "Got it" })).toBeTruthy();
  });

  it("the trader who accepted sees it the other way round, and the fee for a mortgaged property with its reason", () => {
    const { f, offer, before } = tradeWithCash(false);
    expect(momentFor(f.events, f.pub(), "s2", offer, before)).toMatchObject({ gave: { properties: [place("LRT-1 Carriedo")], cash: 0 }, got: { properties: [place("Tondo")], cash: 500 } });
    const g = started(3);
    g.state.properties[place("Tondo")] = { owner: "s1", level: 0, mortgaged: true };
    g.state.properties[place("LRT-1 Carriedo")] = { owner: "s2", level: 0, mortgaged: false };
    g.do("s1", { type: "offer", to: "s2", give: { properties: [place("Tondo")], cash: 0, releaseCards: [] }, get: { properties: [place("LRT-1 Carriedo")], cash: 0, releaseCards: [] } });
    const o = g.priv("s2").offers;
    const b = g.pub();
    g.do("s2", { type: "acceptOffer", offer: 1, confirmed: true });
    const m = momentFor(g.events, g.pub(), "s2", o, b)!;
    expect(m.kind === "traded" && m.fee).toEqual({ amount: expect.any(Number), squares: [1] });
    render(<PhoneMomentCard moment={m} onClose={() => {}} />);
    expect(screen.getByText(/Tondo is mortgaged, so the bank takes a 10% fee \(₱\d+\) when it changes hands\./)).toBeTruthy();
  });

  it("everyone else gets a short note with + cash and no amount", () => {
    const { f, before } = tradeWithCash();
    const m = momentFor(f.events, f.pub(), "s3", [], before)!;
    expect(m.kind).toBe("tradeNote");
    render(<PhoneMomentCard moment={m} onClose={() => {}} />);
    const text = screen.getByRole("status").textContent!;
    expect(text).toContain("Ana gave Tondo + cash. Ben gave LRT-1 Carriedo.");
    expect(text).not.toContain("500");
  });
});

describe("creditor's phone (5.4)", () => {
  it("lists what they received and the inherited-mortgage fee", () => {
    const f = started(3);
    for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
    f.state.properties[place("Ermita")] = { owner: "s1", level: 0, mortgaged: true };
    f.player("s1").cash = 0;
    f.rollTo("s1", "Sampaloc");
    const before = f.pub();
    f.do("s1", { type: "declareBankruptcy", confirmed: true });
    const m = momentFor(f.events, f.pub(), "s2", [], before)!;
    expect(m.kind).toBe("received");
    render(<PhoneMomentCard moment={m} onClose={() => {}} />);
    expect(screen.getByText(/Ana went bankrupt owing you, so you received Ermita and Ana's cash\. You paid the bank ₱80/)).toBeTruthy();
  });

  it("nobody else gets the card", () => {
    const f = bankrupt(3);
    expect(momentFor(f.events, f.pub(), "s3", [], null)).toBeNull();
  });
});
