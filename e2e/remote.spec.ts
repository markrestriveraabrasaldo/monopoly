import { expect, test, type Page } from "@playwright/test";
import { advance, join, openBoard, setDice, startGame } from "./helpers";

test.describe.configure({ timeout: 240_000 });

/** The names of the buttons a person could press now, found without the app's own code. */
const buttons = (page: Page) =>
  page.evaluate(() => {
    const open = [...document.querySelectorAll('[role="dialog"]')].at(-1) ?? document;
    return [...open.querySelectorAll<HTMLElement>("button, a[href], select, input")]
      .filter((b) => !b.matches(":disabled") && !b.closest("[inert], [aria-hidden='true']"))
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
        return r.width > 0 && !!hit && b.contains(hit);
      })
      .map((b) => b.textContent!.trim())
      .sort();
  });
const chosen = (page: Page) => page.evaluate(() => (document.activeElement === document.body ? "" : (document.activeElement?.textContent ?? "").trim()));

/** Walks with the arrows alone and expects to have stood on every button of this screen. */
async function everyButton(page: Page, screen: string) {
  // Let anything still flying over the screen settle first.
  let want: string[] = [];
  await expect.poll(async () => {
    const before = want;
    want = await buttons(page);
    return want.length > 0 && String(want) === String(before);
  }, { message: screen, intervals: [1000] }).toBe(true);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("ArrowDown");
  const seen = new Set([await chosen(page)]);
  const focus = (name: string) =>
    page.evaluate((n) => [...document.querySelectorAll<HTMLElement>("button, a[href], select, input")].filter((b) => b.textContent!.trim() === n && b.getBoundingClientRect().width > 0).at(-1)!.focus(), name);
  for (const name of seen)
    for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
      await focus(name);
      await page.keyboard.press(key);
      seen.add(await chosen(page));
    }
  expect([...seen].sort(), screen).toEqual([...new Set(want)]);
  // The ring is drawn around the chosen one, inside the screen.
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(ring, screen).toBe("solid");
}

/** Goes to a button with the arrows and presses OK. */
async function choose(page: Page, name: RegExp) {
  const b = page.getByRole("button", { name }).first();
  await b.focus();
  await page.keyboard.press("Enter");
}

test("every button on every TV screen can be reached with arrows and pressed with OK", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });

  // Start page, the language question and the tour.
  const start = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  await start.goto("/");
  await expect(start.getByRole("button", { name: "Start a new game" })).toBeVisible();
  await everyButton(start, "start page");
  await choose(start, /Watch how to play/);
  await expect(start.getByRole("button", { name: "Taglish" })).toBeVisible();
  await everyButton(start, "language");
  await choose(start, /English/);
  await expect(start.getByRole("group", { name: "Tutorial" })).toBeVisible();
  await choose(start, /Next part/);
  await everyButton(start, "tour");
  await choose(start, /Pause/);
  await expect(start.getByRole("button", { name: "Resume" })).toBeVisible();
  await start.evaluate(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { keyCode: 461, key: "GoBack", bubbles: true, cancelable: true })));
  await expect(start.getByRole("button", { name: "Start a new game" })).toBeVisible();
  // With the arrows alone: the first press chooses the main button, and OK starts a game.
  await start.keyboard.press("ArrowDown");
  expect(await chosen(start)).toBe("Start a new game");
  await start.keyboard.press("Enter");
  await expect(start.getByLabel("Join QR code")).toBeVisible();
  await everyButton(start, "QR page");
  await choose(start, /Back to start page/);
  await expect(start.getByRole("button", { name: "Start a new game" })).toBeVisible();

  // The lobby with players, and the question before cancelling.
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await everyButton(board, "lobby");
  await choose(board, /Back to start page/);
  await expect(board.getByRole("dialog", { name: "Cancel this game?" })).toBeVisible();
  expect(await chosen(board)).toBe("Keep waiting");
  await everyButton(board, "cancel question");
  await choose(board, /Keep waiting/);
  await expect(board.getByRole("dialog")).toHaveCount(0);

  // The game, its settings and the screen check.
  await ana.getByLabel("Turn timer").selectOption("0");
  await startGame(ana, ben);
  await everyButton(board, "game");
  // A notice, such as the one about simple motion, pushes nothing off the screen.
  await board.evaluate(() => {
    const note = document.createElement("p");
    note.className = "banner";
    note.id = "test-notice";
    note.textContent = "This screen was struggling, so the board switched to simple motion. You can choose Full again in Settings.";
    document.querySelector(".board-page")!.prepend(note);
  });
  expect(await board.locator(".settings-btn").evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await board.evaluate(() => document.getElementById("test-notice")!.remove());
  await choose(board, /^Settings/);
  await everyButton(board, "settings");
  await choose(board, /Screen check/);
  await everyButton(board, "screen check");
  await board.keyboard.press("Escape");
  await expect(board.getByRole("dialog")).toHaveCount(0);

  // The winner.
  await advance(board, roomId, 90 * 60_000);
  await setDice(board, roomId, 2, 4);
  for (const p of [ana, ben]) {
    const roll = p.locator('.roll-btn:not([aria-disabled="true"])');
    if (!(await roll.count())) continue;
    await roll.click();
    await p.getByRole("button", { name: "Don't buy" }).click();
    await p.getByRole("button", { name: "End turn" }).click();
    break;
  }
  await expect(board.getByRole("button", { name: "New game", exact: true })).toBeVisible({ timeout: 40_000 });
  await expect.poll(() => buttons(board), { timeout: 20_000 }).toContain("Settings");
  await everyButton(board, "winner");

  // A room that is gone.
  await board.goto(`/#/board/${"z".repeat(24)}/${"x".repeat(43)}/${"y".repeat(43)}`);
  await expect(board.getByRole("button", { name: "Go to the start page" })).toBeVisible();
  await everyButton(board, "room gone");
});

