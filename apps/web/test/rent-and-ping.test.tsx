import { act as settle, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { manilaContent as C, RULE_SWITCHES } from "@mte/engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Board } from "../src/board/Board";
import { CenterPanel } from "../src/board/BoardApp";
import { PING_MS, PingLayer } from "../src/board/PingLayer";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { nextStep } from "../src/lib/explain";
import { decidingLine, money, nudgeText } from "../src/lib/format";
import type { Ack } from "../src/lib/net";
import { Hand } from "../src/phone/Hand";
import { Manage } from "../src/phone/Manage";
import { PropertyCard } from "../src/phone/PropertyCard";
import { fakeAct, started, type Fixture, place } from "./fixtures";

const own = (f: Fixture, seat: string, squares: number[], level = 0, mortgaged = false) => {
  for (const i of squares) f.state.properties[i] = { owner: seat, level, mortgaged };
  return f;
};
const rentOn = (i: number) => document.querySelector(`[data-square="${i}"] [data-rent]`)?.textContent?.replace(/\s+/g, " ").trim();
const LRT1 = place("LRT-1 Carriedo");
const LRT2 = place("LRT-2 Recto");
const KURYENTE = place("Kuryente Co-op");
const TUBIG = place("Tubig Works");

describe("rent on owned squares (board-presentation)", () => {
  it("a district, its full set, stations, utilities and a mortgaged property", () => {
    const f = own(started(3), "s2", [place("Sampaloc"), LRT1, KURYENTE]);
    const { rerender } = render(<Board pub={f.pub()} />);
    expect([rentOn(place("Sampaloc")), rentOn(LRT1), rentOn(KURYENTE), rentOn(place("Santa Mesa"))]).toEqual(["Rent ₱70", "Rent ₱250", "Dice × ₱40", undefined]);
    own(f, "s2", [place("Santa Mesa"), place("Quiapo"), LRT2, TUBIG]);
    rerender(<Board pub={f.pub()} />);
    expect([place("Sampaloc"), place("Santa Mesa"), place("Quiapo"), LRT1, LRT2, KURYENTE, TUBIG].map(rentOn)).toEqual(["Rent ₱140", "Rent ₱140", "Rent ₱160", "Rent ₱500", "Rent ₱500", "Dice × ₱100", "Dice × ₱100"]);
    own(f, "s2", [place("Sampaloc")], 0, true);
    rerender(<Board pub={f.pub()} />);
    expect(rentOn(place("Sampaloc"))).toBe("No rent");
    expect(document.querySelector(`[data-square="${place("Sampaloc")}"]`)!.getAttribute("aria-label")).toBe("Sampaloc, owned by Ben, mortgaged, no rent");
  });
});

describe("pings on the board (board-ping)", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("marks a property, then a token, each with the player's name, for about 3 seconds", () => {
    const pub = started(3).pub();
    const honk = vi.fn();
    const at = () => document.querySelector("[data-ping]")?.getAttribute("data-ping") ?? null;
    const { rerender } = render(<PingLayer ping={null} pub={pub} onPing={honk} />);
    expect(at()).toBeNull();
    rerender(<PingLayer ping={{ seat: "s2", at: place("Cubao"), n: 1 }} pub={pub} onPing={honk} />);
    expect(screen.getByRole("status").textContent).toBe("Ben: Cubao");
    expect(document.querySelector(".ping-plate svg.token-art")).toBeTruthy();
    // A new one replaces it and gets its own 3 seconds.
    settle(() => void vi.advanceTimersByTime(PING_MS - 500));
    rerender(<PingLayer ping={{ seat: "s1", at: "token", n: 2 }} pub={pub} onPing={honk} />);
    expect(screen.getByRole("status").textContent).toBe("Ana is here");
    expect(document.querySelectorAll("[data-ping]")).toHaveLength(1);
    settle(() => void vi.advanceTimersByTime(PING_MS - 500));
    expect(at()).toBe("token");
    settle(() => void vi.advanceTimersByTime(600));
    expect(at()).toBeNull();
    // The same place again still shows.
    rerender(<PingLayer ping={{ seat: "s1", at: "token", n: 3 }} pub={pub} onPing={honk} />);
    expect(at()).toBe("token");
    expect(honk).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["Kilometer Zero", "from-top"],
    ["Pandacan", "from-top"],
    ["Presinto", "from-top"],
    ["Intramuros", "from-right"],
    ["Luneta Rest Stop", "from-bottom"],
    ["PNR Tutuban", "from-bottom"],
    ["Huli Ka!", "from-bottom"],
    ["Salcedo Village", "from-left"],
    ["Forbes Park", "from-left"],
  ])("on %s the sign stands towards the middle of the board", (name, side) => {
    render(<PingLayer ping={{ seat: "s2", at: place(name), n: 1 }} pub={started(3).pub()} />);
    expect(document.querySelector("[data-ping]")!.className).toContain(side);
  });

  it("draws nothing for a player who is out", () => {
    const f = started(3);
    f.player("s2").inGame = false;
    render(<PingLayer ping={{ seat: "s2", at: "token", n: 1 }} pub={f.pub()} />);
    expect(document.querySelector("[data-ping]")).toBeNull();
  });
});

