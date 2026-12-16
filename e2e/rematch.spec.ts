import { expect, test, type Page } from "@playwright/test";
import { advance, join, openBoard, setDice, startGame, tab } from "./helpers";

const PHONES = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 430, height: 932 },
  { width: 740, height: 360 },
];

/** Nothing sticks out sideways, and every button is big enough to tap, on small, large and turned phones. */
async function fits(page: Page): Promise<void> {
  const before = page.viewportSize()!;
  for (const size of PHONES) {
    await page.setViewportSize(size);
    await page.waitForTimeout(100);
    const wrong = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const out = document.documentElement.scrollWidth > w ? ["the page scrolls sideways"] : [];
      for (const b of document.querySelectorAll<HTMLElement>(".rematch button, .modal button, .rm-chip, .rm-answers .nm")) {
        const r = b.getBoundingClientRect();
        if (r.left < 0 || r.right > w || (b.tagName === "BUTTON" && r.height < 44)) out.push(`${b.textContent}: ${r.left}-${r.right}, ${r.height} high`);
      }
      return out;
    });
    expect(wrong, `${size.width}x${size.height}`).toEqual([]);
  }
  await page.setViewportSize(before);
}

test("a rematch: one yes, one no, one silent, one new player, and nobody scans twice", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  const carla = await join(browser, joinLink, "Carla", /Bangka/);
  const dodong = await join(browser, joinLink, "Dodong", /Kalesa/);
  await ana.getByLabel("Turn timer").selectOption("0");
  await startGame(ana, ben, carla, dodong);

  // Time runs out, and the player on turn plays the last one.
  await advance(board, roomId, 90 * 60_000);
  await expect(board.getByText("Final turn", { exact: true })).toBeVisible();
  await setDice(board, roomId, 2, 4);
  const all = [ana, ben, carla, dodong];
  const ready = (p: Page) => p.locator('.roll-btn:not([aria-disabled="true"])');
  await expect.poll(async () => (await Promise.all(all.map((p) => ready(p).count()))).some((n) => n > 0)).toBe(true);
  for (const p of all) {
    if (!(await ready(p).count())) continue;
    await ready(p).click();
    await p.getByRole("button", { name: "Don't buy" }).click();
    await p.getByRole("button", { name: "End turn" }).click();
    break;
  }
  await expect(ben.getByLabel("Results")).toContainText("Ana can call everyone to a rematch", { timeout: 15_000 });
  await ana.getByRole("button", { name: "Play again" }).click();
  await fits(ana);
  await ana.getByRole("button", { name: "Play again with everyone" }).click();

  // The TV opens the new lobby by itself, and Ana's phone is in it as the host.
  await expect(board.getByRole("heading", { name: "Rematch! 1 is in" })).toBeVisible();
  await expect(board.getByText("Turn timer: off")).toBeVisible();
  await expect(ana.getByText("One more player is needed")).toBeVisible();
  expect(board.url()).not.toContain(roomId);

  await fits(ben);
  await ben.getByRole("button", { name: "Yes, I'm in!" }).click();
  await expect(ben.getByText("You're in!", { exact: true })).toBeVisible();
  await carla.getByRole("button", { name: "Not this time" }).click();
  await expect(carla.getByText("You're sitting this one out")).toBeVisible();
  await fits(carla);

  const seats = board.getByRole("list", { name: "Players" });
  await expect(seats).toContainText("CarlaNot this time");
  await expect(seats).toContainText("DodongDeciding");
  await expect(board.getByRole("status")).toContainText("Dodong, answer on your phone. Ana can start now, or wait.");

  // Someone new scans the TV's code; Dodong's vehicle is kept for Dodong, Carla's is free again.
  const link = (await board.getByLabel("Join QR code").getAttribute("data-qr-text"))!;
  const elena = await browser.newContext().then((c) => c.newPage());
  await elena.goto(link);
  await expect(elena.getByRole("button", { name: /Kalesa/ })).toBeDisabled();
  await elena.getByLabel("Your name").fill("Elena");
  await elena.getByRole("button", { name: /Bangka/ }).click();
  await elena.getByRole("button", { name: "Join game" }).click();
  await expect(board.getByRole("heading", { name: "Rematch! 3 are in" })).toBeVisible();

  // Carla changes their mind, and picks another vehicle because theirs is gone.
  await carla.getByRole("button", { name: "Join after all" }).click();
  await expect(carla.getByRole("heading", { name: "Pick again to join" })).toBeVisible();
  await fits(carla);
  await carla.getByRole("button", { name: /Taxi/ }).click();
  await carla.getByRole("button", { name: "Join the rematch" }).click();
  await expect(board.getByRole("heading", { name: "Rematch! 4 are in" })).toBeVisible();
  await fits(ana);

  await ana.getByRole("button", { name: "Start game" }).click();
  await expect(dodong.getByText("The rematch has started")).toBeVisible();
  for (const p of [ana, ben, carla, elena]) await expect(p.getByLabel("Roll for the first turn")).toBeVisible();
  // Everyone is still in the tab they began with.
  for (const p of [ana, ben, carla, dodong]) expect(p.context().pages()).toHaveLength(1);
  // A reload keeps the new seat.
  await ben.reload();
  await expect(ben.getByLabel("Roll for the first turn")).toBeVisible();
});

