import { expect, test } from "@playwright/test";
import { advance, join, openBoard, setDice, startGame } from "./helpers";

test("with eight players and long names, everyone's card fits on the winner screen", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const people: [string, RegExp][] = [["Mark", /Jeepney/], ["Wilhelmina Grace", /Tricycle/], ["Maria Magdalena", /Bangka/], ["Juan Dela Cruz", /Kalesa/], ["Christopherjames", /Pedicab/], ["MMMMMMMMMMMMMMMM", /Bus/], ["Bo", /Taxi/], ["Maximilian Cruz", /Habal/]];
  const phones = [];
  for (const [name, token] of people) phones.push(await join(browser, joinLink, name, token));
  await phones[0]!.getByLabel("Turn timer").selectOption("0");
  await startGame(phones[0]!, ...phones.slice(1));
  await advance(board, roomId, 90 * 60_000);
  await setDice(board, roomId, 2, 4);
  const ready = (i: number) => phones[i]!.locator('.roll-btn:not([aria-disabled="true"])');
  await expect.poll(async () => (await Promise.all(phones.map((_, i) => ready(i).count()))).some((n) => n > 0)).toBe(true);
  for (const [i, p] of phones.entries()) {
    if (!(await ready(i).count())) continue;
    await ready(i).click();
    await p.getByRole("button", { name: "Don't buy" }).click();
    await p.getByRole("button", { name: "End turn" }).click();
    break;
  }
  await expect(board.getByRole("button", { name: "New game", exact: true })).toBeVisible({ timeout: 40_000 });
  for (const size of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 1440, height: 820 }, { width: 1024, height: 768 }]) {
    await board.setViewportSize(size);
    // The cards slide in from below first, so look until they have arrived.
    const wrong = () => board.evaluate(() => {
      const out: string[] = [];
      const cards = [...document.querySelectorAll<HTMLElement>(".stand-card")];
      if (cards.length !== 8) out.push(`${cards.length} cards`);
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`${c.querySelector(".stand-name")?.textContent} is cut off: ${[r.left, r.right, r.bottom].map(Math.round)}`);
        for (const t of c.querySelectorAll<HTMLElement>(".stand-name, .stand-worth")) if (t.scrollWidth > t.clientWidth + 1) out.push(`${t.textContent} is wider than its card`);
      }
      return out;
    });
    await expect.poll(wrong, { message: `${size.width}x${size.height}` }).toEqual([]);
  }
});