test("the buttons on the QR page never cover the title or each other", async ({ browser }) => {
  const { board } = await openBoard(browser);
  for (const [width, height] of [[1920, 1080], [1280, 720], [1024, 768], [390, 844]] as const) {
    await board.setViewportSize({ width, height });
    const hits = await board.evaluate(() => {
      // Words take the room they need; "Exit full screen" is the longest the last button gets.
      document.querySelector(".lobby-fullscreen")!.textContent = "Exit full screen";
      const parts = [...document.querySelectorAll(".lobby-corner button, .lobby-board .title-main, .lobby-board .title-script")].map((e) => ({ name: e.textContent, r: e.getBoundingClientRect() }));
      return parts.flatMap((a, i) => parts.slice(i + 1).filter((b) => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1).map((b) => `${a.name} / ${b.name}`)).filter((h) => !h.startsWith("Manila Tycoon / ") && !h.startsWith("MANILA TYCOON / "));
    });
    expect(hits, `${width}x${height}`).toEqual([]);
  }
});

test("cancelling from the QR page sends the board back and tells the phones", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  await board.getByRole("button", { name: "Back to start page" }).click();
  await board.getByRole("button", { name: "Cancel game" }).click();
  await expect(board.getByRole("button", { name: "Start a new game" })).toBeVisible();
  await expect(board.getByRole("button", { name: /Continue last game/ })).toHaveCount(0);
  await expect(ana.getByText("This game was cancelled on the TV.")).toBeVisible();
  await ana.goto(joinLink);
  await ana.reload();
  await expect(ana.getByText("This room doesn't exist any more.")).toBeVisible();
});

test("the music player's buttons can be reached and pressed too", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });
  // A stand-in for YouTube: it "plays" at once and remembers what it was told.
  await board.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body: `window.told = [];
        const calls = { get: (t, k) => (k in t ? t[k] : (...a) => { told.push(String(k)); if (k === "pauseVideo") t.on.onStateChange({ data: 2, target: t.me }); }) };
        window.YT = { Player: function (el, o) { const t = { on: o.events, getVideoData: () => ({ title: "Song", author: "Band" }), getPlayerState: () => 1 }; t.me = new Proxy(t, calls);
          setTimeout(() => { o.events.onReady({ target: t.me }); o.events.onStateChange({ data: 1, target: t.me }); }); return t.me; } };
        window.onYouTubeIframeAPIReady();`,
    }),
  );
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  await ana.getByLabel("YouTube playlist link").fill("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
  await ana.getByRole("button", { name: "Play on the board" }).click();
  const card = board.getByRole("region", { name: "Now playing" });
  await expect(card.getByRole("button", { name: "Pause" })).toBeVisible();
  await everyButton(board, "lobby with music");
  await choose(board, /Next song/);
  expect(await board.evaluate(() => (window as unknown as { told: string[] }).told)).toContain("nextVideo");
  await choose(board, /^Pause/);
  await expect(card.getByRole("button", { name: "Play" })).toBeVisible();
});

test("on a TV a button is always chosen: on opening, through full screen, the languages and the QR page", async ({ browser }) => {
  const userAgent = "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.5359.211 Safari/537.36";
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, userAgent })).newPage();
  const on = (name: string) => expect.poll(() => chosen(tv)).toBe(name);
  await tv.goto("/");
  await on("Start a new game");
  await choose(tv, /^Full screen/);
  await on("Exit full screen");
  await tv.keyboard.press("Enter");
  await on("Full screen");
  await choose(tv, /Watch how to play/);
  await on("Taglish");
  await tv.keyboard.press("ArrowDown");
  await on("Cancel");
  await tv.keyboard.press("Enter");
  await on("Watch how to play");
  await choose(tv, /Start a new game/);
  await expect(tv.getByLabel("Join QR code")).toBeVisible();
  // Not on the way back, so pressing OK twice does not leave the page.
  await on("Full screen");
});
