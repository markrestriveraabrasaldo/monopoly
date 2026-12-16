import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { act as rAct } from "@testing-library/react";
import { apply, manilaContent as C, type GameEvent } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { CARD_AFTER_TURN_MS, drawnCardIn, useDrawnCard } from "../src/lib/drawnCard";
import { Hand, SETTLE_MS } from "../src/phone/Hand";
import { dice, fakeAct, started, place, type Fixture } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
/** The turn buttons on show. */
const buttons = () => [...document.querySelectorAll(".actions button")].map((b) => b.textContent);
const unavailable = (b: HTMLButtonElement) => b.getAttribute("aria-disabled") === "true";

describe("hand and turn actions (11.3)", () => {
  it("shows own cash, and who is playing with no turn buttons out of turn", () => {
    const f = started(3);
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s2")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(screen.getByLabelText("Your cash").textContent).toBe("₱15,000");
    expect(buttons()).toEqual([]);
    expect(screen.getByText("Ana's turn")).toBeTruthy();
    expect(screen.getByText("Ana is about to roll")).toBeTruthy();
  });

  it("lets the current player roll", () => {
    const f = started(3);
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    expect(unavailable(btn("Roll dice"))).toBe(false);
    fireEvent.click(btn("Roll dice"));
    expect(act).toHaveBeenCalledWith({ type: "roll" });
  });

  it("asks for confirmation before buying", async () => {
    const f = started(3).rollTo("s1", "Sampaloc");
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Buy Sampaloc"));
    expect(screen.getByRole("dialog").textContent).toContain("Buy Sampaloc for ₱1,000?");
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Cancel"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Buy Sampaloc"));
    fireEvent.click(btn("Buy"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "buy", confirmed: true }));
  });

  it("shows the server's reason when an action is refused", async () => {
    const f = started(3);
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct({ ok: false, reason: "paused" })} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Roll dice"));
    expect((await screen.findByRole("alert")).textContent).toBe("The game is paused.");
  });

  it("offers release options while detained", () => {
    const f = started(3);
    f.player("s1").detention = 0;
    f.player("s1").position = place("Presinto");
    f.player("s1").releaseCards = ["t6"];
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(btn(/Pay ₱500 to get out/)).toBeTruthy();
    expect(btn("Use release card")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Release card you hold" })).toBeTruthy();
  });
});

const hand = (f: Fixture, seat = "s1", extra: Partial<Parameters<typeof Hand>[0]> = {}) => (
  <ConfirmProvider>
    <Hand pub={f.pub()} priv={f.priv(seat)} act={fakeAct()} goTo={() => {}} {...extra} />
  </ConfirmProvider>
);

