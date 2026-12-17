import type { Action, Bundle, PublicView } from "@mte/engine";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CenterPanel } from "../src/board/BoardApp";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { describeEvent, nameOf, tradingLine } from "../src/lib/format";
import { momentFor, momentsFor } from "../src/phone/Moments";
import { OFFER_VIBRATION, OfferNotice, SHIELD_MS, useOfferArrivals } from "../src/phone/OfferNotice";
import { Trade } from "../src/phone/Trade";
import { TurnSign } from "../src/phone/TurnSign";
import { SIGN_MS, useTurnPulse } from "../src/phone/useTurnPulse";
import { fakeAct, started, type Fixture, place } from "./fixtures";

const b = (properties: number[] = [], cash = 0): Bundle => ({ properties, cash, releaseCards: [] });
const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

/** Ana (s1) is on turn and owns Tondo and Sampaloc; Ben owns Santa Mesa; Carla owns LRT-1. */
function game(): Fixture {
  const f = started(4);
  for (const [sq, owner] of [[place("Tondo"), "s1"], [place("Sampaloc"), "s1"], [place("Santa Mesa"), "s2"], [place("LRT-1 Carriedo"), "s3"]] as const) f.state.properties[sq] = { owner, level: 0, mortgaged: false };
  return f;
}
const offer = (to: string, give: Bundle, get: Bundle): Action => ({ type: "offer", to, give, get });
const ui = (f: Fixture, seat: string, a = fakeAct()) => (
  <ConfirmProvider>
    <Trade pub={f.pub()} priv={f.priv(seat)} act={a} />
  </ConfirmProvider>
);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Trade tab with several offers", () => {
  const two = () => game().do("s2", offer("s1", b([], 2500), b([place("Tondo")]))).do("s3", offer("s1", b([place("LRT-1 Carriedo")], 1500), b([place("Tondo")])));

  it("lists each offer with its own buttons, and an answer names that offer", () => {
    const f = two();
    const a = fakeAct();
    render(ui(f, "s1", a));
    expect(screen.getAllByRole("group").map((g) => g.getAttribute("aria-label"))).toEqual(["Offer from Ben", "Offer from Carla"]);
    expect(screen.getByRole("group", { name: "Offer from Carla" }).textContent).toContain("You getLRT-1 Carriedo + ₱1,500You giveTondo");
    expect(screen.getAllByText("Open for 4 more turns.")).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button", { name: "Decline" })[1]!);
    expect(a).toHaveBeenCalledWith({ type: "declineOffer", offer: 2 });
    // Only Dodong has no open offer with Ana.
    expect(screen.getAllByRole("button", { name: /^Trade with/ }).map((x) => x.querySelector("span")!.textContent)).toEqual(["Trade with Dodong"]);
  });

  it("a waiting player sees their own offer, who else is trading, and whom they can trade with", () => {
    render(ui(two(), "s3"));
    const text = screen.getByRole("region", { name: "Trades" }).textContent!;
    expect(text).toContain("Waiting for Ana");
    expect(text).toContain("Ben has an offer open with Ana too. Ana can choose.");
    expect(text).toContain("You can trade with anyone while you wait.");
    expect(text).not.toContain("2,500");
    expect(screen.getAllByRole("button", { name: /^Trade with/ }).map((x) => x.querySelector("span")!.textContent)).toEqual(["Trade with Ben", "Trade with Dodong"]);
  });

  it("an offer between two waiting players says nothing about who else is trading with Ana", () => {
    const f = two().do("s3", offer("s4", b([], 100), b()));
    render(ui(f, "s4"));
    expect(document.body.textContent).not.toContain("has an offer open with");
    cleanup();
    f.state.offers.at(-1)!.turnsLeft = 1;
    render(ui(f, "s4"));
    expect(screen.getByText("Open until this turn ends.")).toBeTruthy();
  });

  it("asks before agreeing while waiting, and says it can't be taken back", async () => {
    const f = game().do("s3", offer("s2", b([place("LRT-1 Carriedo")]), b([], 500)));
    const a = fakeAct();
    render(ui(f, "s2", a));
    fireEvent.click(btn("Accept"));
    expect(screen.getByRole("dialog").textContent).toContain("It happens when Ana's turn ends, and you can't take it back.");
  });

  it("an agreed trade comes first, says when it happens, and has no buttons", () => {
    const f = game().do("s3", offer("s2", b([place("LRT-1 Carriedo")]), b([], 500))).do("s2", { type: "acceptOffer", offer: 1, confirmed: true }).do("s4", offer("s2", b([], 100), b([place("Santa Mesa")])));
    for (const [seat, other] of [["s2", "Carla"], ["s3", "Ben"]] as const) {
      render(ui(f, seat));
      const card = screen.getAllByRole("group")[0]!;
      expect(card.getAttribute("aria-label")).toBe(`Agreed with ${other}`);
      expect(card.textContent).toContain("This happens when Ana's turn ends. Watch the TV!");
      expect(card.querySelector("button")).toBeNull();
      expect(screen.queryByRole("button", { name: `Trade with ${other}` })).toBeNull();
      cleanup();
    }
    render(ui(f, "s1"));
    expect(document.body.textContent).not.toContain("Agreed");
  });

  it("what is promised can't go into another offer, and the phone says why", () => {
    const f = game().do("s3", offer("s2", b([place("LRT-1 Carriedo")]), b([place("Santa Mesa")], 500))).do("s2", { type: "acceptOffer", offer: 1, confirmed: true });
    f.player("s2").cash = 2000;
    render(ui(f, "s2"));
    fireEvent.click(btn("Trade with Dodong"));
    expect(screen.getByText("Promised in an agreed trade.")).toBeTruthy();
    expect(document.body.textContent).toContain("You have ₱2,000, and ₱500 is promised. Only you see this.");
    fireEvent.change(screen.getByLabelText("Cash you give"), { target: { value: "1600" } });
    expect(screen.getByRole("alert").textContent).toBe("₱500 of your cash is promised, so you can give ₱1,500 at most.");
  });

  it("says why an offer closed, what the sender keeps, and lets them try again", () => {
    const f = two().do("s1", { type: "acceptOffer", offer: 1, confirmed: true });
    render(ui(f, "s3"));
    expect(screen.getByText("Your offer to Ana closed.").parentElement!.textContent).toBe("Your offer to Ana closed. Ana no longer has Tondo. You keep LRT-1 Carriedo and ₱1,500.");
    expect(btn("Trade with Ana")).toBeTruthy();
    cleanup();
    render(ui(f, "s1"));
    expect(screen.getByText("Carla's offer closed.").parentElement!.textContent).toBe("Carla's offer closed. You no longer have Tondo.");
    cleanup();
    render(ui(f, "s2"));
    expect(screen.queryByText("Closed")).toBeNull();
  });

  it("does not claim the sender keeps something that is gone", () => {
    const f = game().do("s1", offer("s2", b([place("Tondo")]), b([place("Santa Mesa")]))).do("s1", offer("s3", b([place("Tondo")]), b([place("LRT-1 Carriedo")])));
    f.do("s2", { type: "acceptOffer", offer: 1, confirmed: true });
    render(ui(f, "s1"));
    expect(screen.getByText("Your offer to Carla closed.").parentElement!.textContent).toBe("Your offer to Carla closed. You no longer have Tondo.");
  });

  it("has words for every reason", () => {
    const f = game();
    const base = { from: "s1", to: "s2", give: b([place("Tondo")]), get: b([place("Santa Mesa")]), old: false };
    const say = (why: string, square: number | null = null, holder: string | null = null, seat = "s1") => {
      cleanup();
      render(
        <ConfirmProvider>
          <Trade pub={f.pub()} priv={{ ...f.priv(seat), closedOffers: [{ ...base, id: 1, why: why as never, square, holder }] }} act={fakeAct()} />
        </ConfirmProvider>,
      );
      return document.querySelector(".offer-card.closed")!.textContent;
    };
    expect(say("declined")).toBe("Your offer to Ben closed. Ben declined it. You keep Tondo.");
    expect(say("declined", null, null, "s2")).toBe("Ana's offer closed. You declined it.");
    expect(say("withdrawn", null, null, "s2")).toBe("Ana's offer closed. Ana withdrew it.");
    expect(say("turnEnded")).toContain("The turn ended before it was answered.");
    expect(say("roundOver")).toContain("Nobody answered it for a whole round. You keep Tondo.");
    expect(say("promised", place("Santa Mesa"), "s2")).toContain("Santa Mesa is promised in another trade.");
    expect(say("left")).toContain("Ben is out of the game.");
    expect(say("failed")).toContain("The trade could not go through, so nothing changed hands.");
    expect(say("mortgaged", place("Santa Mesa"), "s2")).toContain("Santa Mesa is now mortgaged.");
    expect(say("lifted", place("Santa Mesa"), "s2")).toContain("Santa Mesa is no longer mortgaged.");
    expect(say("built", place("Santa Mesa"), "s2")).toContain("Santa Mesa's colour now has a building.");
    expect(say("gone", null, "s2")).toContain("Ben no longer has the release card.");
  });

  it("not enough cash: only the receiver is told, and Accept is off", () => {
    const f = game().do("s3", offer("s1", b([place("LRT-1 Carriedo")]), b([], 9000)));
    f.player("s1").cash = 8000;
    render(ui(f, "s1"));
    expect(screen.getByText("You have ₱8,000. You need ₱1,000 more to accept. Only you can see this.")).toBeTruthy();
    expect(btn("Accept").disabled).toBe(true);
    expect(btn("Decline").disabled).toBe(false);
    cleanup();
    render(ui(f, "s3"));
    expect(document.body.textContent).not.toMatch(/8,000|1,000 more/);
  });

  it("counts the bank fee for a mortgaged place they would receive, and says so", () => {
    const f = game();
    f.state.properties[place("Santa Mesa")]!.mortgaged = true; // mortgage value 500, so the fee is 50
    f.do("s2", offer("s1", b([place("Santa Mesa")]), b([], 100)));
    f.player("s1").cash = 120;
    render(ui(f, "s1"));
    expect(screen.getByText("You have ₱120. You need ₱30 more to accept, with the ₱50 bank fee for Santa Mesa (mortgaged). Only you can see this.")).toBeTruthy();
  });

  it("keeps a half-written counter when the offer closes, and sends it as a new offer", () => {
    const f = two();
    const a = fakeAct();
    const { rerender } = render(ui(f, "s1", a));
    fireEvent.click(screen.getAllByRole("button", { name: "Counter" })[0]!);
    fireEvent.change(screen.getByLabelText("Cash you get"), { target: { value: "3000" } });
    f.do("s2", { type: "withdrawOffer", offer: 1 });
    rerender(ui(f, "s1", a));
    expect(screen.getByText("Ben's offer closed. What you send now is a new offer.")).toBeTruthy();
    fireEvent.click(btn("Send offer"));
    expect(a).toHaveBeenCalledWith({ type: "offer", to: "s2", give: b([place("Tondo")]), get: b([], 3000) });
  });
});

