import { expect, test } from "@playwright/test";
import { join, openBoard, phone, playOrder, setDice, tab } from "./helpers";

test("refuses a ninth player", async ({ browser }) => {
  const { joinLink } = await openBoard(browser);
  const tokens = [/Jeepney/, /Tricycle/, /Bangka/, /Kalesa/, /Pedicab/, /Bus/, /Taxi/, /Habal/];
  for (const [i, t] of tokens.entries()) await join(browser, joinLink, `P${i + 1}`, t);
  const ninth = await phone(browser, joinLink);
  await expect(ninth.getByText("This room is full.")).toBeVisible();
  await expect(ninth.getByRole("button", { name: "Join game" })).toHaveCount(0);
});

test("refuses late joins, out-of-turn rolls, double-tap buys and non-host pauses", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await ana.getByRole("button", { name: /Start game/ }).click();
  const [first] = await playOrder(board);
  const [now, other] = first === "Ana" ? [ana, ben] : [ben, ana];

  // Join after start.
  const late = await phone(browser, joinLink);
  await expect(late.getByText("This game has already started.")).toBeVisible();

  // Out-of-turn roll.
  await expect(other.getByRole("button", { name: "Roll dice" })).toHaveAttribute("aria-disabled", "true");
  await expect(other.getByText(`${first}'s turn`)).toBeVisible();

  // Double-tap buy: one purchase only.
  await setDice(now, roomId, 3, 4);
  await now.getByRole("button", { name: "Roll dice" }).click();
  await now.getByRole("button", { name: "Buy Sampaloc" }).click();
  await now.getByRole("dialog").getByRole("button", { name: "Buy" }).dblclick();
  await expect(now.getByLabel("Your cash")).toHaveText("₱14,000");
  await now.waitForTimeout(500);
  await expect(now.getByLabel("Your cash")).toHaveText("₱14,000");
  await expect(board.getByLabel("Game history").getByText(/bought Sampaloc/)).toHaveCount(1);

  // Non-host has no pause control; the host does.
  await tab(ben, /Options/).click();
  await expect(ben.getByRole("button", { name: "Pause game" })).toHaveCount(0);
  await tab(ana, /Options/).click();
  await ana.getByRole("button", { name: "Pause game" }).click();
  await expect(board.getByText("Paused by the host")).toBeVisible();
  await expect(ben.getByText("The host paused the game.")).toBeVisible();
});
