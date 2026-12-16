import { expect, test } from "@playwright/test";
import { join, openBoard, playOrder, setDice, startGame } from "./helpers";

test("a phone says where the token lands only when the board shows it", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await startGame(ana, ben);
  const order = await playOrder(board);
  const [now, other] = order[0] === "Ana" ? [ana, ben] : [ben, ana];
  const step = (p: typeof now) => p.getByRole("status", { name: "What you can do now" });
  await setDice(now, roomId, 5, 6);
  await now.getByRole("button", { name: "Roll dice" }).click();
  await expect(step(now)).toContainText("Watch your token on the board!");
  await expect(step(other)).toContainText(`${order[0]} rolled 11. Watch the board!`);
  await expect(now.getByRole("button", { name: "Buy Sampaloc" })).toHaveCount(0);
  // The newest line only: someone may have rolled the same for the first turn.
  const newest = board.getByLabel("Game history").getByRole("listitem").first();
  expect(await newest.textContent()).not.toContain("rolled 5 and 6");
  await now.getByRole("button", { name: "Buy Sampaloc" }).waitFor();
  expect(await board.getByLabel("Landed on Sampaloc").count()).toBe(1);
  await expect(newest).toContainText("rolled 5 and 6");
});

test("the turn sign leaves the turn buttons free on a tablet", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  for (const p of [ana, ben]) await p.setViewportSize({ width: 820, height: 1180 });
  await startGame(ana, ben);
  const first = (await playOrder(board))[0] === "Ana" ? ana : ben;
  const sign = first.locator(".turn-sign");
  await sign.waitFor();
  const top = await sign.evaluate((el) => (el as HTMLElement).offsetTop);
  const end = await first.getByRole("button", { name: "Roll dice" }).boundingBox();
  expect(top).toBeGreaterThan(end!.y + end!.height + 20);
});
