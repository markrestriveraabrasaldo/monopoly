import { expect, test, type Browser, type Page } from "@playwright/test";
import { join, openBoard, place, playOrder, setDice, setupRoom, startGame, tab } from "./helpers";

const TOKENS = [/Jeepney/, /Tricycle/, /Bangka/, /Kalesa/, /Pedicab/, /Bus/, /Taxi/, /Habal/];

async function game(browser: Browser, names: string[]) {
  const { board, joinLink, roomId } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });
  const phones: Page[] = [];
  for (const [i, n] of names.entries()) phones.push(await join(browser, joinLink, n, TOKENS[i]!));
  await phones[0]!.getByLabel("Turn timer").selectOption("0");
  await startGame(phones[0]!, ...phones.slice(1));
  const order = await playOrder(board);
  return { board, roomId, order, inOrder: order.map((n) => phones[names.indexOf(n)]!) };
}

test("a drawn release card pops up, stays on Hand, shows on the TV, and another player can ask for it", async ({ browser }) => {
  const g = await game(browser, ["Ana", "Ben", "Carla"]);
  const [a, b] = g.inOrder as [Page, Page];
  const [A, B] = g.order as [string, string];
  const badge = (n: string) => g.board.locator(".placard", { hasText: n }).locator(".release-badge");
  await setupRoom(a, g.roomId, { nextCard: "t6" });
  await expect(g.board.locator(".release-badge")).toHaveCount(0);

  await setDice(a, g.roomId, 1, 2);
  await a.getByRole("button", { name: "Roll dice" }).click();
  const pop = a.getByRole("dialog", { name: "You got a release card" });
  await expect(pop).toContainText("get out free instead of paying ₱500");
  await expect(b.getByRole("dialog", { name: "You got a release card" })).toHaveCount(0);
  await pop.getByRole("button", { name: "Got it" }).click();
  const held = (p: Page) => p.getByRole("group", { name: "Release card you hold" });
  await expect(held(a)).toBeVisible();
  await expect(badge(A)).toBeVisible({ timeout: 15_000 });

  // After a reload the card is still there and the pop-up does not come back.
  await a.reload();
  await expect(held(a)).toBeVisible();
  await expect(pop).toHaveCount(0);

  await tab(b, /Trade/).click();
  await b.getByRole("button", { name: `Trade with ${A}` }).click();
  await b.getByLabel("Cash you give").fill("300");
  await b.getByRole("group", { name: "You get" }).getByRole("checkbox", { name: /Release card/ }).check();
  await b.getByRole("button", { name: "Send offer" }).click();
  await tab(a, /Trade/).click();
  await a.getByRole("button", { name: "Accept" }).click();
  await a.getByRole("alertdialog").or(a.getByRole("dialog")).getByRole("button", { name: "Accept" }).click();
  const done = b.getByRole("dialog", { name: "Trade done" });
  await expect(done).toContainText("You got a release card!");
  await done.getByRole("button", { name: "Got it" }).click();
  await tab(b, /Hand/).click();
  await expect(held(b)).toBeVisible();
  await a.getByRole("dialog", { name: "Trade done" }).getByRole("button", { name: "Got it" }).click();
  await tab(a, /Hand/).click();
  await expect(held(a)).toHaveCount(0);
  await expect(badge(B)).toBeVisible({ timeout: 15_000 });
  await expect(badge(A)).toHaveCount(0);
});

test("the roll button stays in view on a small phone while a release card is held", async ({ browser }) => {
  const g = await game(browser, ["Ana", "Ben"]);
  const [a] = g.inOrder as [Page];
  await setupRoom(a, g.roomId, { releaseCards: { [g.order[0]!]: ["t6", "s8"] } });
  await a.setViewportSize({ width: 375, height: 667 });
  await expect(a.getByRole("group", { name: "Release card you hold" })).toContainText("2 release cards");
  const [roll, nav] = [await a.getByRole("button", { name: "Roll dice" }).boundingBox(), await a.getByRole("navigation", { name: "Phone sections" }).boundingBox()];
  expect(roll!.y + roll!.height).toBeLessThanOrEqual(nav!.y);
});

for (const n of [3, 4, 8])
  test(`the badge fits on the TV with ${n} players`, async ({ browser }) => {
    test.setTimeout(150_000);
    const names = ["Ana", "Ben", "Carla", "Dodong", "Ella", "Fe", "Gabo", "Hana"].slice(0, n);
    const g = await game(browser, names);
    const many = ["Sampaloc", "Santa Mesa", "Quiapo", "Malate", "Pasay", "Cubao", "Tondo", "Paco", "Rockwell", "Greenhills"].map(place);
    await setupRoom(g.board, g.roomId, { owners: Object.fromEntries(many.map((i) => [i, g.order[0]!])), releaseCards: { [g.order[0]!]: ["t6", "s8"] } });
    await expect(g.board.locator(".release-badge")).toHaveCount(1);
    for (const [width, height] of [[1920, 1080], [1280, 720]] as const) {
      await g.board.setViewportSize({ width, height });
      await g.board.waitForTimeout(300);
      const problems = await g.board.evaluate(() => {
        const card = document.querySelector(".release-badge")!.closest(".placard")!;
        const box = (e: Element) => e.getBoundingClientRect();
        const outer = box(card);
        const parts = [".pname", ".set-dot", ".release-badge", ".owns", ".deciding"].flatMap((q) => [...card.querySelectorAll(q)]);
        const out = parts.filter((e) => box(e).top < outer.top || box(e).bottom > outer.bottom || box(e).left < outer.left || box(e).right > outer.right).map((e) => `${e.className} leaves the card`);
        const b = box(card.querySelector(".release-badge")!);
        for (const q of [".pname", ".owns", ".deciding", ".set-dot"])
          for (const e of card.querySelectorAll(q)) {
            const r = box(e);
            if (r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1) out.push(`${q} under the badge`);
          }
        return out;
      });
      expect(problems, `${width}x${height}`).toEqual([]);
    }
  });
