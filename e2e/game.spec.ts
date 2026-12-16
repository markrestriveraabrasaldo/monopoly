import { expect, test } from "@playwright/test";
import { advance, join, openBoard, place, playOrder, setDice, startGame, tab } from "./helpers";

test("one board and three phones play a game to a time-limit result", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  const carla = await join(browser, joinLink, "Carla", /Bangka/);
  await expect(board.getByLabel("Players")).toContainText("Ana");
  await expect(board.getByLabel("Players")).toContainText("Carla");

  // Host settings, then start.
  await ana.getByLabel("Turn timer").selectOption("0");
  await ana.getByLabel("Game time limit").selectOption("30");
  await expect(ben.getByText("The richest player wins when 30 minutes are over.")).toBeVisible();
  await startGame(ana, ben, carla);
  const order = await playOrder(board);
  const pages = { Ana: ana, Ben: ben, Carla: carla } as Record<string, typeof ana>;
  const [A, B] = order as [string, string, string];
  const a = pages[order[0]!]!;
  const b = pages[order[1]!]!;
  const c = pages[order[2]!]!;
  await expect(a.getByText("It's your turn.")).toBeVisible();
  await expect(b.getByRole("button", { name: "Roll dice" })).toHaveCount(0);

  // The first player buys Sampaloc.
  await setDice(a, roomId, 5, 6);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await a.getByRole("button", { name: "Buy Sampaloc" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Buy" }).click();
  await expect(a.getByLabel("Your cash")).toHaveText("₱14,000");
  await expect(board.locator(`[data-square="${place("Sampaloc")}"]`)).toHaveAttribute("aria-label", `Sampaloc, owned by ${A}, rent ₱70`);
  await a.getByRole("button", { name: "End turn" }).click();

  // The second player lands on it and pays rent.
  await setDice(b, roomId, 5, 6);
  await b.getByRole("button", { name: "Roll dice" }).click();
  await expect(board.getByLabel("Game history")).toContainText(`${B} paid ₱70 rent${A} got it for Sampaloc`);
  await expect(b.getByLabel("Your cash")).toHaveText("₱14,930");
  await expect(a.getByLabel("Your cash")).toHaveText("₱14,070");
  await b.getByRole("button", { name: "End turn" }).click();

  // The third player buys Pandacan.
  await setDice(c, roomId, 1, 3);
  await c.getByRole("button", { name: "Roll dice" }).click();
  await c.getByRole("button", { name: "Buy Pandacan" }).click();
  await c.getByRole("dialog").getByRole("button", { name: "Buy" }).click();
  await expect(c.getByLabel("Your cash")).toHaveText("₱14,200");
  await c.getByRole("button", { name: "End turn" }).click();

  // The first player sells Sampaloc to the second for ₱1,500.
  await tab(a, /Trade/).click();
  await a.getByRole("button", { name: `Trade with ${B}` }).click();
  await a.getByRole("button", { name: "Sampaloc", exact: true }).click();
  await a.getByLabel("Cash you get").fill("1500");
  await a.getByRole("button", { name: "Send offer" }).click();
  await expect(c.getByText(/wants to trade|1,500/)).toHaveCount(0);
  await tab(b, /Trade/).click();
  await expect(b.getByRole("group", { name: `Offer from ${A}` })).toContainText(/You get\s*Sampaloc\s*You give\s*₱1,500/);
  await b.getByRole("button", { name: "Accept" }).click();
  await b.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  await expect(board.getByLabel("Game history")).toContainText(`A trade is done${A} gave Sampaloc${B} gave cash`);
  await expect(board.getByLabel("Game history")).not.toContainText("1,500");
  await expect(board.locator(`[data-square="${place("Sampaloc")}"]`)).toHaveAttribute("aria-label", `Sampaloc, owned by ${B}, rent ₱70`);
  // The card about the finished trade stays until each trader taps it away.
  await a.getByRole("dialog", { name: "Trade done" }).getByRole("button", { name: "Got it" }).click();
  await tab(a, /Hand/).click();
  await expect(a.getByLabel("Your cash")).toHaveText("₱15,570");

  // The board refreshes and comes back to the same game.
  await board.reload();
  await expect(board.locator(`[data-square="${place("Sampaloc")}"]`)).toHaveAttribute("aria-label", `Sampaloc, owned by ${B}, rent ₱70`);
  await expect(board.locator("[data-turn-banner]")).toContainText(`${A}'s turn`);
  await expect(board.locator("body")).not.toContainText("15,570");

  // A phone reloads and reconnects to its seat.
  await c.reload();
  await expect(c.getByLabel("Your cash")).toHaveText("₱14,200");
  await expect(c.getByText(`${A}'s turn`)).toBeVisible();

  // Time runs out: the current turn becomes the final turn, then the game ends.
  await advance(board, roomId, 30 * 60_000);
  await expect(board.getByText("Final turn", { exact: true })).toBeVisible();
  await setDice(a, roomId, 2, 4);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await a.getByRole("button", { name: "Don't buy" }).click();
  await a.getByRole("button", { name: "End turn" }).click();
  // The winner's celebration plays first (about 14 seconds), then the results stay up.
  await expect(board.getByLabel("Results")).toContainText("when time ran out", { timeout: 15_000 });
  await expect(board.getByLabel("Results")).toContainText(A);
  await expect(b.getByLabel("Results")).toBeVisible();
  // Totals are revealed to everyone only now.
  await expect(board.getByLabel("Results")).toContainText("₱15,570");
});
