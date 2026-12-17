import { expect, test } from "./test";
import type { Page } from "@playwright/test";
import { join, openBoard, playOrder, setDice, startGame } from "./helpers";

/** What TVs, old screens and laptops give a page. */
const SIZES = [[960, 540], [1024, 576], [1024, 768], [1280, 720], [1280, 800], [1366, 768], [1920, 1080]] as const;
const TOKENS = [/Jeepney/, /Tricycle/, /Bangka/, /Kalesa/, /Pedicab/, /Bus/, /Taxi/, /Habal/];
const NAMES = ["Ana", "Ben", "Maximiliano", "Dodong", "Ella", "Wee", "Gabo", "Hana"];

/** Those of these parts that are cut off by the screen, or lie over each other. */
const problems = (board: Page, parts: string[]) =>
  board.evaluate((names) => {
    const boxes = names.flatMap((n) => [...document.querySelectorAll(n)].map((el) => ({ n, r: el.getBoundingClientRect() })));
    const bad = boxes.filter(({ r }) => r.width < 1 || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).map(({ n }) => `${n} is off the screen`);
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) bad.push(`${a.n} over ${b.n}`);
      }),
    );
    return bad;
  }, parts);

/** The song's box as the host's playlist draws it, without loading YouTube. */
const addSong = (board: Page) =>
  board.evaluate(() => {
    const box = document.createElement("section");
    box.className = "now-playing";
    box.innerHTML =
      '<div class="now-playing-player"><div style="width:100%;height:100%;min-height:200px"></div></div><div class="np-text"><span class="np-label">Marikina Medley</span><span class="np-title">A song with quite a long name</span><span class="np-artist">Somebody</span><div class="np-buttons"><button>a</button><button>b</button><button>c</button></div></div>';
    document.querySelector(".side-row")!.after(box);
  });

for (const n of [3, 8])
  test(`${n} players and a song: the log can be read and nothing is cut off, on every screen size`, async ({ browser }) => {
    const { board, joinLink, roomId } = await openBoard(browser);
    const phones = [];
    for (let i = 0; i < n; i++) phones.push(await join(browser, joinLink, NAMES[i]!, TOKENS[i]!));
    const lobby = [".lobby-join", ".lobby-side", ".lobby-corner button", ".tv-reminder"];
    for (const [width, height] of SIZES) {
      await board.setViewportSize({ width, height });
      const code = await board.evaluate(() => {
        const svg = [...document.querySelectorAll(".lobby-board svg")].sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0]!.getBoundingClientRect();
        return { top: svg.top, bottom: svg.bottom, size: svg.height, inside: innerHeight };
      });
      expect(code.bottom, `join code on ${width}x${height}`).toBeLessThanOrEqual(code.inside);
      expect(code.size).toBeGreaterThan(150);
      if (width / height > 1.3) expect(await problems(board, lobby), `QR page on ${width}x${height}`).toEqual([]);
    }
    await board.setViewportSize({ width: 1280, height: 720 });
    await startGame(phones[0]!, ...phones.slice(1));
    const first = phones[NAMES.indexOf((await playOrder(board))[0]!)]!;
    await setDice(first, roomId, 5, 6);
    await first.getByRole("button", { name: "Roll dice" }).click();
    await first.getByRole("button", { name: "Buy Sampaloc" }).waitFor();
    await expect(board.getByLabel("Game history").getByRole("listitem").first()).toContainText("rolled 5 and 6");
    await addSong(board);
    for (const [width, height] of SIZES) {
      await board.setViewportSize({ width, height });
      expect(await problems(board, [".placards", ".now-playing", ".history", ".rejoin-qr", ".board-controls button"]), `${width}x${height}`).toEqual([]);
      const log = await board.locator(".history").evaluate((el) => {
        const end = el.getBoundingClientRect().bottom;
        return [...el.children].filter((li) => li.getBoundingClientRect().bottom <= end).length;
      });
      expect(log, `whole lines in the log on ${width}x${height}`).toBeGreaterThanOrEqual(width >= 1280 && n === 3 ? 2 : 1);
      expect((await board.locator(".rejoin-qr svg").first().boundingBox())!.width).toBeGreaterThanOrEqual(70);
    }
  });

test("the sign for the first rolls leaves the lines around it free on small screens", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const phones = [];
  for (let i = 0; i < 8; i++) phones.push(await join(browser, joinLink, NAMES[i]!, TOKENS[i]!));
  await phones[0]!.getByRole("button", { name: /Start game/ }).click();
  await board.locator(".opening").waitFor();
  // Some have rolled, so there is a line below the sign too.
  for (const p of phones.slice(0, 3)) await p.getByLabel("Roll for the first turn").getByRole("button", { name: /^Roll$/ }).click();
  await expect(board.locator(".latest-event")).toBeVisible();
  for (const [width, height] of SIZES) {
    await board.setViewportSize({ width, height });
    expect(await problems(board, [".title-sign", ".opening", ".latest-event"]), `${width}x${height}`).toEqual([]);
  }
});
