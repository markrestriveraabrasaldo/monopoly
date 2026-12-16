import { expect, test } from "@playwright/test";
import { join, openBoard } from "./helpers";

test("a TV keeps its silent video going behind the panels, also after an error", async ({ browser }) => {
  const tv = await browser.newContext({ userAgent: "Mozilla/5.0 (Linux; NetCast; U) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0" });
  const page = await tv.newPage();
  await page.goto("/");
  await page.getByRole("button", { name: /Start a new/ }).click();
  const clip = page.locator("video.keep-awake");
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
  // It shows beside the panels, which an LG TV is known to count, but almost see-through, so nobody notices it changing.
  const beside = { clip: { x: 1246, y: 520, width: 10, height: 100 } };
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(clip).toHaveCSS("opacity", "0.006");
  const normal = await page.screenshot(beside);
  await clip.evaluate((v) => (v.style.filter = "invert(1)"));
  expect((await page.screenshot(beside)).equals(normal)).toBe(false);
  // A TV that stops it with an error gets it going again.
  await clip.evaluate((v) => v.dispatchEvent(new Event("error")));
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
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

test("on a TV the arrows work again after a video took them, also when it is removed", async ({ browser }) => {
  const tv = await browser.newContext({ userAgent: "Mozilla/5.0 (Linux; NetCast; U) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0" });
  const page = await tv.newPage();
  await page.goto("/");
  const chosen = page.locator("[data-chosen]");
  await expect(chosen).toHaveText("Start a new game");
  await page.evaluate(() => {
    const f = document.createElement("iframe");
    f.srcdoc = "<button>video</button>";
    f.style.cssText = "position:fixed;left:40%;bottom:0;width:200px;height:200px;z-index:99";
    document.body.append(f);
  });
  await page.locator("iframe").click();
  await expect(chosen).toBeFocused();
  await page.evaluate(() => document.querySelector("iframe")!.remove());
  await page.keyboard.press("ArrowRight");
  await expect(chosen).toHaveText("Watch how to play");
  await tv.close();
});
