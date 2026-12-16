import { TUTORIAL_CHAPTER_STEPS, type PublicView } from "@mte/engine";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeTour } from "../src/board/HomeTour";
import { Home } from "../src/Home";
import { forgetGame, lastChampion, lastGame, rememberGame } from "../src/lib/lastGame";
import { parseRoute } from "../src/lib/routes";
import { boardStore } from "../src/lib/storage";
import { lobby } from "./fixtures";

const ROOM = "abcdefghijklmnopqrstuvwx";
const keys = { boardSecret: "BOARD", joinSecret: "JOIN" };
const ended = (over: Partial<PublicView> = {}): PublicView => {
  const pub = lobby(2).pub();
  const [a, b] = pub.players;
  return { ...pub, phase: "ended", endReason: "timeLimit", winners: [a!.id], results: [{ id: a!.id, cash: 900, netWorth: 18450 }, { id: b!.id, cash: 100, netWorth: 100 }], ...over };
};

beforeEach(() => {
  localStorage.clear();
  location.hash = "";
  // jsdom has no sound: the tour then shows its captions.
  vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new Error("no sound here"));
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("continue last game", () => {
  it("is not offered when this screen has no game", () => {
    render(<Home />);
    expect(screen.queryByRole("button", { name: /Continue last game/ })).toBeNull();
  });

  it("names the players and reopens the same board", () => {
    boardStore.set(ROOM, keys);
    rememberGame(ROOM, lobby(2).pub());
    render(<Home />);
    const button = screen.getByRole("button", { name: /Continue last game/ });
    expect(button.textContent).toContain("Ana and Ben");
    fireEvent.click(button);
    expect(parseRoute(location.hash)).toEqual({ name: "board", roomId: ROOM, ...keys });
  });

  it("is not offered for an empty lobby, after 24 hours, without this screen's key, or with a damaged record", () => {
    rememberGame(ROOM, lobby(2).pub());
    expect(lastGame()).toBeNull();
    boardStore.set(ROOM, keys);
    expect(lastGame()?.roomId).toBe(ROOM);
    expect(lastGame(Date.now() + 25 * 3_600_000)).toBeNull();
    localStorage.setItem("mte.lastGame", "{oops");
    expect(lastGame()).toBeNull();
    rememberGame(ROOM, lobby(0).pub());
    expect(lastGame()).toBeNull();
  });

  it("goes away when the game ends or its room is gone, but another room's end leaves it", () => {
    boardStore.set(ROOM, keys);
    rememberGame(ROOM, lobby(2).pub());
    forgetGame("another");
    expect(lastGame()).not.toBeNull();
    rememberGame(ROOM, ended());
    expect(lastGame()).toBeNull();
  });
});

describe("last champion", () => {
  it("shows who won and what they were worth", () => {
    rememberGame(ROOM, ended());
    render(<Home />);
    expect(document.querySelector(".home-champion")!.textContent).toBe("Last champion: Ana, worth ₱18,450");
  });

  it("names everyone in a shared win, and a game closed for a new one changes nothing", () => {
    const pub = ended();
    rememberGame(ROOM, { ...pub, winners: pub.players.map((p) => p.id) });
    expect(lastChampion()).toEqual({ names: ["Ana", "Ben"], worth: null });
    rememberGame(ROOM, { ...pub, endReason: "newGame", winners: [] });
    expect(lastChampion()).toEqual({ names: ["Ana", "Ben"], worth: null });
  });
});

describe("watch how to play", () => {
  it("asks for the language, plays the tour in it and comes back", async () => {
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "Watch how to play" }));
    fireEvent.click(screen.getByRole("button", { name: "Taglish" }));
    expect(await screen.findByText(/^Part 1 \/ 8/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Naka-pause muna ang tutorial.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("button", { name: "Start a new game" })).toBeTruthy();
  });

  it("starts on the first language, and Cancel or Back returns without choosing", () => {
    render(<Home />);
    const open = () => fireEvent.click(screen.getByRole("button", { name: "Watch how to play" }));
    open();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Taglish" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("button", { name: "Taglish" })).toBeNull();
    open();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Watch how to play" })).toBeTruthy();
  });

  it("moves between parts, and closes after the last one or with Escape", () => {
    const onClose = vi.fn();
    render(<HomeTour lang="en" onClose={onClose} />);
    expect((screen.getByRole("button", { name: "Back" }) as HTMLButtonElement).disabled).toBe(true);
    for (let i = 1; i < TUTORIAL_CHAPTER_STEPS.length; i++) fireEvent.click(screen.getByRole("button", { name: "Next part" }));
    expect(screen.getByText(/^Chapter 8 \/ 8/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
