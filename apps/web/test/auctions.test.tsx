import { act as rAct, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DUR, fromPublic, planTimeline } from "../src/anim/plan";
import { Animator } from "../src/anim/player";
import { AuctionStage } from "../src/board/AuctionStage";
import { CenterPanel } from "../src/board/BoardApp";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { HelpTopics } from "../src/help/HelpTopics";
import { turnTimerRunning } from "../src/lib/clocks";
import { boardHint, nextStep } from "../src/lib/explain";
import { describeEvent, nameOf, nudgeText, REASON_TEXT } from "../src/lib/format";
import { newsFor } from "../src/lib/news";
import { whyNot } from "../src/lib/property";
import { AuctionCard } from "../src/phone/AuctionCard";
import { GameSettings } from "../src/phone/GameSettings";
import { Hand } from "../src/phone/Hand";
import { Trade } from "../src/phone/Trade";
import { effectFor } from "../src/sound/sfx";
import { fakeAct, lobby, place, started, type Fixture } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const PASAY = place("Pasay");
/** Ana lands on Pasay and doesn't buy it. */
const running = (n = 4) => started(n, true).rollTo("s1", "Pasay").do("s1", { type: "decline" });
const bid = (f: Fixture, seat: string, amount: number) => f.do(seat, { type: "bid", square: f.state.auction!.square, amount });
const card = (f: Fixture, seat: string, act = fakeAct(), ms = 9000) => {
  const r = render(
    <ConfirmProvider>
      <AuctionCard pub={f.pub()} priv={f.priv(seat)} act={act} ms={ms} />
    </ConfirmProvider>,
  );
  return { act, ...r };
};
const says = () => document.querySelector(".auction-says")!.textContent;
const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const off = (b: HTMLElement) => b.getAttribute("aria-disabled") === "true";

