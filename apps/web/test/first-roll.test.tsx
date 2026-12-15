import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CenterPanel } from "../src/board/BoardApp";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { FullscreenButton } from "../src/components/FullscreenButton";
import { HOST_CHOICE_AFTER_MS, LANDED_HOLD_MS, ORDER_SCREEN_MS, OpeningRoll } from "../src/phone/OpeningRoll";
import { DICE_REVEAL_MS } from "../src/phone/Hand";
import { beforeFirstRoll, openingLine } from "../src/lib/explain";
import { describeEvent, nameOf } from "../src/lib/format";
import { dice, fakeAct, lobby } from "./fixtures";

/** Ana, Ben, Carla join; the start rolls 1+1, 6+5, 3+3, so Ben goes first, then Carla, then Ana. */
const rolledStart = () => lobby(3).do("s1", { type: "start" }).finishOpening(dice(1, 1, 6, 5, 3, 3));

describe("who goes first (add-first-player-roll)", () => {
  it("the board shows everyone's roll, highest first, until the first roll of the game", () => {
    const f = rolledStart();
    render(<CenterPanel pub={f.pub()} />);
    const list = screen.getByLabelText("Who goes first");
    const rows = [...list.querySelectorAll("li")].map((li) => ["place", "name", "total"].map((k) => li.querySelector(`.opening-${k}`)!.textContent).join(" "));
    expect(rows).toEqual(["1st Ben 11", "2nd Carla 6", "3rd Ana 2"]);
    f.do("s2", { type: "roll" }, dice(1, 2));
    expect(beforeFirstRoll(f.pub())).toBe(false);
  });

  it("each phone says where its roll put the player", () => {
    const f = rolledStart();
    expect(openingLine(f.pub(), "s2")).toBe("You rolled 11, the highest, so you go first.");
    expect(openingLine(f.pub(), "s1")).toBe("You rolled 2, so you go 3rd. Ben rolled highest and goes first.");
  });

  it("the history says who rolled highest", () => {
    const f = rolledStart();
    const started = f.events.find((e) => e.type === "started")!;
    expect(describeEvent(started, nameOf(f.pub()))).toBe("The game has started. Everyone rolled for the first turn: Ben 11, Carla 6, Ana 2. Ben goes first");
  });

  it("a tie shows the first roll and the re-roll that settled it", () => {
    // Ana 10, Ben 5, Carla 10; Ana and Carla re-roll 12 and 2.
    const f = lobby(3).do("s1", { type: "start" }).finishOpening(dice(5, 5, 2, 3, 5, 5, 6, 6, 1, 1));
    render(<CenterPanel pub={f.pub()} />);
    const rows = [...screen.getByLabelText("Who goes first").querySelectorAll("li")].map((li) =>
      ["place", "name", "total", "reroll"].map((k) => li.querySelector(`.opening-${k}`)?.textContent ?? "-").join(" "),
    );
    expect(rows).toEqual(["1st Ana 10 Tied, re-rolled 12", "2nd Carla 10 Tied, re-rolled 2", "3rd Ben 5 -"]);
    expect(openingLine(f.pub(), "s3")).toBe("You rolled 10, tied and re-rolled 2, so you go 2nd. Ana rolled highest and goes first.");
    const started = f.events.find((e) => e.type === "started")!;
    expect(describeEvent(started, nameOf(f.pub()))).toBe(
      "The game has started. Everyone rolled for the first turn: Ana 10 (tied, re-rolled 12), Carla 10 (tied, re-rolled 2), Ben 5. Ana goes first",
    );
  });
});

