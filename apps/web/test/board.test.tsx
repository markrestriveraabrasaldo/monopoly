import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import type { GameEvent } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Board } from "../src/board/Board";
import { Celebration } from "../src/board/Moments";
import { fromPublic } from "../src/anim/plan";
import { CenterPanel, LobbyBoard, SideHeader } from "../src/board/BoardApp";
import { History, useHistory } from "../src/board/History";
import { PlayerList } from "../src/board/PlayerList";
import { Home } from "../src/Home";
import { historyRows, nameOf } from "../src/lib/format";
import { joinLink, parseRoute } from "../src/lib/routes";
import { boardStore } from "../src/lib/storage";
import { lobby, started, place } from "./fixtures";

afterEach(() => vi.unstubAllGlobals());

describe("board page and lobby (12.1)", () => {
  it("creates a room, keeps the board secret on this device and opens the board", async () => {
    const created = { roomId: "abcdefghijklmnopqrstuvwx", joinSecret: "JOIN-SECRET", boardSecret: "BOARD-SECRET" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(created), { status: 201 })));
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: /Start a new game/ }));
    await waitFor(() => expect(location.hash).toContain("abcdefghijklmnopqrstuvwx"));
    expect(boardStore.get(created.roomId)).toEqual({ boardSecret: "BOARD-SECRET", joinSecret: "JOIN-SECRET" });
    expect(parseRoute(location.hash)).toEqual({ name: "board", roomId: created.roomId, boardSecret: "BOARD-SECRET", joinSecret: "JOIN-SECRET" });
  });

  it("tells newcomers how to play on the start page", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { name: "Manila Tycoon Exposed" })).toBeTruthy();
    expect(screen.getByText(/2 to 6 players/)).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "How to play" })).getAllByRole("listitem").map((li) => li.querySelector("b")!.textContent)).toEqual([
      "1. Open it on a TV",
      "2. Scan to join",
      "3. Buy and trade",
    ]);
  });

  it("tells people on a TV to save the page instead of opening it on a TV", () => {
    const agent = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/108.0.0.0");
    try {
      render(<Home />);
      const cards = within(screen.getByRole("list", { name: "How to play" })).getAllByRole("listitem");
      expect(cards.map((li) => li.querySelector("b")!.textContent)).toEqual(["1. Save this page", "2. Scan to join", "3. Buy and trade"]);
      expect(cards[0]!.textContent).toContain("never type the address again");
    } finally {
      agent.mockRestore();
    }
  });

  it("shows a join QR that encodes the join link and never the board secret", () => {
    const link = joinLink("https://game.test", "room123", "JOIN-SECRET");
    render(<LobbyBoard pub={lobby(2).pub()} link={link} />);
    const qr = screen.getByLabelText("Join QR code");
    expect(qr.getAttribute("data-qr-text")).toBe("https://game.test/#/join/room123/JOIN-SECRET");
    expect(document.body.innerHTML).not.toContain("BOARD-SECRET");
    expect(screen.getByText("Ana")).toBeTruthy();
    expect(screen.getByText("Ben")).toBeTruthy();
    expect(screen.getByText("host")).toBeTruthy();
  });

  it("shows the free seats and says what happens next", () => {
    const say = (n: number) => {
      const { unmount } = render(<LobbyBoard pub={lobby(n).pub()} link="https://game.test/#/join/r/s" />);
      const out = [screen.queryAllByText("Free seat").length, screen.getByRole("status").textContent];
      unmount();
      return out;
    };
    expect(say(0)).toEqual([6, "The first player to join is the host."]);
    expect(say(1)).toEqual([5, "Ana is the host. One more player and you can start."]);
    expect(say(3)).toEqual([3, "Ready when you are! Ana starts the game on their phone."]);
    expect(say(6)).toEqual([0, "The game is full: six players is the most. Ana starts the game on their phone."]);
    expect(screen.queryByText(/Players \(/)).toBeNull();
    render(<LobbyBoard pub={lobby(6).pub()} link="https://game.test/#/join/r/s" />);
    expect(screen.getByText("Players (6/6)")).toBeTruthy();
  });

  it("reminds the room to stop the TV from going idle", () => {
    render(<LobbyBoard pub={lobby(2).pub()} link="https://game.test/#/join/r/s" />);
    const note = screen.getByRole("complementary", { name: "Keep the TV on" });
    for (const t of ["Turn off its screen saver first", "screen saver, sleep timer or auto power off", "wake it with the remote"]) expect(note.textContent).toContain(t);
  });
});