describe("the phone in an auction", () => {
  it("says why it is on, the price and how it is won, and offers three bids", async () => {
    const f = running();
    const { act } = card(f, "s2");
    expect(screen.getByText("Ana didn't buy it, so anyone can bid.")).toBeTruthy();
    expect(screen.getByText("Price ₱1,800")).toBeTruthy();
    expect(says()).toBe("Be the first to bid. The highest bid wins!");
    expect(["+₱100Bid ₱100", "+₱500Bid ₱500", "+₱1,000Bid ₱1,000"].every((t) => btn(t))).toBe(true);
    await rAct(async () => void fireEvent.click(btn("+₱500Bid ₱500")));
    expect(act).toHaveBeenCalledWith({ type: "bid", square: PASAY, amount: 500 });
  });

  it("tells the player who didn't buy that they can bid too", () => {
    card(running(), "s1");
    expect(screen.getByText("You didn't buy it, so anyone can bid. You too!")).toBeTruthy();
  });

  it("cash promised in an agreed trade can't be bid, and only this phone says how much", () => {
    const f = started(4, true);
    f.player("s2").cash = 900;
    f.do("s2", { type: "offer", to: "s3", give: { properties: [], cash: 500, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } }).do("s3", { type: "acceptOffer", offer: 1, confirmed: true });
    f.rollTo("s1", "Pasay").do("s1", { type: "decline" });
    card(f, "s2");
    expect(off(btn(/Bid ₱100/))).toBe(false);
    expect(off(btn(/Bid ₱500/))).toBe(true);
    expect(document.querySelector(".auction-foot")!.textContent).toContain("You have ₱900, and ₱500 is promised in a trade");
    cleanup();
    card(f, "s3");
    expect(document.body.textContent).not.toContain("promised");
  });

  it("outbid: says who leads and offers more", () => {
    card(bid(running(), "s3", 500), "s2");
    expect(says()).toBe("Carla has the highest bid. Bid more to win it!");
    expect(off(btn(/Bid ₱600/))).toBe(false);
  });

  it("the highest bidder keeps the buttons in place, unusable, with the reason", () => {
    const { act } = card(bid(running(), "s3", 500), "s3");
    expect(says()).toBe("You have the highest bid!");
    fireEvent.click(btn(/Bid ₱600/));
    expect(act).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("You already have the highest bid.");
  });

  it("can't bid more: only the buttons they can pay for, and a plain line when there are none", () => {
    const f = bid(running(), "s3", 500);
    f.player("s2").cash = 700;
    const one = card(f, "s2");
    expect(off(btn(/Bid ₱600/))).toBe(false);
    expect(off(btn(/Bid ₱1,000/))).toBe(true);
    one.unmount();
    f.player("s2").cash = 550;
    card(f, "s2");
    expect(says()).toBe("You can't bid more. The next bid is ₱600.");
    expect(screen.queryByRole("button", { name: /Bid ₱/ })).toBeNull();
  });

  it("passing, and owing money", async () => {
    const f = running();
    const { act, unmount } = card(f, "s2");
    await rAct(async () => void fireEvent.click(btn("I'm out")));
    expect(act).toHaveBeenCalledWith({ type: "passAuction", square: PASAY });
    unmount();
    const passed = card(f.do("s2", { type: "passAuction", square: PASAY }), "s2");
    expect(says()).toBe("You're out of this auction.");
    expect(screen.queryByRole("button", { name: "I'm out" })).toBeNull();
    passed.unmount();
    f.player("s4").debt = { amount: 500, creditor: "bank", for: "tax" } as never;
    card(f, "s4");
    expect(says()).toBe("You owe money, so you can watch but not bid. Pay it after the auction.");
  });

  it("names the bid that somebody else was faster with", async () => {
    card(running(), "s2", fakeAct({ ok: false, reason: "bid_taken" }));
    await rAct(async () => void fireEvent.click(btn("+₱500Bid ₱500")));
    expect(screen.getByRole("alert").textContent).toBe("₱500 was already bid. Try again with more.");
  });

  it("takes no tap in its first moment, because it pushes the screen down", () => {
    vi.useFakeTimers();
    card(running(), "s2");
    expect(document.querySelector(".tap-shield")).toBeTruthy();
    rAct(() => void vi.advanceTimersByTime(600));
    expect(document.querySelector(".tap-shield")).toBeNull();
  });

  it("waits while the game is paused", () => {
    const { act } = card(running().do("s1", { type: "pause" }), "s2");
    fireEvent.click(btn(/Bid ₱500/));
    expect(act).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("The game is paused.");
  });

  it("only the host can skip the rest, after a question", async () => {
    const f = broke();
    const guest = card(f, "s2");
    expect(screen.getByText("1 of 3")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Skip/ })).toBeNull();
    guest.unmount();
    const { act } = card(f, "s1");
    fireEvent.click(btn("Skip the rest (2)"));
    expect(act).not.toHaveBeenCalled();
    await rAct(async () => void fireEvent.click(btn("Skip the rest")));
    expect(act).toHaveBeenCalledWith({ type: "skipAuctions", confirmed: true });
  });
});

/** Dodong goes bankrupt to the bank with three places. */
function broke(): Fixture {
  const f = started(4, true);
  f.state.turn!.player = "s4";
  for (const n of ["Tondo", "Paco", "Cubao"]) f.state.properties[place(n)] = { owner: "s4", level: 0, mortgaged: false };
  f.player("s4").cash = 100;
  f.rollTo("s4", "Traffic Fine");
  return f.do("s4", { type: "declareBankruptcy", confirmed: true });
}