test("the host calls a rematch in the middle of a game", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await startGame(ana, ben);
  await tab(ana, /Options/).click();
  await ana.getByRole("button", { name: /Start over/ }).click();
  await ana.getByRole("button", { name: "New game with same players" }).click();
  await fits(ana);
  await ana.getByRole("button", { name: "Keep playing" }).click();
  await expect(board.getByRole("grid", { name: "Game board" })).toBeVisible();

  // The TV's settings ask the host, whose phone can be on any tab.
  await tab(ana, /Hand/).click();
  await board.getByRole("button", { name: "Settings" }).click();
  const same = board.getByRole("button", { name: "New game with same players" });
  const panel = board.getByRole("group", { name: "Board settings" });
  const before = { same: (await same.boundingBox())!, panel: (await panel.boundingBox())! };
  await same.click();
  await expect(board.getByText("Ana, answer on your phone.")).toBeVisible();
  // The answer goes under the buttons: they keep their size and place in a panel that is as wide as before.
  const after = { same: (await same.boundingBox())!, panel: (await panel.boundingBox())! };
  for (const k of ["x", "width", "height"] as const) expect(Math.abs(after.same[k] - before.same[k])).toBeLessThan(1);
  expect(Math.abs(after.panel.width - before.panel.width)).toBeLessThan(1);
  await expect(ana.getByRole("dialog")).toContainText("Someone asked for this on the TV.");
  await fits(ana);
  await ana.getByRole("button", { name: "Keep playing" }).click();
  await expect(board.getByText("Ana wants to keep playing.")).toBeVisible();
  // Asked again while Ana's phone is closed: the question is there when it comes back, and after a reload.
  const url = ana.url();
  await ana.goto("about:blank");
  await same.click();
  await expect(board.getByText("Ana's phone is away.")).toBeVisible();
  await ana.goto(url);
  await expect(ana.getByRole("dialog")).toContainText("Someone asked for this on the TV.");
  await ana.reload();
  await expect(ana.getByRole("dialog")).toContainText("Someone asked for this on the TV.");
  await ana.getByRole("button", { name: "End and play again" }).click();
  await ben.getByRole("button", { name: "Yes, I'm in!" }).click();
  await expect(board.getByRole("heading", { name: "Rematch! 2 are in" })).toBeVisible();
  // Ben takes another name and ride before the start.
  await ben.getByRole("button", { name: "Change my name or ride" }).click();
  await fits(ben);
  await ben.getByLabel("Your name").fill("Benjie");
  await ben.getByRole("button", { name: /Taxi/ }).click();
  await ben.getByRole("button", { name: "Save" }).click();
  await expect(board.getByRole("list", { name: "Players" })).toContainText("Benjie");
  await startGame(ana, ben);
  await expect(board.getByRole("grid", { name: "Game board" })).toBeVisible();
});