describe("the card after a trade", () => {
  it("uses the offer that was accepted, not another open one", () => {
    const f = game().do("s2", offer("s1", b([], 2500), b([place("Tondo")]))).do("s3", offer("s1", b([place("LRT-1 Carriedo")], 1500), b([place("Sampaloc")])));
    const seen = f.priv("s1").offers;
    const before = f.pub();
    f.do("s1", { type: "acceptOffer", offer: 1, confirmed: true });
    expect(momentFor(f.events, f.pub(), "s1", seen, before)).toMatchObject({ kind: "traded", other: "Ben", gave: { properties: [place("Tondo")], cash: 0 }, got: { cash: 2500 } });
  });

  it("two trades of one player as the turn ends give two cards with their own amounts, and others get one note", () => {
    const f = game().do("s2", offer("s3", b([], 700), b([place("LRT-1 Carriedo")]))).do("s3", { type: "acceptOffer", offer: 1, confirmed: true });
    f.do("s2", offer("s4", b([place("Santa Mesa")]), b([], 900))).do("s4", { type: "acceptOffer", offer: 2, confirmed: true });
    const seen = f.priv("s2").agreed;
    const before = f.pub();
    Object.assign(f.state.turn!, { rolled: true, rollOwed: false });
    f.do("s1", { type: "endTurn" });
    expect(momentsFor(f.events, f.pub(), "s2", seen, before)).toMatchObject([
      { kind: "traded", other: "Carla", gave: { cash: 700 } },
      { kind: "traded", other: "Dodong", got: { cash: 900 } },
    ]);
    const others = momentsFor(f.events, f.pub(), "s1", [], before);
    expect(others).toMatchObject([{ kind: "tradeNote", a: "Ben", b: "Carla", more: ["Ben gave Santa Mesa. Dodong gave cash."] }]);
    expect(JSON.stringify(others)).not.toMatch(/700|900/);
  });
});

