import { expect, test } from "@playwright/test";
import { join, openBoard, setDice } from "./helpers";

test("players roll for the first turn on their phones; a tie rolls again; highest goes first", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await ana.getByLabel("Turn timer").selectOption("0");
  await ana.getByRole("button", { name: /Start game/ }).click();

  const who = board.getByLabel("Who goes first");
  await expect(who).toContainText("Everyone rolls on their phone");
  await expect(ben.getByRole("status")).toHaveText("Roll to see who goes first. Highest roll starts.");
  await expect(ben.getByRole("navigation", { name: "Phone sections" })).toHaveCount(0);

  // Both roll 7: a tie.
  await setDice(ana, roomId, 3, 4);
  await ana.getByRole("button", { name: "Roll", exact: true }).click();
  await expect(ana.getByRole("status")).toHaveText("You rolled 7. Waiting for Ben…");
  await setDice(ben, roomId, 5, 2);
  await ben.getByRole("button", { name: "Roll", exact: true }).click();
  await expect(ben.getByRole("status")).toHaveText("You tied! Roll again to settle who goes first.");
  await expect(who).toContainText("A tie!");

  // Ben wins the re-roll and goes first.
  await setDice(ben, roomId, 6, 6, 1, 1);
  await ben.getByRole("button", { name: "Roll again" }).click();
  await ana.getByRole("button", { name: "Roll again" }).click();
  await expect(ben.getByText("It's your turn.")).toBeVisible({ timeout: 8_000 });
  await expect(ben.getByText("You rolled 7, tied and re-rolled 12, the highest, so you go first.")).toBeVisible();
  await expect(who).toContainText("Everyone rolled. Highest goes first.");
  await expect(board.getByLabel("Game history")).toContainText("Ana and Ben tied and roll again");
});
