import { expect, test, type Page } from "@playwright/test";
import { join, openBoard, playOrder, setDice } from "./helpers";

const hint = (p: Page) => p.getByLabel("What you can do now");

async function decline(p: Page) {
  await p.getByRole("button", { name: "Don't buy" }).click();
  await expect(p.getByRole("button", { name: "Don't buy" })).toHaveCount(0);
}

test("phones and the board explain doubles and the ways out of Presinto", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const phones: Record<string, Page> = {
    Ana: await join(browser, joinLink, "Ana", /Jeepney/),
    Ben: await join(browser, joinLink, "Ben", /Tricycle/),
  };
  await phones.Ana!.getByLabel("Turn timer").selectOption("0");
  await phones.Ana!.getByRole("button", { name: /Start game/ }).click();
  const order = await playOrder(board);
  const [first, second] = order.map((n) => phones[n]!);
  const firstName = order[0]!;
  const turnHint = board.getByLabel("What is happening");

  await expect(hint(first!)).toHaveText("Roll the dice to move.");
  await expect(hint(second!)).toHaveText(`While you wait, you can manage your properties or offer ${firstName} a trade.`);

  // Doubles: buy or skip first, then roll again.
  await setDice(first!, roomId, 2, 2);
  await first!.getByRole("button", { name: "Roll dice" }).click();
  await expect(hint(first!)).toContainText("Buy Pandacan");
  await decline(first!);
  await expect(hint(first!)).toHaveText("Doubles! Roll again.");
  await expect(turnHint).toHaveText(`Doubles! ${firstName} rolls again`, { timeout: 8_000 });

  await setDice(first!, roomId, 3, 3);
  await first!.getByRole("button", { name: "Roll dice" }).click();
  await decline(first!);
  await expect(hint(first!)).toHaveText("Doubles! Roll again. One more double sends you to Presinto.");

  // A third doubles goes to Presinto, and the history says why.
  await setDice(first!, roomId, 1, 1);
  await first!.getByRole("button", { name: "Roll dice" }).click();
  await expect(board.getByLabel("Game history")).toContainText(`${firstName} rolled doubles three times in a row and went to Presinto`, { timeout: 8_000 });

  // The other player takes a plain turn.
  await setDice(second!, roomId, 1, 2);
  await second!.getByRole("button", { name: "Roll dice" }).click();
  await decline(second!);
  await second!.getByRole("button", { name: "End turn" }).click();

  // Back in Presinto: the choices are listed and the roll is a numbered try.
  await expect(hint(first!)).toContainText("You're in Presinto. To leave now, pay ₱500, then roll. Or roll for doubles (try 1 of 3)");
  await expect(first!.getByRole("button", { name: /Roll dice/ })).toContainText("for doubles, try 1 of 3");
  await expect(turnHint).toHaveText("In Presinto: pays ₱500 or rolls for doubles (try 1 of 3)", { timeout: 8_000 });
  await setDice(first!, roomId, 1, 2);
  await first!.getByRole("button", { name: /Roll dice/ }).click();
  await expect(board.getByLabel("Game history")).toContainText(`${firstName} missed doubles (try 1 of 3) and stays in Presinto`, { timeout: 8_000 });
});