describe("the board line", () => {
  const pub = (...pairs: [string, string][]): PublicView => ({ ...started(4).pub(), openOffers: pairs.map(([from, to]) => ({ from, to })) });
  it("leaves out offers between two waiting players", () => {
    expect(tradingLine(pub(["s2", "s3"]))).toBeNull();
    expect(tradingLine(pub(["s2", "s3"], ["s4", "s1"]))).toBe("Dodong is trading with Ana");
  });
  it("names up to three traders, then counts", () => {
    expect(tradingLine(pub())).toBeNull();
    expect(tradingLine(pub(["s1", "s2"]))).toBe("Ben is trading with Ana");
    expect(tradingLine(pub(["s2", "s1"], ["s3", "s1"]))).toBe("Ben and Carla are trading with Ana");
    expect(tradingLine(pub(["s2", "s1"], ["s1", "s3"], ["s4", "s1"]))).toBe("Ben, Carla and Dodong are trading with Ana");
    expect(tradingLine(pub(["s2", "s1"], ["s3", "s1"], ["s4", "s1"], ["s5", "s1"]))).toBe("4 players are trading with Ana");
    render(<CenterPanel pub={pub(["s2", "s1"], ["s3", "s1"])} />);
    expect(screen.getByText("Ben and Carla are trading with Ana")).toBeTruthy();
  });
  it("the history gives no reason", () => {
    expect(describeEvent({ type: "offerClosed", from: "s2", to: "s1", outcome: "closed" }, nameOf(started(3).pub()))).toBe("The offer between Ben and Ana was closed");
  });
});

