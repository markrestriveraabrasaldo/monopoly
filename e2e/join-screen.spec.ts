import { expect, test } from "@playwright/test";
import { join, openBoard } from "./helpers";

test("the join screen fits a full room on any TV, with every name whole", async ({ browser }) => {
  test.setTimeout(120_000);
  const { board, joinLink } = await openBoard(browser);
  const tokens = [/Jeepney/, /Tricycle/, /Bangka/, /Kalesa/, /Pedicab/, /Bus/, /Taxi/, /Habal/];
  const names = ["Ana", "Ben", "Maria Clarissa S", "WWWWWWWWWWWWWWWW", "Dodong", "Fe", "Gabo", "Hana"];
  await expect(board.getByText("Free seat")).toHaveCount(8);
  for (const [i, n] of names.entries()) await join(browser, joinLink, n, tokens[i]!);
  await expect(board.getByText("Free seat")).toHaveCount(0);
  await expect(board.getByRole("status")).toContainText("All seats are taken. Ana starts the game");
  for (const [width, height] of [[1920, 1080], [1280, 720]] as const) {
    await board.setViewportSize({ width, height });
    await board.waitForTimeout(300);
    const out = await board.evaluate(() => {
      const bad: string[] = [];
      const inside = (e: Element, b: { left: number; top: number; right: number; bottom: number }) => {
        const r = e.getBoundingClientRect();
        if (r.left < b.left || r.top < b.top || r.right > b.right + 1 || r.bottom > b.bottom + 1) bad.push(`${e.className}: ${e.textContent?.slice(0, 20)}`);
      };
      for (const e of document.querySelectorAll(".title-sign, .lobby-join, .lobby-side, .tv-reminder")) inside(e, { left: 0, top: 0, right: innerWidth, bottom: innerHeight });
      for (const e of document.querySelectorAll(".seat .pname, .seat .tag, .seat-token")) inside(e, e.closest(".seat")!.getBoundingClientRect());
      return bad;
    });
    expect(out, `${width}x${height}`).toEqual([]);
  }
});
