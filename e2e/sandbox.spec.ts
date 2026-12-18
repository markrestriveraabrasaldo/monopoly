import { expect, test } from "@playwright/test";

const SANDBOX = "http://localhost:8789";

test("the sandbox plays a moment on a board and phones, its tools change the game, and a real phone can join", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SANDBOX);
  const status = page.locator(".sb-now [role=status]");
  const board = page.frameLocator("iframe[title=TV]");
  const ana = page.frameLocator(`iframe[title="Ana's phone"]`);

  // Another moment while the first one plays: only the new one goes on.
  await page.getByRole("button", { name: "Roll and buy a place", exact: true }).click();
  await expect(status).toContainText("Step 1 of 3", { timeout: 15_000 });
  await page.getByRole("button", { name: "Pay rent", exact: true }).click();
  await expect(status).toContainText("Done.", { timeout: 60_000 });
  await expect(board.locator(".history")).toContainText("paid ₱80 rent");
  await expect(board.locator(".history")).not.toContainText("Intramuros");
  await expect(page.getByRole("button", { name: "Problems 0" })).toBeVisible();
  expect(await page.locator("iframe[title=TV]").evaluate((f: HTMLIFrameElement) => [f.contentWindow!.innerWidth, f.contentWindow!.innerHeight])).toEqual([1280, 720]);

  // The tools: a wrong amount is refused, a right one shows, and the chosen dice survive the other changes.
  await page.getByRole("button", { name: "Tools" }).click();
  const tool = (name: string) => page.getByRole("button", { name, exact: true });
  await page.getByRole("textbox", { name: "Cash" }).fill("-5");
  await tool("Set cash").click();
  await expect(page.getByRole("alert")).toContainText("whole number");
  await tool("Set the dice").click();
  await expect(status).toContainText("The next roll is 3 and 4");
  await page.getByRole("textbox", { name: "Cash" }).fill("12345");
  await tool("Set cash").click();
  await expect(ana.locator(".phone")).toContainText("₱12,345");
  await tool("Give them the turn").click();
  await ana.getByRole("button", { name: "Roll dice" }).click();
  await expect(ana.locator(".phone")).toContainText("3 + 4 = 7", { timeout: 15_000 });

  // A real phone opens its code, and keeps its seat when the page is loaded again.
  await page.getByRole("button", { name: "Use a real TV or phone" }).click();
  const link = (await page.getByRole("img", { name: "Phone code" }).getAttribute("data-qr-text"))!;
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await phone.goto(link);
  await expect(phone.locator(".phone")).toContainText("Ana");
  await phone.reload();
  await expect(phone.locator(".phone")).toContainText("₱12,345");
  expect(errors).toEqual([]);
});

test("the normal game has no sandbox: its address shows the start page", async ({ page }) => {
  await page.goto("/#/sandbox");
  await expect(page.getByRole("heading", { name: "Manila Tycoon Exposed" })).toBeVisible();
  await expect(page.locator(".sb")).toHaveCount(0);
});

test("on a small TV the Presinto card shows all of its words, even with a very long name", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SANDBOX);
  const pick = (option: string) => page.locator(".sb-bar select", { has: page.locator("option", { hasText: option }) });
  await pick("Small TV").selectOption({ index: 0 });
  await pick("Very long").selectOption("Very long");
  await page.getByLabel("Step by step").check();
  await page.getByRole("button", { name: "Third try: must pay", exact: true }).click();
  await expect(page.locator(".sb-now [role=status]")).toContainText("Step 1 of", { timeout: 30_000 });
  await page.getByRole("button", { name: "Do this step" }).click();
  const card = page.frameLocator("iframe[title=TV]").locator(".cell-sign");
  await expect(card).toContainText("and moves", { timeout: 15_000 });
  const room = await card.evaluate((el: HTMLElement) => {
    const why = el.querySelector<HTMLElement>(".cell-why")!;
    return { width: window.innerWidth, cut: el.scrollHeight - el.clientHeight, end: why.offsetTop + why.offsetHeight, inside: el.clientHeight };
  });
  expect(room.width).toBe(960);
  expect(room.cut).toBe(0);
  expect(room.end).toBeLessThanOrEqual(room.inside);
});
