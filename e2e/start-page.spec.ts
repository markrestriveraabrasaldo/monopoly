import { expect, test } from "@playwright/test";
import { join, openBoard } from "./helpers";

test("the start page fits a TV, a laptop and a phone, with nothing overlapping", async ({ page }) => {
  for (const [width, height] of [[1920, 1080], [1280, 720], [1024, 768], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Start a new game/ })).toBeVisible();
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