describe("full screen button", () => {
  const el = document.documentElement as HTMLElement & { requestFullscreen?: () => Promise<void> };
  afterEach(() => {
    delete (el as { requestFullscreen?: unknown }).requestFullscreen;
  });

  it("is hidden where the browser can't go full screen", () => {
    const { container } = render(<FullscreenButton />);
    expect(container.textContent).toBe("");
  });

  it("asks the browser for full screen and follows its answer", async () => {
    const req = vi.fn(async () => {
      Object.defineProperty(document, "fullscreenElement", { value: el, configurable: true });
      document.dispatchEvent(new Event("fullscreenchange"));
    });
    el.requestFullscreen = req;
    render(<FullscreenButton />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Full screen" })));
    expect(req).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Exit full screen" }).getAttribute("aria-pressed")).toBe("true");
    Object.defineProperty(document, "fullscreenElement", { value: null, configurable: true });
  });
});

describe("rolling for the first turn on the phone", () => {
  const phone = (f: ReturnType<typeof lobby>, seat: string, send = fakeAct()) => {
    render(
      <ConfirmProvider>
        <OpeningRoll pub={f.pub()} priv={f.priv(seat)} act={send} />
      </ConfirmProvider>,
    );
    return send;
  };

  it("shows only the dice and a Roll button, and sends a roll", async () => {
    const f = lobby(3).do("s1", { type: "start" });
    const send = phone(f, "s2");
    expect(screen.getByRole("status").textContent).toBe("Roll to see who goes first. Highest roll starts.");
    expect(screen.queryByRole("navigation")).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Roll" })));
    await waitFor(() => expect(send).toHaveBeenCalledWith({ type: "roll" }));
  });

  it("after rolling, says the total and who the game is waiting for", () => {
    const f = lobby(3).do("s1", { type: "start" }).do("s2", { type: "roll" }, dice(4, 5));
    phone(f, "s2");
    expect(screen.getByRole("status").textContent).toBe("You rolled 9. Waiting for Ana, Carla…");
    expect(screen.queryByRole("button", { name: "Roll" })).toBeNull();
    expect(screen.getByLabelText("Your roll: 4 and 5")).toBeTruthy();
  });

  it("a tied player is asked to roll again", () => {
    const f = lobby(3).do("s1", { type: "start" }).do("s1", { type: "roll" }, dice(4, 4)).do("s2", { type: "roll" }, dice(1, 2)).do("s3", { type: "roll" }, dice(5, 3));
    phone(f, "s1");
    expect(screen.getByRole("status").textContent).toBe("You rolled 8, the same as Carla. It's a tie! Roll again to settle who goes first.");
    // The dice that tied stay up until they roll again.
    expect(screen.getByLabelText("You rolled 4 and 4. Roll again")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Roll again" })).toBeTruthy();
  });

  it("nothing rolls on its own: only after a wait is the host offered a choice", async () => {
    vi.useFakeTimers();
    try {
      const f = lobby(3).do("s1", { type: "start" }).do("s1", { type: "roll" }, dice(4, 4));
      const send = phone(f, "s1");
      expect(screen.queryByRole("group", { name: "Host choice" })).toBeNull();
      act(() => void vi.advanceTimersByTime(HOST_CHOICE_AFTER_MS));
      const choice = screen.getByRole("group", { name: "Host choice" });
      expect(choice.textContent).toContain("Ben, Carla haven't rolled yet.");
      expect(screen.getByRole("button", { name: "Roll for them and continue" })).toBeTruthy();
      expect(screen.getByRole("button", { name: "Start a new game" })).toBeTruthy();
      expect(send).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("the last roll lands on the dice first, then the phone shows the turn order, then the game", async () => {
    vi.useFakeTimers();
    try {
      const f = lobby(3).do("s1", { type: "start" }).do("s1", { type: "roll" }, dice(6, 5)).do("s2", { type: "roll" }, dice(1, 2));
      let done = 0;
      const send = vi.fn(async () => {
        f.do("s3", { type: "roll" }, dice(4, 3));
        return { ok: true };
      });
      const view = render(
        <ConfirmProvider>
          <OpeningRoll pub={f.pub()} priv={f.priv("s3")} act={send} onDone={() => done++} />
        </ConfirmProvider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Roll" }));
      await act(async () => {});
      // The opening is over on the server, but this phone is still rolling its dice.
      view.rerender(
        <ConfirmProvider>
          <OpeningRoll pub={f.pub()} priv={f.priv("s3")} act={send} onDone={() => done++} />
        </ConfirmProvider>,
      );
      expect(f.pub().opening).toBeNull();
      expect(screen.getByRole("status").textContent).toBe("Rolling…");
      await act(async () => void vi.advanceTimersByTime(DICE_REVEAL_MS));
      // Their own dice stay up long enough to read before the order shows.
      expect(screen.getByLabelText("Your roll: 4 and 3")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toBe("You rolled 7. Everyone has rolled!");
      await act(async () => void vi.advanceTimersByTime(LANDED_HOLD_MS));
      const order = screen.getByRole("region", { name: "Turn order" });
      expect(order.querySelector("h2")!.textContent).toBe("You go 2nd");
      expect([...order.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["1stAnarolled 11", "2ndYourolled 7", "3rdBenrolled 3"]);
      expect(order.textContent).toContain("Highest roll starts, so Ana goes first.");
      act(() => void vi.advanceTimersByTime(ORDER_SCREEN_MS));
      expect(done).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("the last player to roll into a tie sees their dice and who they tied with before they can roll again", async () => {
    vi.useFakeTimers();
    try {
      const f = lobby(2).do("s1", { type: "start" }).do("s1", { type: "roll" }, dice(3, 4));
      const send = vi.fn(async () => {
        f.do("s2", { type: "roll" }, dice(5, 2));
        return { ok: true };
      });
      const ui = () => (
        <ConfirmProvider>
          <OpeningRoll pub={f.pub()} priv={f.priv("s2")} act={send} />
        </ConfirmProvider>
      );
      const view = render(ui());
      fireEvent.click(screen.getByRole("button", { name: "Roll" }));
      await act(async () => {});
      view.rerender(ui());
      await act(async () => void vi.advanceTimersByTime(DICE_REVEAL_MS));
      expect(screen.getByLabelText("You rolled 5 and 2. Roll again")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toBe("You rolled 7, the same as Ana. It's a tie! Roll again to settle who goes first.");
      const again = () => screen.getByRole("button", { name: "Roll again" }) as HTMLButtonElement;
      expect(again().disabled).toBe(true);
      await act(async () => void vi.advanceTimersByTime(LANDED_HOLD_MS));
      expect(again().disabled).toBe(false);
      // Nothing rolled on its own, and the dice are still up.
      expect(send).toHaveBeenCalledTimes(1);
      expect(screen.getByLabelText("You rolled 5 and 2. Roll again")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("Let's play goes straight to the game", () => {
    const f = lobby(2).do("s1", { type: "start" }).finishOpening();
    let done = 0;
    render(<OpeningRoll pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} onDone={() => done++} />, { wrapper: ConfirmProvider });
    expect(screen.getByRole("heading", { name: "You go first!" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Let's play" }));
    expect(done).toBe(1);
  });

  it("a player who isn't host never gets the choice", () => {
    vi.useFakeTimers();
    try {
      const f = lobby(3).do("s1", { type: "start" }).do("s2", { type: "roll" }, dice(4, 4));
      phone(f, "s2");
      act(() => void vi.advanceTimersByTime(HOST_CHOICE_AFTER_MS * 2));
      expect(screen.queryByRole("group", { name: "Host choice" })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("the board shows who has rolled, who is still rolling and the auto-roll countdown", () => {
    const f = lobby(3).do("s1", { type: "start" }).do("s2", { type: "roll" }, dice(4, 5));
    render(<CenterPanel pub={f.pub()} />);
    const rows = [...screen.getByLabelText("Who goes first").querySelectorAll("li")].map((li) => li.textContent?.replace(/\s+/g, " ").trim());
    expect(rows.map((r) => r?.includes("Rolling…"))).toEqual([true, false, true]);
    expect(screen.getByText("Waiting for Ana, Carla to roll")).toBeTruthy();
  });

  it("history explains the opening roll", () => {
    const f = lobby(3);
    const n = nameOf(f.do("s1", { type: "start" }).pub());
    expect(describeEvent({ type: "openingRolled", player: "s1", dice: [3, 4], round: 1, auto: true }, n)).toBe(
      "Ana hadn't rolled, so the host rolled 3 and 4 for them",
    );
    expect(describeEvent({ type: "openingTied", players: ["s1", "s3"], round: 2 }, n)).toBe("Ana and Carla tied and roll again");
    expect(describeEvent({ type: "ended", winners: [], reason: "newGame", by: "s1" }, n)).toBe("Ana (host) started a new game");
  });
});
