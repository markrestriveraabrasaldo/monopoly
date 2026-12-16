import { expect, test } from "@playwright/test";
import { join, openBoard } from "./helpers";

test("the start page fits a TV, a laptop and a phone, with nothing overlapping", async ({ page }) => {
  for (const [width, height] of [[1920, 1080], [1280, 720], [1024, 768], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Start a new game/ })).toBeVisible();
    await expect(page.locator(".home-board .square").first()).toBeVisible();
    const r = await page.evaluate(() => {
      const parts = [...document.querySelectorAll(".home-music, .home-fullscreen, .home-intro .title-main, .home-intro .title-script, .home-hello, .home-menu button, .home-steps li, .home-board, .home-street")].map((e) => ({ name: e.className || e.textContent, r: e.getBoundingClientRect() }));
      const hits: string[] = [];
      parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
        if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) hits.push(`${a.name} / ${b.name}`);
      }));
      return { hits: hits.filter((h) => h !== "title-main / title-script"), wide: document.documentElement.scrollWidth > innerWidth, tall: innerWidth > 900 && document.documentElement.scrollHeight > innerHeight };
    });
    expect(r, `${width}x${height}`).toEqual({ hits: [], wide: false, tall: false });
  }
});

test("the title, flags and street show before the game's code has run, and only on the start page", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  let letGo = () => {};
  const held = new Promise<void>((r) => (letGo = r));
  await page.route("**/assets/*.js", async (r) => (await held, r.continue()));
  await page.goto("/", { waitUntil: "commit" });
  const title = page.locator(".title-main").first();
  await expect(title).toBeVisible();
  await expect(page.locator(".home-street").first()).toBeVisible();
  await expect(page.locator(".home-menu").first()).toBeHidden();
  const early = await title.boundingBox();
  letGo();
  await expect(page.getByRole("button", { name: /Start a new game/ })).toBeVisible();
  // The real page takes its place without moving it.
  await expect(page.locator(".first-picture")).toHaveCount(0);
  const now = await title.boundingBox();
  expect(Math.abs(early!.y - now!.y) + Math.abs(early!.x - now!.x)).toBeLessThan(2);

  await page.unroute("**/assets/*.js");
  await page.route("**/assets/*.js", () => {});
  await page.goto("about:blank");
  await page.goto("/#/join/abcdefghijklmnopqrstuvwx/SECRET", { waitUntil: "commit" });
  await page.waitForSelector(".first-picture", { state: "attached" });
  await expect(page.locator(".title-main").first()).toBeHidden();
});

test("files that never change are kept by the screen; the page itself is always asked for", async ({ request }) => {
  const page = await request.get("/");
  expect(page.headers()["cache-control"]).toContain("must-revalidate");
  const part = /\/assets\/index-[^"]+\.js/.exec(await page.text())![0];
  expect((await request.get(part)).headers()["cache-control"]).toContain("immutable");
});

test("in full screen the longer button name does not cover the music button", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await page.getByRole("button", { name: "Full screen" }).click();
  const exit = page.getByRole("button", { name: "Exit full screen" });
  await expect(exit).toBeVisible();
  const music = (await page.getByRole("button", { name: /^Music/ }).boundingBox())!;
  const full = (await exit.boundingBox())!;
  expect(music.x + music.width).toBeLessThan(full.x);
});

test("a closed board comes back from the start page; a room that is gone leads back to the start page", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  await join(browser, joinLink, "Ana", /Jeepney/);
  await expect(board.getByText("Players (1/8)")).toBeVisible();
  await board.goto("/");
  await board.reload();
  await board.getByRole("button", { name: /Continue last game/ }).click();
  await expect(board.getByText("Players (1/8)")).toBeVisible();
  await expect(board.getByLabel("Join QR code")).toHaveAttribute("data-qr-text", joinLink);

  await board.goto(`/#/board/${"z".repeat(24)}/${"x".repeat(43)}/${"y".repeat(43)}`);
  await board.getByRole("button", { name: "Go to the start page" }).click();
  await expect(board.getByRole("button", { name: "Start a new game" })).toBeVisible();
});
