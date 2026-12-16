import { expect, test, type Browser, type Page } from "@playwright/test";
import { advance, join, openBoard, place, playOrder, setDice, setupRoom, startGame, tab } from "./helpers";

/** A game with the turn timer off, at TV size; players in play order. */
async function game(browser: Browser, n = 3) {
  const { board, joinLink, roomId } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });
  const names: [string, RegExp][] = [["Ana", /Jeepney/], ["Ben", /Tricycle/], ["Carla", /Bangka/]].slice(0, n) as [string, RegExp][];
  const phones: Record<string, Page> = {};
  for (const [name, t] of names) phones[name] = await join(browser, joinLink, name, t);
  const host = phones.Ana!;
  await host.getByLabel("Turn timer").selectOption("0");
  await startGame(host, ...Object.values(phones).filter((p) => p !== host));
  const order = await playOrder(board);
  return { board, roomId, order, inOrder: order.map((x) => phones[x]!) };
}

/** Milliseconds until the check passes, polling every 50 ms. */
async function msUntil(check: () => Promise<boolean>, limit: number): Promise<number> {
  const t0 = Date.now();
  while (Date.now() - t0 < limit + 5_000) {
    if (await check()) return Date.now() - t0;
    await new Promise((r) => setTimeout(r, 50));
  }
  return Infinity;
}

test("an ordinary turn still plays within 4 seconds", async ({ browser }) => {
  const g = await game(browser, 2);
  const [p1] = g.inOrder as [Page];
  await setDice(p1, g.roomId, 2, 4);
  await p1.getByRole("button", { name: "Roll dice" }).click();
  const ms = await msUntil(async () => (await g.board.locator("[data-token][data-at='6']").count()) > 0, 4_000);
  expect(ms).toBeLessThanOrEqual(4_000);
});

test("rent shows coins and the glowing square, and is over within 2.5 seconds", async ({ browser }) => {
  const g = await game(browser, 2);
  const [p1] = g.inOrder as [Page];
  await setupRoom(g.board, g.roomId, { owners: { [place("Sampaloc")]: g.order[1]! }, levels: { [place("Sampaloc")]: 2 } });
  await setDice(p1, g.roomId, 5, 6);
  await p1.getByRole("button", { name: "Roll dice" }).click();
  await expect(g.board.locator(".rent-glow")).toHaveCount(1, { timeout: 6_000 });
  await expect(g.board.getByText(/^RENT ₱/)).toBeVisible();
  const ms = await msUntil(async () => (await g.board.locator(".rent-glow").count()) === 0, 2_500);
  expect(ms).toBeLessThanOrEqual(2_500);
});

test("a trade shows the KASUNDUAN plate without the cash amount and is over within 5 seconds", async ({ browser }) => {
  const g = await game(browser, 3);
  const [a, b] = g.inOrder as [Page, Page];
  const [A, B] = g.order as [string, string];
  await setupRoom(g.board, g.roomId, { owners: { [place("Tondo")]: A, [place("LRT-1 Carriedo")]: B } });
  await tab(a, /Trade/).click();
  await a.getByRole("button", { name: `Trade with ${B}` }).click();
  await a.getByLabel("Make an offer").getByRole("button", { name: "Tondo", exact: true }).click();
  await a.getByLabel("Cash you give").fill("777");
  await a.getByLabel("Make an offer").getByRole("button", { name: "LRT-1 Carriedo", exact: true }).click();
  await a.getByRole("button", { name: "Send offer" }).click();
  await tab(b, /Trade/).click();
  await b.getByRole("group", { name: `Offer from ${A}` }).getByRole("button", { name: "Accept" }).click();
  await b.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  await expect(g.board.locator("[data-moment='trade']")).toBeVisible({ timeout: 3_000 });
  await expect(g.board.locator("[data-moment='trade']")).toContainText(`${A} gave Tondo + cash · ${B} gave LRT-1 Carriedo`);
  expect(await g.board.locator("body").innerText()).not.toContain("777");
  const ms = await msUntil(async () => (await g.board.locator("[data-moment='trade']").count()) === 0, 5_000);
  expect(ms).toBeLessThanOrEqual(5_000);
  await expect(a.getByRole("dialog", { name: "Trade done" })).toContainText("₱777");
  await expect(b.getByRole("dialog", { name: "Trade done" })).toContainText("₱777");
});

test("when time runs out the celebration ends on the results within 15 seconds", async ({ browser }) => {
  const g = await game(browser, 2);
  const [p1] = g.inOrder as [Page];
  await advance(g.board, g.roomId, 90 * 60_000);
  await expect(g.board.getByText("Final turn", { exact: true })).toBeVisible();
  await setDice(p1, g.roomId, 2, 4);
  await p1.getByRole("button", { name: "Roll dice" }).click();
  await p1.getByRole("button", { name: "Don't buy" }).click();
  await p1.getByRole("button", { name: "End turn" }).click();
  const t0 = Date.now();
  await expect(g.board.locator("[data-moment='celebrate']")).toBeVisible({ timeout: 6_000 });
  // The in-game flags and their strip are gone, so the celebration has the full-size board.
  await expect(g.board.locator(".top-flags")).toHaveCount(0);
  expect(await g.board.evaluate(() => getComputedStyle(document.querySelector(".board-page")!).paddingTop)).toBe("16px");
  await expect(g.board.getByLabel("Results")).toBeVisible({ timeout: 15_000 });
  expect(Date.now() - t0).toBeLessThanOrEqual(15_000);
  await expect(g.board.getByLabel("Results")).toContainText("when time ran out");
  await expect(p1.getByLabel("Results")).toBeVisible();
});