describe("the offer notice", () => {
  let vibrate: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers();
    vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  });

  /** What PhoneApp does with the notice. */
  function Phone({ f, seat = "s1", tab = "hand", hold = false, reduce = false, open = () => {} }: { f: Fixture; seat?: string; tab?: string; hold?: boolean; reduce?: boolean; open?: () => void }) {
    const { arrivals, shield } = useOfferArrivals(f.priv(seat), hold);
    return (
      <>
        {tab !== "trade" && !hold && <OfferNotice pub={f.pub()} priv={f.priv(seat)} arrivals={arrivals} reduce={reduce} onOpen={open} />}
        {shield && <div data-testid="shield" />}
      </>
    );
  }
  const notice = () => screen.queryByRole("status", { name: "Trade offers for you" });

  it("drops in and buzzes for each new offer, and goes when all are answered", () => {
    const f = game();
    const open = vi.fn();
    const { rerender } = render(<Phone f={f} open={open} />);
    expect(notice()).toBeNull();
    f.do("s2", offer("s1", b([], 2500), b([place("Tondo")])));
    rerender(<Phone f={f} open={open} />);
    expect(notice()!.textContent).toBe("1New offer!Ben wants to trade with you.See offers");
    expect(notice()!.className).toContain("arriving");
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledWith(OFFER_VIBRATION);
    rerender(<Phone f={f} open={open} />);
    expect(vibrate).toHaveBeenCalledTimes(1);
    f.do("s3", offer("s1", b([place("LRT-1 Carriedo")], 1500), b([place("Tondo")])));
    rerender(<Phone f={f} open={open} />);
    expect(notice()!.textContent).toBe("22 offers for you!From Ben and Carla. You can answer while you wait.See offers");
    expect(vibrate).toHaveBeenCalledTimes(2);
    expect(notice()!.textContent).not.toMatch(/₱|Tondo/);
    fireEvent.click(btn("See offers"));
    expect(open).toHaveBeenCalled();
    f.do("s1", { type: "declineOffer", offer: 1 }).do("s1", { type: "declineOffer", offer: 2 });
    rerender(<Phone f={f} open={open} />);
    expect(notice()).toBeNull();
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it("a counter-offer is a new offer for the player who gets it", () => {
    const f = game().do("s2", offer("s1", b([], 2500), b([place("Tondo")])));
    const { rerender } = render(<Phone f={f} seat="s2" />);
    expect(notice()).toBeNull();
    f.do("s1", { type: "counterOffer", offer: 1, give: b([place("Tondo")]), get: b([], 3000) });
    rerender(<Phone f={f} seat="s2" />);
    expect(notice()!.textContent).toContain("Ana wants to trade with you.");
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("opening the page again shows an old offer without moving or buzzing", () => {
    render(<Phone f={game().do("s2", offer("s1", b([], 2500), b([place("Tondo")])))} />);
    expect(notice()!.className).toBe("offer-notice");
    expect(vibrate).not.toHaveBeenCalled();
    expect(screen.queryByTestId("shield")).toBeNull();
  });

  it("coming back from Trade does not replay it", () => {
    const f = game();
    const { rerender } = render(<Phone f={f} tab="trade" />);
    f.do("s2", offer("s1", b([], 2500), b([place("Tondo")])));
    rerender(<Phone f={f} tab="trade" />);
    expect(notice()).toBeNull();
    expect(vibrate).toHaveBeenCalledTimes(1);
    rerender(<Phone f={f} tab="hand" />);
    expect(notice()!.className).toBe("offer-notice");
  });

  it("stays quiet on the player's own turn, then comes once for all that wait", () => {
    const f = game();
    const { rerender } = render(<Phone f={f} hold />);
    f.do("s2", offer("s1", b([], 2500), b([place("Tondo")])));
    rerender(<Phone f={f} hold />);
    expect([notice(), vibrate.mock.calls.length]).toEqual([null, 0]);
    f.do("s3", offer("s1", b([], 100), b([place("Tondo")])));
    rerender(<Phone f={f} hold />);
    expect(vibrate).not.toHaveBeenCalled();
    rerender(<Phone f={f} />);
    expect(notice()!.className).toContain("arriving");
    expect(notice()!.textContent).toContain("2 offers for you!");
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("ignores taps for half a second while it drops in", () => {
    const f = game();
    const { rerender } = render(<Phone f={f} />);
    f.do("s2", offer("s1", b([], 2500), b([place("Tondo")])));
    rerender(<Phone f={f} />);
    expect(screen.getByTestId("shield")).toBeTruthy();
    act(() => void vi.advanceTimersByTime(SHIELD_MS));
    expect(screen.queryByTestId("shield")).toBeNull();
  });

  it("reduce motion, and a phone that cannot vibrate", () => {
    Object.defineProperty(navigator, "vibrate", { value: undefined, configurable: true });
    const f = game();
    const { rerender } = render(<Phone f={f} reduce />);
    f.do("s2", offer("s1", b([], 2500), b([place("Tondo")])));
    rerender(<Phone f={f} reduce />);
    expect(notice()!.className).toBe("offer-notice");
  });
});

describe("the turn sign", () => {
  function Phone({ mine, reduce = false }: { mine: boolean | null; reduce?: boolean }) {
    const { sign } = useTurnPulse(mine, reduce);
    return sign ? <TurnSign token="jeepney" reduce={reduce} /> : null;
  }
  const sign = () => screen.queryByText("It's your turn!");
  beforeEach(() => void vi.useFakeTimers());

  it("shows once when the turn starts and goes by itself, not again on an extra roll", () => {
    const { rerender } = render(<Phone mine={false} />);
    rerender(<Phone mine />);
    expect(sign()).toBeTruthy();
    expect(document.querySelector(".turn-sign svg")).toBeTruthy();
    act(() => void vi.advanceTimersByTime(SIGN_MS));
    expect(sign()).toBeNull();
    rerender(<Phone mine />);
    expect(sign()).toBeNull();
  });

  it("does not show when the page is opened in the middle of the player's turn", () => {
    const { rerender } = render(<Phone mine={null} />);
    rerender(<Phone mine />);
    expect(sign()).toBeNull();
  });

  it("goes at once if the turn is over, and stands still with reduce motion", () => {
    const { rerender } = render(<Phone mine={false} reduce />);
    rerender(<Phone mine reduce />);
    expect(document.querySelector(".turn-sign.still")).toBeTruthy();
    rerender(<Phone mine={false} reduce />);
    expect(sign()).toBeNull();
  });
});
