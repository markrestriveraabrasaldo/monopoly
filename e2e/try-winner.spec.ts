import { expect, test } from "@playwright/test";
import { join, openBoard, startGame } from "./helpers";

test("the winner screen can be tried from Settings, and the game goes on afterwards", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await startGame(ana, ben);
  await board.getByRole("button", { name: "Settings" }).click();
  await board.getByRole("button", { name: "Show winner screen" }).click();
  await expect(board.locator('[data-moment="celebrate"]')).toBeVisible();
  await expect(board.getByText(/(Ana|Ben) wins!/)).toBeVisible();
  await expect(board.locator('[data-moment="celebrate"]')).toHaveCount(0, { timeout: 20_000 });
  await expect(board.locator(".token").first()).toBeVisible();
  await expect(board.getByRole("button", { name: "Settings" })).toBeVisible();
  // Nobody's game ended.
  await expect(ana.getByText("PANALO", { exact: false })).toHaveCount(0);
  const canRoll = async () => (await Promise.all([ana, ben].map((p) => p.locator('.roll-btn:not([aria-disabled="true"])').count()))).some((n) => n > 0);
  await expect.poll(canRoll).toBe(true);
});