describe("only the actions that matter now (phone-presentation)", () => {
  afterEach(() => void vi.useRealTimers());

  it("shows one set of buttons for every state of a turn", () => {
    const f = started(3);
    const { rerender } = render(hand(f));
    expect(buttons()).toEqual(["Roll dice"]);
    f.rollTo("s1", "Sampaloc");
    rerender(hand(f));
    expect(buttons()).toEqual(["Buy Sampaloc", "Don't buy"]);
    const card = screen.getByRole("group", { name: "For sale: Sampaloc" }).textContent;
    expect(card).toContain("₱1,000");
    expect(card).toContain("You keep ₱14,000 if you buy it.");
    f.do("s1", { type: "buy", confirmed: true });
    rerender(hand(f));
    expect(buttons()).toEqual(["End turn"]);
    f.do("s1", { type: "pause" });
    rerender(hand(f));
    expect(buttons()).toEqual([]);
    expect(screen.getByLabelText("What you can do now").textContent).toContain("paused");
  });

  it("not enough cash to buy: greyed, with how much is missing and what to do", () => {
    const f = started(3).rollTo("s1", "Sampaloc");
    f.player("s1").cash = 900;
    const act = fakeAct();
    render(hand(f, "s1", { act }));
    expect(unavailable(btn("Buy Sampaloc"))).toBe(true);
    expect(document.body.textContent).toContain("You need ₱100 more. You can mortgage a place or trade first.");
    fireEvent.click(btn("Buy Sampaloc"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(unavailable(btn("Don't buy"))).toBe(false);
  });

  it("owing a fee leaves only the way to raise it, on and off the player's turn", () => {
    for (const seat of ["s1", "s2"]) {
      const f = started(3);
      f.player(seat).debt = { creditor: "bank", amount: 20_000, for: seat === "s1" ? "tax" : "inheritFee" };
      const goTo = vi.fn();
      const { unmount } = render(hand(f, seat, { goTo }));
      expect(buttons()).toEqual(["Sell or mortgage"]);
      fireEvent.click(btn("Sell or mortgage"));
      expect(goTo).toHaveBeenCalledWith("manage");
      unmount();
    }
  });

  it("waiting offers a trade with the player whose turn it is", () => {
    const goTo = vi.fn();
    render(hand(started(3), "s2", { goTo }));
    expect(buttons()).toEqual(["Offer Ana a trade"]);
    fireEvent.click(btn("Offer Ana a trade"));
    expect(goTo).toHaveBeenCalledWith("trade");
  });

  it("a tap at the moment Roll dice turns into Buy buys nothing", () => {
    vi.useFakeTimers();
    const f = started(3);
    f.standBefore("s1", "Sampaloc");
    const { rerender } = render(hand(f));
    f.do("s1", { type: "roll" }, dice(3, 4));
    rerender(hand(f));
    fireEvent.click(btn("Buy Sampaloc"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(btn("Buy Sampaloc").className).not.toContain("refused");
    rAct(() => void vi.advanceTimersByTime(SETTLE_MS));
    fireEvent.click(btn("Buy Sampaloc"));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("Presinto on the phone", () => {
  const inside = (tries: number, cash = 15_000) => {
    const f = started(3);
    Object.assign(f.player("s1"), { detention: tries, position: place("Presinto"), cash });
    return f;
  };
  it("shows the tries used and every way out, for tries 1 to 3", () => {
    for (const tries of [0, 1, 2]) {
      const { unmount } = render(hand(inside(tries)));
      expect(screen.getByRole("group", { name: "You are in Presinto" }).textContent).toContain(`${tries} of 3 tries used.`);
      expect(document.querySelectorAll(".tries .used")).toHaveLength(tries);
      expect(buttons()).toEqual([`Roll dicefor doubles, try ${tries + 1} of 3`, "Pay ₱500 to get out"]);
      unmount();
    }
  });
  it("without ₱500 paying is greyed with the reason, and rolling is offered", () => {
    render(hand(inside(1, 320)));
    expect(unavailable(btn(/Pay ₱500/))).toBe(true);
    expect(document.body.textContent).toContain("You need ₱180 more to pay.");
    expect(unavailable(btn(/Roll dice/))).toBe(false);
  });
  it("on someone else's turn it says the player still collects rent", () => {
    const f = inside(1);
    f.state.turn!.player = "s2";
    render(hand(f));
    expect(screen.getByRole("group", { name: "You are in Presinto" }).textContent).toContain("You still collect rent.");
  });
  it("is gone after doubles, which also moved the player", () => {
    const f = inside(1);
    f.do("s1", { type: "roll" }, dice(2, 2));
    render(hand(f));
    expect(screen.queryByRole("group", { name: "You are in Presinto" })).toBeNull();
    expect(buttons()).not.toContain("Roll dice");
  });
});

describe("a drawn card on the phone", () => {
  afterEach(() => void vi.useRealTimers());
  /** Ana lands on a card square with this card on top. */
  const draw = (deck: "tsismis" | "suerte", pick: (effect: { type: string }) => boolean) => {
    const f = started(3);
    const card = C.decks[deck].cards.find((c) => pick(c.effect))!;
    f.state.decks[deck] = [card.id, ...f.state.decks[deck].filter((id) => id !== card.id)];
    const square = deck === "tsismis" ? "Tsismis" : "Suerte";
    f.standBefore("s1", square);
    const r = apply(f.state, { type: "roll" }, { actor: "s1", now: f.now, random: dice(3, 4) });
    if (!r.ok) throw new Error(r.reason);
    f.state = r.state;
    return { f, card, events: r.events };
  };
  const snap = (f: Fixture, events: GameEvent[], seat = "s1", fresh = false) => ({ public: f.pub(), private: f.priv(seat), events, receivedAt: 0, fresh });

  it("shows the deck, the words and what happened, for both decks", () => {
    for (const deck of ["tsismis", "suerte"] as const) {
      const { f, card, events } = draw(deck, (e) => e.type === "pay" || e.type === "gain");
      const got = drawnCardIn(events, f.pub(), "s1")!;
      expect(got.text).toBe(card.text);
      expect(got.then).toMatch(/^(The bank paid you|You paid the bank) ₱[\d,]+\.$/);
      const { unmount } = render(hand(f, "s1", { card: got }));
      const shown = screen.getByRole("group", { name: `You drew ${C.decks[deck].name}` }).textContent!;
      expect(shown).toContain(card.text);
      expect(shown).toContain(got.then!);
      unmount();
      // Only on the phone of the player who drew it.
      expect(drawnCardIn(events, f.pub(), "s2")).toBeNull();
    }
  });

  it("repairs without houses cost nothing, and a release card keeps its own pop-up", () => {
    const deck = C.decks.tsismis.cards.some((c) => c.effect.type === "repairs") ? "tsismis" : "suerte";
    const none = draw(deck, (e) => e.type === "repairs");
    expect(drawnCardIn(none.events, none.f.pub(), "s1")!.then).toBe("Nothing to pay this time.");
    const free = draw("tsismis", (e) => e.type === "releaseCard");
    expect(drawnCardIn(free.events, free.f.pub(), "s1")).toBeNull();
  });

  it("goes when it is closed or the turn ends, and does not come back after a reload", () => {
    vi.useFakeTimers();
    const { f, events } = draw("tsismis", (e) => e.type === "gain");
    const { result, rerender } = renderHook(({ s }) => useDrawnCard(s), { initialProps: { s: snap(f, events) } });
    expect(result.current[0]).not.toBeNull();
    rAct(() => result.current[1]());
    expect(result.current[0]).toBeNull();
    rerender({ s: snap(f, events) });
    expect(result.current[0]).not.toBeNull();
    f.do("s1", { type: "endTurn" });
    rerender({ s: snap(f, []) });
    rAct(() => void vi.advanceTimersByTime(1));
    expect(result.current[0]).toBeNull();
    expect(renderHook(() => useDrawnCard(snap(f, events, "s1", true))).result.current[0]).toBeNull();
  });

  it("one that sends the player to Presinto stays 10 seconds after the turn passes", () => {
    vi.useFakeTimers();
    const { f, events } = draw("tsismis", (e) => e.type === "goToDetention");
    if (f.state.turn!.player === "s1") f.do("s1", { type: "endTurn" });
    const { result } = renderHook(({ s }) => useDrawnCard(s), { initialProps: { s: snap(f, events) } });
    expect(result.current[0]!.then).toContain("You went to Presinto");
    rAct(() => void vi.advanceTimersByTime(CARD_AFTER_TURN_MS - 100));
    expect(result.current[0]).not.toBeNull();
    rAct(() => void vi.advanceTimersByTime(200));
    expect(result.current[0]).toBeNull();
  });
});
