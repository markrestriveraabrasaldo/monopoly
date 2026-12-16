import { expect, test } from "@playwright/test";
import { join } from "./helpers";

test("on a TV a paused song makes room for the video that keeps the screen on, and Play goes on from there", async ({ browser }) => {
  test.setTimeout(90_000);
  const userAgent = "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.5359.211 Safari/537.36";
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 940 }, userAgent })).newPage();
  // A stand-in for YouTube that remembers what it was told.
  await tv.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body: `window.told = [];
        const calls = { get: (t, k) => (k in t ? t[k] : (...a) => { told.push(String(k) + JSON.stringify(a)); if (k === "pauseVideo") t.on.onStateChange({ data: 2, target: t.me }); if (k === "loadPlaylist") t.on.onStateChange({ data: 1, target: t.me }); }) };
        window.YT = { Player: function (el, o) { el.replaceWith(document.createElement("iframe")); const t = { on: o.events, getVideoData: () => ({ title: "Song", author: "Band" }), getPlayerState: () => 1, getPlaylist: () => ["a", "b"], getPlaylistIndex: () => 1, getCurrentTime: () => 42 }; t.me = new Proxy(t, calls);
          setTimeout(() => { o.events.onReady({ target: t.me }); if (o.playerVars.autoplay) o.events.onStateChange({ data: 1, target: t.me }); }); return t.me; } };
        window.onYouTubeIframeAPIReady();`,
    }),
  );
  await tv.goto("/");
  await tv.getByRole("button", { name: /Start a new game/ }).click();
  const link = (await tv.getByLabel("Join QR code").getAttribute("data-qr-text"))!;
  const ana = await join(browser, link, "Ana", /Jeepney/);
  await ana.getByLabel("YouTube playlist link").fill("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
  await ana.getByRole("button", { name: "Play on the board" }).click();
  const card = tv.getByRole("region", { name: "Now playing" });
  // This window is too low for the buttons on the QR page, so the host uses the phone, which always has them.
  await ana.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(card).toContainText("Paused", { timeout: 15_000 });
  const clip = tv.locator("video.keep-awake.in-view");
  await expect(clip).toHaveCount(1, { timeout: 25_000 });
  const spot = (await tv.locator("[data-awake-spot]").boundingBox())!;
  const at = (await clip.boundingBox())!;
  expect(Math.abs(at.x - spot.x) + Math.abs(at.y - spot.y)).toBeLessThan(2);
  // Only the card is in the box, with nothing left of YouTube's player.
  await expect(card.locator("iframe")).toHaveCount(0);
  // The clip changes colour, so it must be too faint to see over the "Paused" card.
  expect(Number(await clip.evaluate((v) => getComputedStyle(v).opacity))).toBeLessThan(0.02);
  // Everything still fits in the music box.
  const fits = await card.evaluate((el) => [...el.querySelectorAll("[data-awake-spot], [data-awake-spot] *")].every((b) => b.getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom + 1 && b.getBoundingClientRect().top >= el.getBoundingClientRect().top - 1));
  expect(fits).toBe(true);
  if (process.env.SHOT) await tv.screenshot({ path: process.env.SHOT });
  // The host's phone can start it again.
  await ana.getByRole("button", { name: "Play", exact: true }).click();
  await expect(card).not.toContainText("Paused");
  expect(await tv.evaluate(() => (window as unknown as { told: string[] }).told)).toContain('loadPlaylist[["a","b"],1,42]');
  await expect(clip).toHaveCount(0);
});
