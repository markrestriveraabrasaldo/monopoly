import { fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Bundle } from "@mte/engine";
import { PlayerList } from "../src/board/PlayerList";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import type { RoomSnapshot } from "../src/lib/net";
import { Hand } from "../src/phone/Hand";
import { momentFor, PhoneMomentCard, usePhoneMoment, type PhoneMoment } from "../src/phone/Moments";
import { Trade } from "../src/phone/Trade";
import { fakeAct, place, started, type Fixture } from "./fixtures";

const b = (properties: number[] = [], cash = 0, releaseCards: string[] = []): Bundle => ({ properties, cash, releaseCards });
const hold = (f: Fixture, seat: string, ...ids: string[]) => {
  for (const d of Object.values(f.state.decks)) d.splice(0, d.length, ...d.filter((c) => !ids.includes(c)));
  f.player(seat).releaseCards = ids;
  return f;
};
const next = (f: Fixture, id: string) => {
  for (const d of Object.values(f.state.decks)) if (d.includes(id)) d.unshift(...d.splice(d.indexOf(id), 1));
  return f;
};
const snap = (f: Fixture, seat: string, fresh = false) => ({ public: f.pub(), private: f.priv(seat), events: fresh ? [] : f.events, fresh, receivedAt: 0 }) as unknown as RoomSnapshot;
const show = (m: PhoneMoment, onClose = vi.fn()) => {
  render(<PhoneMomentCard moment={m} onClose={onClose} />);
  return onClose;
};
const logos = (el: ParentNode) => el.querySelectorAll(".release-logo").length;

describe("getting a release card", () => {
  it("pops up for the player who drew it and for nobody else", () => {
    const f = next(started(3), "t6").do("s1", { type: "roll" }, (() => { const q = [1, 2]; return () => ((q.shift() ?? 6) - 1) / 6 + 0.01; })());
    expect(f.events).toContainEqual(expect.objectContaining({ type: "cardDrawn", card: "t6", player: "s1" }));
    expect(momentFor(f.events, f.pub(), "s1", [], null)).toEqual({ kind: "release" });
    expect(momentFor(f.events, f.pub(), "s2", [], null)).toBeNull();
  });

  it("does not pop up for another card", () => {
    const f = started(3);
    expect(momentFor([{ type: "cardDrawn", player: "s1", deck: "tsismis", card: "t1", text: "x" }], f.pub(), "s1", [], null)).toBeNull();
  });

  it("says what it does, what it saves and that it can be traded, and one tap closes it", () => {
    const close = show({ kind: "release" });
    const pop = screen.getByRole("dialog", { name: "You got a release card" });
    for (const t of ["You got a release card!", "If you land in Presinto, use it to get out free instead of paying ₱500.", "It works once. You can also trade it to another player."]) expect(pop.textContent).toContain(t);
    expect(logos(pop)).toBe(1);
    fireEvent.click(within(pop).getByRole("button", { name: "Got it" }));
    expect(close).toHaveBeenCalledOnce();
  });

  it("does not come back after a reload, and a note about another trade does not take it away", () => {
    const f = started(3);
    const drew = { ...snap(f, "s1"), events: [{ type: "cardDrawn", player: "s1", deck: "tsismis", card: "t6", text: "x" }] } as unknown as RoomSnapshot;
    const traded = { ...snap(f, "s1"), events: [{ type: "traded", a: "s2", b: "s3", aGave: { properties: [], releaseCards: 0, cash: true }, bGave: { properties: [], releaseCards: 0, cash: false } }] } as unknown as RoomSnapshot;
    const live = renderHook(({ s }) => usePhoneMoment(s), { initialProps: { s: drew } });
    expect(live.result.current[0]).toEqual({ kind: "release" });
    live.rerender({ s: traded });
    expect(live.result.current[0]).toEqual({ kind: "release" });
    const reloaded = renderHook(() => usePhoneMoment(snap(f, "s1", true)));
    expect(reloaded.result.current[0]).toBeNull();
  });

  it("from a trade it is on the trade card, with what it does", () => {
    show({ kind: "traded", gave: b([], 100), got: b([], 0, ["t6"]), mortgaged: [], fee: null, other: "Ben" });
    const card = screen.getByRole("dialog", { name: "Trade done" });
    expect(within(card).getByRole("group", { name: "You got" }).textContent).toContain("Release card");
    expect(card.textContent).toContain("You got a release card! Use it to leave Presinto without paying ₱500. It works once, and you can trade it.");
  });

  it("giving one away says nothing about getting one", () => {
    show({ kind: "traded", gave: b([], 0, ["t6"]), got: b([], 100), mortgaged: [], fee: null, other: "Ben" });
    expect(screen.getByRole("dialog").textContent).not.toContain("You got a release card");
  });

  it("from a bankrupt player it is on the card that says what was received", () => {
    const f = hold(started(3), "s1", "s8");
    f.player("s1").cash = 0;
    f.player("s1").debt = { creditor: "s2", amount: 900, for: "rent", square: place("Sampaloc") };
    const before = f.pub();
    f.do("s1", { type: "declareBankruptcy", confirmed: true });
    const m = momentFor(f.events, f.pub(), "s2", [], before)!;
    expect(m).toMatchObject({ kind: "received", releaseCards: 1 });
    show(m);
    expect(screen.getByRole("dialog").textContent).toContain("You got a release card!");
  });
});