describe("the board in an auction", () => {
  it("shows the place, price, highest bid, who holds it, the time and what to do, and never who can't pay", () => {
    const f = bid(running(), "s3", 500);
    const rich = render(<AuctionStage pub={f.pub()} ms={8000} />).container.innerHTML;
    for (const t of ["Pasay", "₱1,800", "₱500", "Carla", "Bid on your phone. Highest bid wins!", "8 seconds left"]) expect(rich).toContain(t);
    cleanup();
    f.player("s2").cash = 10;
    expect(render(<AuctionStage pub={f.pub()} ms={8000} />).container.innerHTML).toBe(rich);
  });

  it("takes the middle of the board, also for a board opened in the middle of it", () => {
    const f = running();
    render(<CenterPanel pub={f.pub()} auctionClock={{ ms: 9000, at: Date.now(), running: false, hold: 0 }} />);
    expect(screen.getByRole("region", { name: "Auction: Pasay" })).toBeTruthy();
    expect(document.querySelector("[data-turn-banner]")).toBeNull();
  });

  it("plays start, bids and the result, with a sound for each", () => {
    const f = started(4, true).rollTo("s1", "Pasay");
    let shown = fromPublic(f.pub());
    const kinds: string[] = [];
    const step = () => {
      const plan = planTimeline(f.events, shown);
      expect(plan.resync).toBe(false);
      for (const s of plan.steps) kinds.push(`${s.kind}:${effectFor(s)}`);
      shown = fromPublic(f.pub(), shown);
    };
    f.do("s1", { type: "decline" });
    step();
    bid(f, "s3", 500);
    step();
    for (const s of ["s1", "s2", "s4"]) {
      f.do(s, { type: "passAuction", square: PASAY });
      step();
    }
    expect(kinds).toEqual(["auction:auction", "bid:bid", "sold:stamp"]);
    expect(effectFor({ kind: "sold", square: PASAY, player: null, amount: 0, ms: 1 })).toBe("unsold");
  });

  it.each(["full", "simple"] as const)("says who won and for how much at %s motion, then goes back to the turn", async (level) => {
    const f = bid(running(), "s3", 500);
    for (const s of ["s1", "s2"]) f.do(s, { type: "passAuction", square: PASAY });
    const seen: string[] = [];
    let end: () => void = () => {};
    const a = new Animator({ play: () => new Promise((r) => (end = r)) }, (s) => seen.push(s.sold ? `sold ${s.sold.amount}` : s.pub.auction ? "auction" : "turn"), { level });
    a.receive(f.pub(), [], true);
    f.do("s4", { type: "passAuction", square: PASAY });
    a.receive(f.pub(), f.events);
    render(<CenterPanel pub={f.pub()} shown={a.shown!} />);
    expect(screen.getByRole("status", { name: "The auction is over" }).textContent).toContain("Carlawon Pasay for₱500");
    end();
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toEqual(["auction", "sold 500", "turn"]);
  });

  it("a bankruptcy before an auction keeps its words and says what is next", () => {
    const f = broke();
    const steps = planTimeline(f.events, fromPublic(f.pub())).steps;
    expect(steps.map((s) => s.kind)).toEqual(["bankrupt", "auction"]);
    expect(steps[0]).toMatchObject({ short: true, auctioned: true, ms: DUR.bankruptBeforeAuction });
  });
});

