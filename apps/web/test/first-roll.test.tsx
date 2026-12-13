import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CenterPanel } from "../src/board/BoardApp";
import { FullscreenButton } from "../src/components/FullscreenButton";
import { beforeFirstRoll, openingLine } from "../src/lib/explain";
import { describeEvent, nameOf } from "../src/lib/format";
import { dice, lobby } from "./fixtures";

/** Ana, Ben, Carla join; the start rolls 1+1, 6+5, 3+3, so Ben goes first, then Carla, then Ana. */
const rolledStart = () => lobby(3).do("s1", { type: "start" }, dice(1, 1, 6, 5, 3, 3));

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
    const f = lobby(3).do("s1", { type: "start" }, dice(5, 5, 2, 3, 5, 5, 6, 6, 1, 1));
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
