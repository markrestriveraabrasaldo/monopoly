import { expect, type Browser, type Page } from "@playwright/test";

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

/** The host starts the game and settles who goes first by rolling for everyone (ties roll again). */
export async function startGame(host: Page): Promise<void> {
  await host.getByRole("button", { name: /Start game/ }).click();
  const opening = host.getByLabel("Roll for the first turn");
  await expect(opening).toBeVisible();
  for (let i = 0; i < 12 && (await opening.isVisible()); i++) {
    const rest = host.getByRole("button", { name: "Roll for everyone left" });
    const own = opening.getByRole("button", { name: /^Roll( again)?$/ });
    if (await rest.isVisible()) {
      await rest.click();
      await host.getByRole("button", { name: "Roll for them" }).click();
    } else if (await own.isVisible()) {
      await own.click();
    }
    await host.waitForTimeout(1400);
  }
  await expect(opening).toHaveCount(0);
}