describe("the release card on Hand", () => {
  const hand = (f: Fixture) => render(<ConfirmProvider><Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} /></ConfirmProvider>);
  const held = () => screen.queryByRole("group", { name: "Release card you hold" });

  it("is above the buttons while the player holds one, and gone when they do not", () => {
    const { unmount } = hand(hold(started(3), "s1", "t6"));
    expect(held()!.textContent).toBe("Release cardGets you out of Presinto free, once. You can also trade it.");
    expect(held()!.compareDocumentPosition(screen.getByRole("button", { name: /Roll dice/ })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    unmount();
    hand(hold(started(3), "s2", "t6"));
    expect(held()).toBeNull();
  });

  it("says when there are two", () => {
    hand(hold(started(3), "s1", "t6", "s8"));
    expect(held()!.textContent).toContain("2 release cards");
  });
});

describe("release cards in a trade", () => {
  const trade = (f: Fixture, act = fakeAct()) => {
    const ui = () => <ConfirmProvider><Trade pub={f.pub()} priv={f.priv("s1")} act={act} /></ConfirmProvider>;
    const { rerender } = render(ui());
    return { act, again: () => rerender(ui()) };
  };
  const side = (name: string) => within(screen.getByRole("group", { name }));
  const open = () => fireEvent.click(screen.getByRole("button", { name: "Trade with Ben" }));

  it("can be given and asked for", async () => {
    const f = hold(hold(started(3), "s1", "t6"), "s2", "s8");
    const { act } = trade(f);
    open();
    expect(screen.getByRole("group", { name: "You get" }).textContent).toContain("Ben has one");
    fireEvent.click(side("You give").getByRole("checkbox", { name: /Release card/ }));
    fireEvent.click(side("You get").getByRole("checkbox", { name: /Release card/ }));
    fireEvent.click(screen.getByRole("button", { name: "Send offer" }));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "offer", to: "s2", give: b([], 0, ["t6"]), get: b([], 0, ["s8"]) }));
  });

  it("shows no row when neither player has one, even if a third does", () => {
    trade(hold(started(3), "s3", "t6"));
    open();
    expect(screen.queryByRole("checkbox", { name: /Release card/ })).toBeNull();
  });

  it("drops a ticked card that its holder used before the offer was sent", async () => {
    const f = hold(started(3), "s2", "t6");
    const { act, again } = trade(f);
    open();
    fireEvent.click(side("You get").getByRole("checkbox", { name: /Release card/ }));
    f.player("s2").releaseCards = [];
    again();
    expect(screen.queryByRole("checkbox", { name: /Release card/ })).toBeNull();
    fireEvent.change(screen.getByLabelText("Cash you give"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Send offer" }));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "offer", to: "s2", give: b([], 50), get: b() }));
  });

  it("an offer names it with its logo, and a counter-offer keeps it ticked", () => {
    const f = hold(started(3), "s1", "t6").do("s2", { type: "offer", to: "s1", give: b([], 400), get: b([], 0, ["t6"]) });
    trade(f);
    const card = screen.getByRole("group", { name: "Offer from Ben" });
    expect(card.textContent).toMatch(/You give\s*1 release card/);
    expect(logos(card)).toBe(1);
    fireEvent.click(within(card).getByRole("button", { name: "Counter" }));
    expect((side("You give").getByRole("checkbox", { name: /Release card/ }) as HTMLInputElement).checked).toBe(true);
  });
});

describe("the release card badge on the TV", () => {
  const badge = (f: Fixture, seat: string) => {
    const { container, unmount } = render(<PlayerList pub={f.pub()} />);
    const el = container.querySelector(`[data-placard="${seat}"] .release-badge`);
    const out = el && [el.getAttribute("aria-label"), el.textContent];
    const all = container.querySelectorAll(".release-badge").length;
    unmount();
    return { out, all };
  };

  it("is on the holder only, and moves when it is traded", () => {
    const f = hold(started(3), "s1", "t6");
    expect(badge(f, "s1")).toEqual({ out: ["Release card", "Release card"], all: 1 });
    f.do("s1", { type: "offer", to: "s2", give: b([], 0, ["t6"]), get: b([], 10) }).do("s2", { type: "acceptOffer", offer: f.state.offers.at(-1)!.id, confirmed: true });
    expect(badge(f, "s1").out).toBeNull();
    expect(badge(f, "s2").out).toEqual(["Release card", "Release card"]);
  });

  it("counts two, and shows none when nobody holds one", () => {
    expect(badge(hold(started(3), "s1", "t6", "s8"), "s1").out).toEqual(["2 release cards", "2 release cards"]);
    expect(badge(started(3), "s1").all).toBe(0);
  });

  it("is the logo alone with many players, with the number for two", () => {
    expect(badge(hold(started(8), "s1", "t6"), "s1").out).toEqual(["Release card", ""]);
    expect(badge(hold(started(8), "s1", "t6", "s8"), "s1").out).toEqual(["2 release cards", "2"]);
  });
});
