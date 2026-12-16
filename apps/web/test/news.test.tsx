import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameEvent } from "@mte/engine";
import { PlayerList } from "../src/board/PlayerList";
import { LISTED, NEWS_MS, newsFor, useNews } from "../src/lib/news";
import type { RoomSnapshot } from "../src/lib/net";
import { NewsList, NewsPops } from "../src/phone/News";
import { place, started, type Fixture } from "./fixtures";

const snap = (f: Fixture, seat: string, events: GameEvent[] = f.events, fresh = false): RoomSnapshot => ({ public: f.pub(), private: f.priv(seat), events, receivedAt: 0, fresh });
const owned = (name: string, owner: string): Fixture => {
  const f = started(3);
  f.state.properties[place(name)]!.owner = owner;
  return f.rollTo("s1", name);
};

describe("what happened, on every phone", () => {
  it("tells the payer, the owner and everyone else about rent", () => {
    const f = owned("Sampaloc", "s2");
    const rent = f.events.find((e) => e.type === "rentPaid")!;
    const amount = rent.type === "rentPaid" ? rent.amount : 0;
    expect(amount).toBeGreaterThan(0);
    expect(newsFor(f.events, f.pub(), "s1")).toEqual([expect.objectContaining({ mine: true, title: "You paid rent", text: "To Ben, for landing on Sampaloc.", amount: -amount })]);
    expect(newsFor(f.events, f.pub(), "s2")).toEqual([expect.objectContaining({ mine: true, title: "Rent for you!", text: "Ana landed on your Sampaloc.", amount })]);
    const other = newsFor(f.events, f.pub(), "s3");
    expect(other).toEqual([expect.objectContaining({ mine: false })]);
    expect(other[0]!.text).toMatch(/^Ana paid ₱\d+ rent to Ben for Sampaloc\.$/);
  });

  it("shows a card's words to everyone, and its money once", () => {
    const f = started(3);
    const events: GameEvent[] = [
      { type: "cardDrawn", player: "s1", deck: "tsismis", card: "t1", text: "Collect ₱2,000." },
      { type: "gotFromBank", player: "s1", amount: 2000 },
    ];
    expect(newsFor(events, f.pub(), "s1")).toEqual([expect.objectContaining({ title: "Tsismis", text: "Collect ₱2,000.", amount: 2000 })]);
    expect(newsFor(events, f.pub(), "s2")).toEqual([expect.objectContaining({ text: "Ana got Tsismis: “Collect ₱2,000.”" })]);
  });

  it("says why when nothing was paid", () => {
    expect(newsFor(owned("Sampaloc", "s1").events, owned("Sampaloc", "s1").pub(), "s1")[0]).toMatchObject({ title: "Sampaloc", text: "It's yours, so there is nothing to pay." });
    const buy = started(3).rollTo("s1", "Sampaloc");
    // The buyer's own buttons say it; the others are told.
    expect(newsFor(buy.events, buy.pub(), "s1")).toEqual([]);
    expect(newsFor(buy.events, buy.pub(), "s2")[0]!.text).toBe("Ana landed on Sampaloc and can buy it.");
  });

  it("speaks to the player about Presinto, tax and debts, never as \"You owes\"", () => {
    const f = started(3);
    const events: GameEvent[] = [
      { type: "taxPaid", player: "s1", square: place("Barangay Clearance Fee"), amount: 2000 },
      { type: "detained", player: "s1", reason: "square" },
      { type: "stayedDetained", player: "s1", tries: 1 },
      { type: "released", player: "s1", how: "fee" },
      { type: "inDebt", player: "s1", creditor: "s2", amount: 500, for: "tax" },
      { type: "debtPaid", player: "s1", creditor: "s2", amount: 500 },
    ];
    expect(newsFor(events, f.pub(), "s1").map((n) => n.title)).toEqual(["Barangay Clearance Fee", "You went to Presinto", "Still in Presinto", "You're out of Presinto!", "You owe money", "Paid"]);
    for (const n of newsFor(events, f.pub(), "s1")) expect(n.text).not.toMatch(/You (owes|is|stays)/);
    expect(newsFor(events, f.pub(), "s2").slice(-2)).toEqual([expect.objectContaining({ mine: true, text: "Ana owes you ₱500 and is raising the money." }), expect.objectContaining({ mine: true, amount: 500 })]);
  });

  it("leaves rolls and turns out: the phone already shows those", () => {
    const f = started(3);
    expect(newsFor([{ type: "rolled", player: "s1", dice: [1, 2] }, { type: "turnStarted", player: "s2" }], f.pub(), "s1")).toEqual([]);
  });
});

describe("pop-ups and the list", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("pops up, then moves to the list", () => {
    const f = owned("Sampaloc", "s2");
    const { result } = renderHook(() => useNews(snap1));
    expect(result.current.pops).toHaveLength(1);
    expect(result.current.list).toHaveLength(0);
    act(() => void vi.advanceTimersByTime(NEWS_MS.mine + 50));
    expect(result.current.pops).toHaveLength(0);
    expect(result.current.list).toHaveLength(1);
    expect(f.events.length).toBeGreaterThan(0);
  });
  const snap1 = snap(owned("Sampaloc", "s2"), "s1");

  it("keeps what happened to this player when a lot happens at once", () => {
    const f = started(3);
    const many: GameEvent[] = [
      { type: "rentPaid", from: "s2", to: "s1", square: place("Pasay"), amount: 100 },
      ...Array.from({ length: 6 }, (): GameEvent => ({ type: "bought", player: "s2", square: place("Quiapo"), price: 1 })),
    ];
    const s = snap(f, "s1", many);
    const { result } = renderHook(() => useNews(s));
    expect(result.current.pops).toHaveLength(3);
    expect(result.current.pops.some((p) => p.mine)).toBe(true);
    expect(result.current.list.length).toBeLessThanOrEqual(LISTED);
  });

  it("tells nothing old to a phone that just connected", () => {
    const s = snap(owned("Sampaloc", "s2"), "s1", undefined, true);
    const { result } = renderHook(() => useNews(s));
    expect(result.current.pops).toEqual([]);
  });

  it("shows the money with a plus or a minus", () => {
    const items = [{ id: 1, mine: true, title: "You paid rent", text: "To Ben.", amount: -70 }];
    const { unmount } = render(<NewsPops items={items} reduce />);
    expect(screen.getByRole("log", { name: "What just happened" }).textContent).toContain("−₱70");
    unmount();
    render(<NewsList items={items} />);
    expect(screen.getByLabelText("Latest news").textContent).toContain("You paid rent: To Ben. −₱70");
  });
});

it("a small placard does not repeat the name in what its player is doing", () => {
  const { rerender } = render(<PlayerList pub={started(3).pub()} />);
  expect(screen.getByText("Ana is about to roll")).toBeTruthy();
  rerender(<PlayerList pub={started(8).pub()} />);
  expect(screen.getByText("About to roll")).toBeTruthy();
});