/** s1 owes s2 1,200 rent for Sampaloc. */
function owing(cash: number, kind: "rent" | "tax" = "rent") {
  const f = own(started(3), "s1", [place("Cubao")]);
  f.player("s1").cash = cash;
  f.player("s1").debt = kind === "rent" ? { creditor: "s2", amount: 1200, for: "rent", square: place("Sampaloc") } : { creditor: "bank", amount: 1200, for: "tax" };
  return f;
}
const hand = (f: Fixture, seat = "s1", extra: Partial<Parameters<typeof Hand>[0]> = {}) => (
  <ConfirmProvider>
    <Hand pub={f.pub()} priv={f.priv(seat)} act={fakeAct()} {...extra} />
  </ConfirmProvider>
);
const panel = () => screen.queryByRole("region", { name: "Rent to pay" });

describe("Rent to pay (phone-presentation)", () => {
  it("says what is owed, held and missing, then offers Pay rent once covered", () => {
    const goTo = vi.fn();
    const act = fakeAct();
    const f = owing(500);
    const { rerender } = render(hand(f, "s1", { goTo, act }));
    expect(panel()!.textContent).toContain("You owe Ben ₱1,200 for landing on Sampaloc");
    expect(panel()!.textContent).toContain("You have₱500");
    expect(panel()!.textContent).toContain("You still need ₱700");
    expect(screen.queryByRole("button", { name: /Pay rent/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sell or mortgage" }));
    expect(goTo).toHaveBeenCalledWith("manage");
    f.player("s1").cash = 1350;
    rerender(hand(f, "s1", { goTo, act }));
    expect(panel()!.textContent).toContain("You have enough. After paying you keep ₱150");
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Pay rent ₱1,200" }));
    expect(act).toHaveBeenCalledWith({ type: "payDebt" });
  });

  it("says so when nothing is left to sell or mortgage", () => {
    const f = own(owing(500), "s1", [place("Cubao")], 0, true);
    render(hand(f, "s1", { goTo: vi.fn() }));
    expect(panel()!.textContent).toContain("nothing left to sell or mortgage. You can offer a trade, or declare bankruptcy");
    expect(screen.queryByRole("button", { name: "Sell or mortgage" })).toBeNull();
  });

  it("is also on Properties, where each button says what it brings in", () => {
    const f = own(owing(500), "s1", [1], 2);
    render(
      <ConfirmProvider>
        <Manage pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(panel()).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Tondo" }));
    expect(screen.getByRole("button", { name: "Sell a house (+₱250)" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cubao" }));
    expect(screen.getByRole("button", { name: "Mortgage (+₱1,000)" })).toBeTruthy();
  });

  it("is not shown for other debts or to other players", () => {
    const { unmount } = render(hand(owing(500, "tax")));
    expect(panel()).toBeNull();
    expect(screen.getByLabelText("What you can do now").textContent).toContain("It is paid by itself as soon as you have enough");
    unmount();
    render(hand(owing(500), "s2"));
    expect(panel()).toBeNull();
  });

  it("the board says the same whether or not the player has enough", () => {
    const words = (cash: number) => {
      const pub = owing(cash).pub();
      const { container, unmount } = render(<CenterPanel pub={pub} />);
      const all = [container.textContent, decidingLine(pub), nudgeText(pub)].join("|");
      unmount();
      return all;
    };
    expect(words(500)).toContain("Ana must raise ₱1,200 for Ben. The turn clock waits until it's done.");
    expect(words(5000)).toBe(words(500));
    expect(words(5000)).not.toMatch(/enough/i);
    expect(nextStep(owing(500).pub(), "s1")).toContain("When you have enough, press Pay rent.");
  });
});

describe("short of cash (toshiba-feedback)", () => {
  /** Ana owes Ben 1,200 with the turn timer on and this much of her turn left. */
  const timed = (ms: number, extra = true) => {
    const f = owing(500);
    f.state.settings.turnSeconds = 90;
    f.state.clocks.turnRemainingMs = ms;
    f.state.clocks.holdMs = 0;
    f.state.turn!.extraGiven = extra;
    return f;
  };
  const clock = () => document.querySelector(".rent-clock");
  // These check the timer while raising money, which RULE_SWITCHES turns off in play; the last test checks play.
  beforeEach(() => {
    RULE_SWITCHES.debtStopsTurnTimer = false;
  });
  afterEach(() => {
    RULE_SWITCHES.debtStopsTurnTimer = true;
  });

  it("in play, shows no clock while raising money and says the turn clock waits", () => {
    RULE_SWITCHES.debtStopsTurnTimer = true;
    render(hand(timed(9_000)));
    expect(clock()).toBeNull();
    expect(screen.getByText("No rush: the turn clock waits while you raise the money.")).toBeTruthy();
    expect(screen.queryByText(/If your turn runs out of time/)).toBeNull();
  });

  it("Raise it for me shows the game's plan first, and Do it asks the game to do it", async () => {
    const act = fakeAct();
    render(hand(owing(500), "s1", { act }));
    fireEvent.click(screen.getByRole("button", { name: "Raise it for me" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Mortgage Cubao+₱1,000"]);
    expect(dialog.textContent).toContain("You'll have₱1,500");
    expect(dialog.textContent).toContain("Pay Ben−₱1,200");
    expect(dialog.textContent).toContain("Left over₱300");
    expect(act).not.toHaveBeenCalled();
    await settle(async () => void fireEvent.click(within(dialog).getByRole("button", { name: "Do it" })));
    expect(act).toHaveBeenCalledWith({ type: "raiseForMe" });
  });

  it("Back changes nothing", async () => {
    const act = fakeAct();
    render(hand(owing(500), "s1", { act }));
    fireEvent.click(screen.getByRole("button", { name: "Raise it for me" }));
    await settle(async () => void fireEvent.click(screen.getByRole("button", { name: "Back" })));
    expect(act).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is not offered when selling everything would not cover it, or when the cash is already there", () => {
    const { unmount } = render(hand(own(owing(100), "s1", [place("Cubao")], 0, true)));
    expect(screen.queryByRole("button", { name: "Raise it for me" })).toBeNull();
    unmount();
    render(hand(owing(5000)));
    expect(screen.queryByRole("button", { name: "Raise it for me" })).toBeNull();
  });

  it("shows the time left, and why there is more of it", () => {
    render(hand(timed(52_000)));
    expect(clock()!.textContent).toBe("0:52Extra time to raise it, because you're short of cash.");
    expect(clock()!.classList.contains("soon")).toBe(false);
    expect(screen.queryByText(/If your turn runs out of time/)).toBeNull();
  });

  it("turns red in the last seconds and says what the game will do", () => {
    render(hand(timed(9_000)));
    expect(clock()!.classList.contains("soon")).toBe(true);
    expect(clock()!.textContent).toBe("0:09Then the game mortgages Cubao for you and pays Ben.");
  });

  it("says the player goes out when nothing would cover it", () => {
    render(hand(own(timed(9_000), "s1", [place("Cubao")], 0, true)));
    expect(clock()!.textContent).toContain("Then the game sells what it can, and you are out of the game.");
  });

  it("the TV says how long the player has", () => {
    const pub = timed(52_000).pub();
    render(<CenterPanel pub={pub} turnClock={{ ms: 52_000, at: Date.now(), running: true, hold: 0 }} />);
    expect(screen.getByText("Ana has 0:52 to raise ₱1,200 for Ben")).toBeTruthy();
  });
});

const card = (f: Fixture, index: number, seat = "s1", point = vi.fn(async (): Promise<Ack> => ({ ok: true })), onClose = vi.fn()) => {
  render(<PropertyCard index={index} pub={f.pub()} priv={f.priv(seat)} point={point} onClose={onClose} />);
  return { point, onClose, dialog: screen.getByRole("dialog") };
};
const now = (d: HTMLElement) => d.querySelector('[aria-current="true"]')?.textContent ?? null;

describe("property cards (phone-presentation)", () => {
  it("a district lists every rent with today's marked, and what building and mortgaging cost", () => {
    const { dialog } = card(own(started(3), "s1", [place("Sampaloc")], 2), place("Sampaloc"));
    expect(within(dialog).getAllByRole("listitem").map((l) => l.textContent)).toEqual([
      "Land only₱70", "All 3 in the colour₱140", "1 house₱350", "2 housesnow₱980", "3 houses₱2,660", "4 houses₱3,500", "Tower₱4,340",
    ]);
    for (const t of ["You own this", "₱1,000", "₱750", "₱375", "Lifting a mortgage costs₱550", "With all 3 Sky places the rent doubles and you can build houses."]) expect(dialog.textContent).toContain(t);
  });

  it("every colour's card and Properties show the amounts the game charges (balance-rents-and-houses)", () => {
    for (const set of C.sets) {
      const places = C.squares.flatMap((s) => (s.kind === "district" && s.set === set.id ? [s] : []));
      const f = own(started(3), "s1", places.map((s) => s.index));
      const before = f.priv("s1").cash;
      const { dialog } = card(f, places[0]!.index);
      for (const rent of places[0]!.rent) expect(dialog.textContent).toContain(money(rent));
      cleanup();
      render(<ConfirmProvider><Manage pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} start={places[0]!.index} /></ConfirmProvider>);
      f.do("s1", { type: "build", square: places[0]!.index, confirmed: true });
      const paid = before - f.priv("s1").cash;
      expect(screen.getByRole("button", { name: `Build a house (${money(paid)})` })).toBeTruthy();
      expect(dialog.textContent).toContain(money(paid));
      cleanup();
      render(<ConfirmProvider><Manage pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} start={places[0]!.index} /></ConfirmProvider>);
      f.do("s1", { type: "sellBuilding", square: places[0]!.index });
      const back = f.priv("s1").cash - (before - paid);
      expect(screen.getByRole("button", { name: `Sell a house (+${money(back)})` })).toBeTruthy();
      cleanup();
    }
  });

  it("marks the full set", () => {
    expect(now(card(own(started(3), "s2", [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]), place("Sampaloc")).dialog)).toContain("All 3 in the colour");
  });

  it("a station shows rent by number owned and can't be built on", () => {
    const { dialog } = card(own(started(3), "s2", [LRT1, LRT2]), LRT1);
    expect(now(dialog)).toContain("2 stations owned");
    expect(dialog.textContent).toContain("can't be built on");
    expect(dialog.textContent).toContain("Owned by Ben");
  });

  it("PNR Tutuban lists the rent for 1, 2, 3 and 4 stations", () => {
    const { dialog } = card(started(3), place("PNR Tutuban"));
    expect(within(dialog).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["1 station owned₱250", "2 stations owned₱500", "3 stations owned₱1,000", "4 stations owned₱2,000"]);
  });

  it("Baclaran says its colour has 2 places, and the rent doubles with both", () => {
    const { dialog } = card(own(started(3), "s1", [place("Baclaran"), place("Pandacan")]), place("Baclaran"));
    expect(now(dialog)).toBe("All 2 in the colournow₱120");
    expect(dialog.textContent).toContain("With all 2 Leaf places the rent doubles and you can build houses.");
  });

  it("a utility shows the dice multiplier with an example", () => {
    const { dialog } = card(own(started(3), "s2", [KURYENTE]), KURYENTE);
    expect(now(dialog)).toContain("₱40");
    expect(dialog.textContent).toContain("a roll of 7 costs 7 × ₱40 = ₱280");
  });

  it("an unowned property has no current rent, and no card has buttons to sell or mortgage", () => {
    const { dialog } = card(started(3), place("Sampaloc"));
    expect(dialog.textContent).toContain("Nobody owns this yet");
    expect(now(dialog)).toBeNull();
    expect(within(dialog).getAllByRole("button").map((b) => b.textContent)).toEqual(["Show on board", "Close"]);
  });

  it("a mortgaged property says it charges nothing and what lifting costs", () => {
    const { dialog } = card(own(started(3), "s2", [place("Sampaloc")], 0, true), place("Sampaloc"));
    expect(dialog.textContent).toContain("charges no rent until the mortgage is lifted, which costs ₱550");
    expect(now(dialog)).toBeNull();
  });

  it("Properties lists only the player's own, and Details opens the card", () => {
    const f = own(own(started(3), "s1", [place("Sampaloc")]), "s2", [place("Santa Mesa")]);
    const open = vi.fn();
    render(
      <ConfirmProvider>
        <Manage pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} openCard={open} />
      </ConfirmProvider>,
    );
    expect(screen.queryByRole("button", { name: "Santa Mesa" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sampaloc" }));
    expect(screen.getAllByRole("button", { name: / details$/ }).map((b) => b.getAttribute("aria-label"))).toEqual(["Sampaloc details"]);
    fireEvent.click(screen.getByRole("button", { name: "Sampaloc details" }));
    expect(open).toHaveBeenCalledWith(place("Sampaloc"));
  });

  it("tapping a sign in Hand opens its card", () => {
    const open = vi.fn();
    render(hand(own(started(3), "s1", [place("Sampaloc")]), "s1", { openCard: open }));
    fireEvent.click(screen.getByRole("button", { name: "Sampaloc details" }));
    expect(open).toHaveBeenCalledWith(place("Sampaloc"));
  });
});

describe("pinging from the phone (board-ping)", () => {
  it("opening and closing a card sends nothing; Show on board sends that property", async () => {
    const { point, onClose } = card(started(3), place("Cubao"));
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(point).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Show on board" }));
    expect(point).toHaveBeenCalledWith(place("Cubao"));
    expect(await screen.findByText("Look at the board!")).toBeTruthy();
  });

  it("Find my token works on my turn, and says why when it is refused", async () => {
    const point = vi.fn(async (): Promise<Ack> => ({ ok: false, reason: "too_fast" }));
    render(hand(started(3), "s1", { point }));
    fireEvent.click(screen.getByRole("button", { name: /Find my token/ }));
    expect(point).toHaveBeenCalledWith("token");
    expect(await screen.findByText("Wait a moment before you ping again.")).toBeTruthy();
  });

  it("on someone else's turn it sends nothing and says when it can be used", () => {
    const point = vi.fn(async (): Promise<Ack> => ({ ok: true }));
    render(hand(started(3), "s2", { point }));
    fireEvent.click(screen.getByRole("button", { name: /Find my token/ }));
    expect(point).not.toHaveBeenCalled();
    expect(screen.getByText("You can ping the board on your turn.")).toBeTruthy();
  });
});
