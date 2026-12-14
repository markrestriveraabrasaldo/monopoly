import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewGameButton } from "../src/components/NewGameButton";

const room = { roomId: "r2", boardSecret: "b2", joinSecret: "j2" };

describe("new game on the board", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    location.hash = "";
  });

  it("mid-game needs a second tap, then opens a fresh room on this screen", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(room), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<NewGameButton confirmFirst />);
    fireEvent.click(screen.getByRole("button", { name: "New game" }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toContain("This screen leaves the current game");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Tap again: leave this game" })));
    expect(fetchMock).toHaveBeenCalledWith("/api/rooms", { method: "POST" });
    expect(location.hash).toBe("#/board/r2/b2/j2");
  });

  it("after the game, one tap is enough", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(room), { status: 200 })));
    render(<NewGameButton confirmFirst={false} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "New game" })));
    expect(location.hash).toBe("#/board/r2/b2/j2");
  });

  it("says so when the server can't make a room, and stays on this game", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    location.hash = "#/board/r1/b1/j1";
    render(<NewGameButton confirmFirst={false} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "New game" })));
    expect(screen.getByRole("alert").textContent).toContain("Couldn't start a new game");
    expect(location.hash).toBe("#/board/r1/b1/j1");
  });
});