describe("the words around it", () => {
  it("history tells the start and the end, not each bid", () => {
    const f = running();
    const say = (f: Fixture) => f.events.map((e) => describeEvent(e, nameOf(f.pub()))).filter(Boolean);
    expect(say(f)).toEqual(["Ana didn't buy Pasay", "Pasay is up for auction"]);
    expect(say(bid(f, "s3", 500))).toEqual([]);
    for (const s of ["s1", "s2", "s4"]) f.do(s, { type: "passAuction", square: PASAY });
    expect(say(f)).toEqual(["Carla won the auction for Pasay: ₱500"]);
  });

  it("news: the winner hears it as theirs, and nobody bidding is told to all", () => {
    const f = bid(running(), "s3", 500);
    for (const s of ["s1", "s2", "s4"]) f.do(s, { type: "passAuction", square: PASAY });
    expect(newsFor(f.events, f.pub(), "s3")[0]).toMatchObject({ mine: true, title: "You won the auction!", amount: -500 });
    expect(newsFor(f.events, f.pub(), "s2")[0]).toMatchObject({ mine: false, text: "Carla won the auction for Pasay: ₱500." });
    const g = running();
    for (const s of ["s1", "s2", "s3", "s4"]) g.do(s, { type: "passAuction", square: PASAY });
    expect(newsFor(g.events, g.pub(), "s2")[0]!.text).toBe("Nobody wanted Pasay, so it stays with the bank.");
  });

  it("the highest bidder leaves: every screen says why it starts again", () => {
    const f = bid(running(), "s3", 500).do("s3", { type: "leave", confirmed: true });
    card(f, "s2");
    expect(screen.getByText("Carla had the highest bid and left, so bidding starts again.")).toBeTruthy();
    cleanup();
    expect(render(<AuctionStage pub={f.pub()} ms={15000} />).container.textContent).toContain("Carla had the highest bid and left");
  });

  it("everything else waits: the turn buttons, the turn timer, the nudge, building and trading", () => {
    const f = running();
    const pub = f.pub();
    render(
      <ConfirmProvider>
        <Hand pub={pub} priv={f.priv("s1")} act={fakeAct()} goTo={() => {}} />
      </ConfirmProvider>,
    );
    expect(document.querySelectorAll(".actions button").length).toBe(0);
    expect(nextStep(pub, "s1")).toBe("The auction comes first. Your turn goes on after it.");
    expect(turnTimerRunning(pub)).toBe(false);
    expect(nudgeText(pub)).toBeNull();
    expect(boardHint(pub)).toBeNull();
    expect(whyNot("mortgage", place("Tondo"), pub, f.priv("s1"))?.code).toBe("auction_running");
    cleanup();
    render(
      <ConfirmProvider>
        <Trade pub={pub} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(screen.getByText("The auction comes first. You can trade again when it is over.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Trade with Ben" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("the phone says before the choice what happens to a place they don't buy", () => {
    const on = started(3, true).rollTo("s1", "Pasay");
    expect(nextStep(on.pub(), "s1")).toBe("Buy Pasay for ₱1,800. If you don't, everyone can bid for it, you too.");
    const none = started(3).rollTo("s1", "Pasay");
    expect(nextStep(none.pub(), "s1")).toBe("Buy Pasay for ₱1,800, or don't buy and it stays unowned.");
  });

  it("has words for every refusal", () => {
    for (const r of ["auction_running", "auction_over", "bid_invalid", "bid_too_low", "bid_taken", "highest_bidder", "already_passed", "nothing_to_skip"]) expect(REASON_TEXT[r], r).toBeTruthy();
    expect(REASON_TEXT.auction_over).toBe("The auction is over.");
  });
});

describe("the setting", () => {
  it("is explained to everyone, and only the host can change it", () => {
    const f = lobby(2);
    const act = vi.fn();
    const { rerender } = render(<GameSettings pub={f.pub()} isHost act={act} />);
    expect(screen.getByText("When a player doesn't buy a place, everyone can bid for it.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Auctions"), { target: { value: "off" } });
    expect(act).toHaveBeenCalledWith({ type: "setSettings", auctions: false });
    f.do("s1", { type: "setSettings", auctions: false });
    rerender(<GameSettings pub={f.pub()} isHost={false} act={act} />);
    expect(screen.getByText("When a player doesn't buy a place, it stays unowned.")).toBeTruthy();
    expect(screen.queryByLabelText("Auctions")).toBeNull();
  });

  it("the help topic says when the host turned it off", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const open = (auctions: boolean) => {
      render(<HelpTopics auctions={auctions} myTurn={false} hostLang="en" onClose={() => {}} goToHand={() => {}} />);
      fireEvent.click(screen.getByRole("button", { name: /Auction/ }));
    };
    open(true);
    expect(screen.queryByText(/turned auctions off/)).toBeNull();
    cleanup();
    open(false);
    expect(screen.getByText(/The host turned auctions off/)).toBeTruthy();
  });
});
