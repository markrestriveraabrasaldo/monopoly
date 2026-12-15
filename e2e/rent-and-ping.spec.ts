import { expect, test } from "@playwright/test";
import { join, openBoard, playOrder, setDice, setupRoom, startGame, tab } from "./helpers";

const TOKENS = [/Jeepney/, /Tricycle/, /Bangka/];

test("a player short on rent raises it, sees the gap shrink, pays when ready and plays on; the next player pings", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });
  const names = ["Ana", "Ben", "Carla"];
  const phones = [];
  for (const [i, n] of names.entries()) phones.push(await join(browser, joinLink, n, TOKENS[i]!));
  await startGame(phones[0]!, phones[1]!, phones[2]!);
  const order = await playOrder(board);
  const [payer, owner] = order as [string, string];
  const p = phones[names.indexOf(payer)]!;
  const o = phones[names.indexOf(owner)]!;
  // The longest name with the highest rent on the board, and one of each other kind.
  await setupRoom(p, roomId, {
    cash: { [payer]: 500 },
    owners: { 7: owner, 8: owner, 10: owner, 34: owner, 31: owner, 35: owner, 6: owner, 11: owner, 24: owner, 1: payer, 3: payer, 4: payer },
    levels: { 7: 2, 34: 5, 1: 1 },
    mortgaged: [24],
  });
  await expect(board.locator('[data-square="34"] [data-rent]')).toHaveText(/Rent\s+₱13,640/);
  for (const [w, h, min] of [[1920, 1080, 16], [1280, 720, 10]] as const) {
    await board.setViewportSize({ width: w, height: h });
    const tags = await board.evaluate(() =>
      [...document.querySelectorAll("[data-rent]")].map((t) => {
        const a = t.getBoundingClientRect();
        const sq = t.closest("[data-square]")!;
        const b = sq.getBoundingClientRect();
        const body = sq.querySelector(".sq-body")!;
        const inside = a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom && body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1;
        return { square: sq.getAttribute("aria-label"), inside, px: parseFloat(getComputedStyle(t).fontSize) };
      }),
    );
    expect(tags.length).toBeGreaterThan(10);
    expect(tags.filter((t) => !t.inside)).toEqual([]);
    expect(Math.min(...tags.map((t) => t.px))).toBeGreaterThanOrEqual(min);
  }

  await setDice(p, roomId, 3, 4);
  await p.getByRole("button", { name: "Roll dice" }).click();
  const due = p.getByRole("region", { name: "Rent to pay" });
  await expect(due).toContainText("You still need ₱480");
  await due.getByRole("button", { name: "Sell or mortgage" }).click();
  await p.getByRole("button", { name: "Sell building (+₱250)" }).and(p.locator(":enabled")).click();
  await expect(due).toContainText("You still need ₱230");
  // The panel and its amounts come back after the phone reloads.
  await p.reload();
  await expect(due).toContainText("You still need ₱230");
  await tab(p, /Properties/).click();
  await p.getByRole("listitem").filter({ hasText: "Paco" }).getByRole("button", { name: "Mortgage (+₱300)" }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Mortgage" }).click();
  await expect(due).toContainText("You have enough. After paying you keep ₱70");
  await expect(board.getByText(`${payer} must raise ₱980 for ${owner}`)).toBeVisible();
  await expect(board.locator("body")).not.toContainText("enough");
  await due.getByRole("button", { name: "Pay rent ₱980" }).click();
  await expect(due).toHaveCount(0);
  await tab(p, /Hand/).click();
  await p.getByRole("button", { name: "End turn" }).click();

  // The next player looks at a property on a very small phone, then shows it on the board.
  await expect(o.getByText("It's your turn.")).toBeVisible();
  await o.setViewportSize({ width: 320, height: 568 });
  await tab(o, /Properties/).click();
  await o.getByRole("button", { name: "Bonifacio Global City details" }).click();
  const card = o.getByRole("dialog", { name: "Bonifacio Global City" });
  await expect(card.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  expect(await card.evaluate((d) => [...d.querySelectorAll("*")].every((e) => e.getBoundingClientRect().right <= innerWidth))).toBe(true);
  await card.getByText("You need all Navy properties").scrollIntoViewIfNeeded();
  await expect(card.getByText("You need all Navy properties")).toBeInViewport();
  await expect(card.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  await expect(board.locator("[data-ping]")).toHaveCount(0);
  await card.getByRole("button", { name: "Show on board" }).click();
  await expect(board.locator('[data-ping="34"]')).toContainText(`${owner}: Bonifacio Global City`);
  await expect(board.locator("[data-ping]")).toHaveCount(0, { timeout: 5000 });

  // With animations off the place is still marked, without moving.
  await o.waitForTimeout(500);
  await board.getByRole("button", { name: /Settings/ }).click();
  await board.getByLabel("Motion").selectOption("off");
  await card.getByRole("button", { name: "Show on board" }).click();
  await expect(board.locator('[data-ping="34"] .ping-plate')).toBeVisible();
  expect(await board.evaluate(() => [...document.querySelectorAll(".ping-square, .ping-plate")].map((r) => getComputedStyle(r).animationName))).toEqual(["none", "none"]);
  // The rest of the board is dimmed around the square.
  expect(await board.evaluate(() => getComputedStyle(document.querySelector(".ping-square")!).boxShadow)).toContain("rgba(10, 28, 24, 0.5)");
  await card.getByRole("button", { name: "Close" }).click();
  // Not this player's turn any more: their phone says when they can.
  await tab(p, /Hand/).click();
  await p.getByRole("button", { name: /Find my token/ }).click({ force: true });
  await expect(p.getByText("You can ping the board on your turn.")).toBeVisible();
});