describe("board (12.2, restyled by add-jeepney-look-and-feel)", () => {
  it("draws ownership, buildings, mortgages and detention, and no cash", () => {
    const f = started(3);
    f.state.properties[place("Sampaloc")] = { owner: "s2", level: 2, mortgaged: false };
    f.state.properties[place("Santa Mesa")] = { owner: "s2", level: 0, mortgaged: true };
    f.player("s3").position = place("Presinto");
    f.player("s3").detention = 0;
    f.player("s1").cash = 12345;
    f.player("s2").cash = 23456;
    const pub = f.pub();
    render(
      <>
        <Board pub={pub}>
          <CenterPanel pub={pub} />
        </Board>
        <SideHeader turnMs={60_000} gameMs={null} />
        <PlayerList pub={pub} />
      </>,
    );
    expect(document.querySelectorAll("[data-square]")).toHaveLength(40);
    const sampaloc = document.querySelector(`[data-square="${place("Sampaloc")}"]`)!;
    expect(sampaloc.getAttribute("aria-label")).toBe("Sampaloc, owned by Ben, rent ₱980");
    expect(sampaloc.querySelector('[aria-label="2 houses"]')).toBeTruthy();
    expect(document.querySelector(`[data-square="${place("Santa Mesa")}"]`)!.getAttribute("aria-label")).toContain("mortgaged");
    const carla = document.querySelector('[data-token="s3"]')!;
    expect(carla.getAttribute("data-at")).toBe(String(place("Presinto")));
    expect(carla.getAttribute("data-detained")).toBe("true");
    expect(screen.getByText("detained")).toBeTruthy();
    expect(document.querySelector("[data-turn-banner]")!.textContent!.trim()).toBe("Ana's turn");
    expect(screen.getByLabelText("Turn timer").textContent).toBe("Turn 1:00");
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/12,?345/);
    expect(text).not.toMatch(/23,?456/);
    expect(text).not.toMatch(/15,?000/);
  });

  it("marks offline players and the host", () => {
    const f = started(3).do(null, { type: "disconnect", seat: "s2" });
    render(<PlayerList pub={f.pub()} />);
    expect(screen.getByText("offline")).toBeTruthy();
    expect(screen.getByText("host")).toBeTruthy();
  });
});

describe("history, banners and results (12.3)", () => {
  it("describes a completed trade with properties and no cash amount", () => {
    const f = started(3);
    const events: GameEvent[] = [
      { type: "traded", a: "s1", b: "s2", aGave: { properties: [place("Sampaloc")], releaseCards: 0, cash: false }, bGave: { properties: [place("Tondo"), place("Paco")], releaseCards: 1, cash: true } },
      { type: "rentPaid", from: "s3", to: "s1", square: place("Sampaloc"), amount: 70 },
    ];
    const pub = f.pub();
    const { result } = renderHook(() => useHistory(events, pub));
    render(<History lines={result.current} />);
    const text = screen.getByLabelText("Game history").textContent ?? "";
    const entries = screen.getAllByRole("listitem").map((li) => [...li.children].map((c) => c.textContent));
    // Newest first, and every player starts a line of their own.
    expect(entries).toEqual([
      ["Carla paid ₱70 rent", "Ana got it for Sampaloc"],
      ["A trade is done", "Ana gave Sampaloc", "Ben gave Tondo, Paco, a release card + cash"],
    ]);
    expect(text.split("trade")[1]).not.toMatch(/₱/);
  });

  it("never puts a second player's name in the middle of a history line", () => {
    const pub = started(3).pub();
    const name = nameOf(pub);
    const events: GameEvent[] = [
      { type: "started", order: ["s2", "s1", "s3"], rolls: [{ player: "s1", dice: [1, 2], round: 1 }, { player: "s2", dice: [5, 6], round: 1 }, { player: "s3", dice: [1, 2], round: 1 }, { player: "s1", dice: [4, 4], round: 2 }, { player: "s3", dice: [1, 1], round: 2 }] },
      { type: "openingTied", players: ["s1", "s3"], round: 1 },
      { type: "rentPaid", from: "s1", to: "s2", square: 1, amount: 60 },
      { type: "inDebt", player: "s1", creditor: "s2", amount: 60, for: "rent" },
      { type: "debtPaid", player: "s1", creditor: "s2", amount: 60 },
      { type: "offerOpened", from: "s1", to: "s2" },
      { type: "offerClosed", from: "s1", to: "s2", outcome: "declined" },
      { type: "offerClosed", from: "s1", to: "s2", outcome: "closed" },
      { type: "autoPlayed", player: "s1", by: "timer" },
      { type: "out", player: "s1", reason: "bankrupt", creditor: "s2", properties: [], owed: null },
      { type: "ended", winners: ["s2", "s3"], reason: "timeLimit" },
    ] as GameEvent[];
    for (const e of events)
      for (const row of historyRows(e, name)!) {
        const found = [...row.matchAll(/Ana|Ben|Carla/g)];
        expect(found.length, row).toBeLessThanOrEqual(1);
        if (found[0]) expect(found[0].index, row).toBe(0);
      }
    expect(historyRows(events[0]!, name)).toEqual(["The game has started", "Ben goes first with 11", "Ana rolled 3 (tied, re-rolled 8)", "Carla rolled 3 (tied, re-rolled 2)"]);
  });

  it("shows paused, waiting and final-turn banners", () => {
    const f = started(3).do(null, { type: "disconnect", seat: "s1" });
    f.state.finalTurn = true;
    render(<CenterPanel pub={f.pub()} />);
    expect(screen.getByText("Final turn")).toBeTruthy();
    expect(screen.getByText("Waiting for Ana to reconnect")).toBeTruthy();
    f.state.paused = true;
    render(<CenterPanel pub={f.pub()} />);
    expect(screen.getByText("Paused by the host")).toBeTruthy();
  });

  it("shows the results screen when the game ends", () => {
    const f = started(2).do("s2", { type: "leave", confirmed: true });
    render(<Celebration shown={fromPublic(f.pub())} pub={f.pub()} level="full" />);
    expect(screen.getByLabelText("Results").textContent).toContain("Ana");
    expect(screen.getByText("Ana wins!")).toBeTruthy();
    expect(screen.getAllByText("Last one standing").length).toBeGreaterThan(0);
  });
});
