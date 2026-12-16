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
  await expect(ben.getByRole("status")).toHaveText("You rolled 7, the same as Ana. It's a tie! Roll again to settle who goes first.");
  await expect(ben.getByLabel("You rolled 5 and 2. Roll again")).toBeVisible();
  await expect(who).toContainText("A tie!");

  // Ben wins the re-roll and goes first.
  await setDice(ben, roomId, 6, 6, 1, 1);
  await ben.getByRole("button", { name: "Roll again", exact: true }).click();
  await ana.getByRole("button", { name: "Roll again", exact: true }).click();
  // The dice land, then each phone shows the turn order before the game screen.
  await expect(ben.getByRole("heading", { name: "You go first!" })).toBeVisible({ timeout: 8_000 });
  await expect(ana.getByRole("heading", { name: "You go 2nd" })).toBeVisible({ timeout: 8_000 });
  await ben.getByRole("button", { name: "Let's play" }).click();
  await expect(ben.getByText("It's your turn.")).toBeVisible();
  await expect(ben.getByText("You rolled 7, tied and re-rolled 12, the highest, so you go first.")).toBeVisible();
  await expect(who).toContainText("Everyone rolled. Highest goes first.");
  await expect(board.getByLabel("Game history")).toContainText("Ana tied and rolls againBen tied and rolls again");
});

test("nothing rolls on its own: after a wait the host chooses to roll for a player, and can start a new game from the phone", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await ana.getByLabel("Turn timer").selectOption("0");
  await ana.getByRole("button", { name: /Start game/ }).click();
  await ana.getByRole("button", { name: "Roll", exact: true }).click();
  await expect(board.getByLabel("Who goes first")).toContainText("Waiting for Ben to roll");

  // After 15 seconds the host is offered a choice; Ben is still waiting to roll.
  const choice = ana.getByRole("group", { name: "Host choice" });
  await expect(choice).toContainText("Ben hasn't rolled yet", { timeout: 20_000 });
  await expect(ben.getByRole("button", { name: "Roll", exact: true })).toBeVisible();
  await choice.getByRole("button", { name: "Roll for them and continue" }).click();
  await ana.getByRole("dialog").getByRole("button", { name: "Roll for them" }).click();
  await expect(board.getByLabel("Game history")).toContainText("so the host rolled");

  // A tie would need another round; settle it by rolling until play starts.
  for (let i = 0; i < 5 && (await ana.getByLabel("Roll for the first turn").isVisible()); i++) {
    for (const p of [ana, ben]) {
      const again = p.getByRole("button", { name: "Roll again", exact: true });
      if (await again.isVisible()) await again.click();
    }
    await ana.waitForTimeout(1500);
  }
  await ana.getByRole("button", { name: "Let's play" }).click();
  await expect(ana.getByLabel("Your cash")).toBeVisible();

  // The host starts a new game from the phone: everyone is told and the board shows a fresh QR code.
  await ana.getByRole("navigation", { name: "Phone sections" }).getByRole("button", { name: "Options" }).click();
  await ana.getByRole("button", { name: /Start over/ }).click();
  await ana.getByRole("button", { name: "New game with a new QR code" }).click();
  await expect(ana.getByRole("dialog")).toContainText("Everyone's phone will say the host started a new game");
  await ana.getByRole("dialog").getByRole("button", { name: "Start a new game" }).click();
  await expect(ben.getByRole("alert")).toContainText("Ana (host) started a new game");
  await expect(board.getByLabel("Join QR code")).toBeVisible({ timeout: 10_000 });
  await expect(board.getByRole("heading", { name: "Scan to join" })).toBeVisible();
});
