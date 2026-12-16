import { expect, test } from "@playwright/test";
import { join, openBoard } from "./helpers";

test("a TV keeps its silent video going behind the page, out of sight", async ({ browser }) => {
  const tv = await browser.newContext({ userAgent: "Mozilla/5.0 (Linux; NetCast; U) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0" });
  const page = await tv.newPage();
  await page.goto("/");
  await page.getByRole("button", { name: /Start a new/ }).click();
  const clip = page.locator("video.keep-awake");
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
  // Nothing of it can be seen: the page's own background is in front, here in the empty strip at the left.
  const strip = { clip: { x: 0, y: 150, width: 15, height: 400 } };
  const before = await page.screenshot(strip);
  await clip.evaluate((v) => (v.style.filter = "invert(1)"));
  expect((await page.screenshot(strip)).equals(before)).toBe(true);
  await tv.close();
});

test("the player's buttons fit on a small phone", async ({ browser }) => {
  const { joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  await ana.getByLabel("YouTube playlist link").fill("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
  await ana.getByRole("button", { name: "Play on the board" }).click();
  await ana.setViewportSize({ width: 320, height: 700 });
  for (const name of ["Previous song", "Next song"]) {
    const fits = await ana.getByRole("button", { name }).evaluate((b) => {
      const r = document.createRange();
      r.selectNodeContents(b);
      const t = r.getBoundingClientRect();
      const box = b.getBoundingClientRect();
      return t.left >= box.left && t.right <= box.right;
    });
    expect(fits).toBe(true);
  }
});
