import { squareIndex } from "../packages/engine/src";
import { expect, type Browser, type Page } from "@playwright/test";

/** The square number of a named place. From Kilometer Zero, 5 and 6 reach Sampaloc. */
export const place = squareIndex;

export async function openBoard(browser: Browser): Promise<{ board: Page; joinLink: string; roomId: string }> {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const board = await ctx.newPage();
  await board.goto("/");
  await board.getByRole("button", { name: /Start a new game/ }).click();
  const qr = board.getByLabel("Join QR code");
  await expect(qr).toBeVisible();
  const joinLink = (await qr.getAttribute("data-qr-text"))!;
  const roomId = joinLink.split("/#/join/")[1]!.split("/")[0]!;
  return { board, joinLink, roomId };
}

export async function phone(browser: Browser, joinLink: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(joinLink);
  return page;
}

export async function join(browser: Browser, joinLink: string, nickname: string, token: RegExp): Promise<Page> {
  const page = await phone(browser, joinLink);
  await page.getByLabel("Your name").fill(nickname);
  await page.getByRole("button", { name: token }).click();
  await page.getByRole("button", { name: "Join game" }).click();
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  return page;
}

export async function setDice(page: Page, roomId: string, ...faces: number[]): Promise<void> {
  const res = await page.request.post(`/api/test/rooms/${roomId}/dice`, { data: { faces } });
  expect(res.ok()).toBe(true);
}

export async function advance(page: Page, roomId: string, ms: number): Promise<void> {
  const res = await page.request.post(`/api/test/rooms/${roomId}/advance`, { data: { ms }, timeout: 120_000 });
  expect(res.ok()).toBe(true);
}

export const tab = (page: Page, name: RegExp) => page.getByRole("navigation", { name: "Phone sections" }).getByRole("button", { name });

/** Play order as the board lists it (the server shuffles it at start). */
export async function playOrder(board: Page): Promise<string[]> {
  await expect(board.getByRole("grid", { name: "Game board" })).toBeVisible();
  return board.getByLabel("Players").locator(".pname").allTextContents();
}

/** Starts a game where a place nobody buys stays unowned, so declining goes straight on. auctions.spec.ts tests the rest. */
export async function startGame(host: Page, ...others: Page[]): Promise<void> {
  await host.getByLabel("Auctions", { exact: true }).selectOption("off");
  await startGameAsSet(host, ...others);
}

/** The host starts the game, then every phone rolls for the first turn until who goes first is settled (ties roll again). */
export async function startGameAsSet(host: Page, ...others: Page[]): Promise<void> {
  await host.getByRole("button", { name: /Start game/ }).click();
  const all = [host, ...others];
  for (const p of all) await expect(p.getByLabel("Roll for the first turn")).toBeVisible();
  for (let round = 0; round < 6; round++) {
    let rolled = false;
    for (const p of all) {
      const btn = p.getByLabel("Roll for the first turn").getByRole("button", { name: /^Roll( again)?$/ });
      if (await btn.isVisible()) {
        await btn.click();
        rolled = true;
      }
    }
    if (!rolled && !(await host.getByLabel("Roll for the first turn").isVisible())) break;
    await host.waitForTimeout(1500);
  }
  for (const p of all) await expect(p.getByLabel("Roll for the first turn")).toHaveCount(0);
  // Each phone then shows the turn order until the player taps Let's play, or for a few seconds. With many phones the last
  // ones may have gone on to the game by themselves before their turn here comes.
  for (const p of all) {
    const order = p.getByRole("region", { name: "Turn order" });
    if (p === host) await expect(order).toBeVisible();
    await order.getByRole("button", { name: "Let's play" }).click({ timeout: 1_000 }).catch(() => {});
    await expect(order).toHaveCount(0);
    await expect(p.getByRole("region", { name: "Your hand" })).toBeVisible();
  }
}

/** Local test hook: sets cash, owners, building levels and mortgages by nickname, then shows the state. */
export async function setupRoom(page: Page, roomId: string, body: { cash?: Record<string, number>; owners?: Record<number, string>; levels?: Record<number, number>; mortgaged?: number[]; releaseCards?: Record<string, string[]>; nextCard?: string }): Promise<void> {
  const res = await page.request.post(`/api/test/rooms/${roomId}/setup`, { data: body });
  expect(res.ok()).toBe(true);
}
