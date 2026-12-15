import { expect, test } from "@playwright/test";

test("the start page fits a TV, a laptop and a phone, with nothing overlapping", async ({ page }) => {
  for (const [width, height] of [[1920, 1080], [1280, 720], [1024, 768], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Start a new game/ })).toBeVisible();
    const r = await page.evaluate(() => {
      const parts = [...document.querySelectorAll(".home-music, .lobby-fullscreen, .title-main, .title-script, .home-hello, .home-start, .home-steps li, .home-street")].map((e) => ({ name: e.className || e.textContent, r: e.getBoundingClientRect() }));
      const hits: string[] = [];
      parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
        if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) hits.push(`${a.name} / ${b.name}`);
      }));
      return { hits: hits.filter((h) => h !== "title-main / title-script"), wide: document.documentElement.scrollWidth > innerWidth, tall: innerWidth > 900 && document.documentElement.scrollHeight > innerHeight };
    });
    expect(r, `${width}x${height}`).toEqual({ hits: [], wide: false, tall: false });
  }
});
