import { expect, test } from "@playwright/test";
import { join, openBoard, playOrder, setDice, startGame, tab } from "./helpers";

test("a player reads every help topic on a 320 pixel phone during another player's turn; the board does not change; they hear when their turn starts", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const names = ["Ana", "Ben"];
  const phones = [await join(browser, joinLink, "Ana", /Jeepney/), await join(browser, joinLink, "Ben", /Tricycle/)];
  await startGame(phones[0]!, phones[1]!);
  const [current, waiting] = (await playOrder(board)) as [string, string];
  const now = phones[names.indexOf(current)]!;
  const reader = phones[names.indexOf(waiting)]!;
  await reader.setViewportSize({ width: 320, height: 640 });
  const before = await board.getByLabel("Players").innerText();
  await tab(reader, /Options/).click();
  await reader.getByRole("button", { name: /How does this work/ }).click();
  for (const lang of ["English", "Taglish"]) {
    await reader.getByRole("radio", { name: lang }).click();
    const topics = reader.getByRole("listitem").getByRole("button");
    await expect(topics).toHaveCount(10);
    for (let i = 0; i < 10; i++) {
      const name = (await topics.nth(i).locator("b").innerText()).trim();
      await topics.nth(i).click();
      await expect(reader.getByRole("heading", { level: 2, name })).toBeVisible();
      expect(await reader.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), name).toBeLessThanOrEqual(0);
      const cut = await reader.evaluate(() => [...document.querySelectorAll(".help .settings-card, .help-note, .help-table")].filter((e) => e.scrollWidth > e.clientWidth + 1).length);
      expect(cut, name).toBe(0);
      await reader.getByRole("button", { name: "Back" }).click();
    }
  }
  expect(await board.getByLabel("Players").innerText()).toBe(before);

  // Help stays open while the turn passes to the reader, who is told and taken to Hand.
  await reader.getByRole("listitem").getByRole("button", { name: /^Doubles/ }).click();
  await expect(reader.getByText("Turn mo na!")).toHaveCount(0);
  // Ten squares: just visiting Presinto, so there is nothing to buy or pay.
  await setDice(now, roomId, 4, 6);
  await now.getByRole("button", { name: "Roll dice" }).click();
  await now.getByRole("button", { name: "End turn" }).and(now.locator(":enabled")).click();
  await expect(reader.getByText("Turn mo na!")).toBeVisible();
  await reader.getByRole("button", { name: "Go to Hand" }).click();
  await expect(reader.getByRole("button", { name: "Roll dice" })).toBeVisible();
});
