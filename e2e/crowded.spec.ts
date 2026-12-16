import { expect, test } from "@playwright/test";
import { join, openBoard, playOrder, setDice, startGame } from "./helpers";

const TOKENS = [/Jeepney/, /Tricycle/, /Bangka/, /Kalesa/, /Pedicab/, /Bus/, /Taxi/, /Habal/];
const NAMES = ["Ana", "Ben", "Maximiliano", "Dodong", "Ella", "Wee", "Gabo", "Hana"];

for (const n of [4, 8])
  test(`${n} players: every placard's text stays inside it, also beside a song`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { board, joinLink, roomId } = await openBoard(browser);
    const phones = [];
    for (let i = 0; i < n; i++) phones.push(await join(browser, joinLink, NAMES[i]!, TOKENS[i]!));
    await startGame(phones[0]!, ...phones.slice(1));
    const first = (await playOrder(board))[0]!;
    const owners = Object.fromEntries([1, 2, 4, 7, 11, 12, 14, 16, 17, 19, 21, 22, 23, 25, 26, 28].map((sq) => [sq, first]));
    await board.request.post(`/api/test/rooms/${roomId}/setup`, { data: { owners } });
    await expect(board.locator(".placard.current .set-dot")).toHaveCount(16);
    const spills = () =>
      board.evaluate(() =>
        [...document.querySelectorAll(".placard")].flatMap((card) => {
          const c = card.getBoundingClientRect();
          return [...card.querySelectorAll(".pname, .owns, .deciding")].filter((t) => {
            const r = t.getBoundingClientRect();
            return r.top < c.top || r.bottom > c.bottom || r.right > c.right;
          }).map((t) => t.textContent);
        }),
      );
    for (const height of [1080, 940]) {
      await board.setViewportSize({ width: 1920, height });
      expect(await spills(), `${height} high`).toEqual([]);
    }
    // The longest name a player can have, on the turn sign beside the "Who goes first" card.
    const sign = await board.locator("[data-turn-banner]").evaluate((el) => {
      el.querySelector("strong")!.textContent = "MAXIMILIANOOOOOO";
      (el as HTMLElement).style.setProperty("--word", "18");
      const text = el.querySelector(".turn-text")!;
      const right = document.querySelector(".stage-row")!.getBoundingClientRect().right;
      const card = document.querySelector(".opening")!.getBoundingClientRect().right;
      const r = el.getBoundingClientRect();
      return { fits: text.scrollWidth <= text.clientWidth + 1 && r.right <= right + 8, clear: r.left >= card - 8 };
    });
    expect(sign).toEqual({ fits: true, clear: true });
    // The playlist's box, without loading YouTube.
    await board.evaluate(() => {
      const box = document.createElement("section");
      box.className = "now-playing";
      box.innerHTML = '<div class="now-playing-player"></div><div class="np-text"><span class="np-title">A song</span></div>';
      document.querySelector(".side-row")!.after(box);
    });
    expect(await spills(), "beside a song").toEqual([]);
  });

test("the longest property name stays large enough to read, with 3 and with 8 players", async ({ browser }) => {
  test.setTimeout(120_000);
  for (const n of [3, 8]) {
    const { board, joinLink, roomId } = await openBoard(browser);
    await board.setViewportSize({ width: 1920, height: 1080 });
    const phones = [];
    for (let i = 0; i < n; i++) phones.push(await join(browser, joinLink, NAMES[i]!, TOKENS[i]!));
    await startGame(phones[0]!, ...phones.slice(1));
    const first = phones[NAMES.indexOf((await playOrder(board))[0]!)]!;
    // A card that goes to Bonifacio Global City, drawn on Suerte, 8 steps from the start.
    const card = await board.request.post(`/api/test/rooms/${roomId}/setup`, { data: { nextCard: "s3" } });
    expect(card.ok()).toBe(true);
    await setDice(first, roomId, 3, 5);
    await first.getByRole("button", { name: "Roll dice" }).click();
    const line = board.locator(".placard.current .deciding");
    await expect(line).toContainText(/buy Bonifacio Global City/i, { timeout: 15_000 });
    expect(await line.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)), `${n} players`).toBeGreaterThanOrEqual(20);
    if (process.env.SHOT) await board.screenshot({ path: `${process.env.SHOT}-${n}.png` });
    // The words themselves, not only their box.
    expect(await line.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    expect(await line.evaluate((el) => el.getBoundingClientRect().right <= el.closest(".placard")!.getBoundingClientRect().right)).toBe(true);
  }
});

test("phones say who paid rent to whom", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await startGame(ana, ben);
  const order = await playOrder(board);
  const [payer, owner] = order[0] === "Ana" ? [ana, ben] : [ben, ana];
  await board.request.post(`/api/test/rooms/${roomId}/setup`, { data: { owners: { 11: order[1] } } });
  await setDice(payer, roomId, 5, 6);
  await payer.getByRole("button", { name: "Roll dice" }).click();
  await expect(payer.getByRole("log", { name: "What just happened" })).toContainText(`To ${order[1]}, for landing on Sampaloc.`);
  await expect(owner.getByRole("log", { name: "What just happened" })).toContainText(`${order[0]} landed on your Sampaloc.`);
  // It does not cover the turn buttons, and stays in the list afterwards.
  const pop = await payer.locator(".news-pop").boundingBox();
  const end = await payer.getByRole("button", { name: "End turn" }).boundingBox();
  expect(pop!.y).toBeGreaterThan(end!.y + end!.height);
  await expect(payer.getByLabel("Latest news")).toContainText("You paid rent: To", { timeout: 15_000 });
});

/** A stand-in for YouTube, so the song's real box is on the board. */
const YOUTUBE = `window.YT = { Player: function (el, o) {
  const f = document.createElement("iframe"); el.replaceWith(f);
  const me = new Proxy({ getVideoData: () => ({ title: "Sample Singer performs Sample Song LIVE on the Bus", author: "Sample Radio 100.1" }), getPlayerState: () => 1 }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  setTimeout(() => { o.events.onReady({ target: me }); o.events.onStateChange({ data: 1, target: me }); });
  return me; } };
window.onYouTubeIframeAPIReady();`;

for (const n of [2, 3, 8])
  test(`${n} players and a song: nothing beside the board is cut off or covered, also on a TV that counts 1280 by 720`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { board, joinLink } = await openBoard(browser);
    await board.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ contentType: "text/javascript", body: YOUTUBE }));
    const phones = [];
    for (let i = 0; i < n; i++) phones.push(await join(browser, joinLink, NAMES[i]!, TOKENS[i]!));
    await phones[0]!.getByLabel("YouTube playlist link").fill("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
    await phones[0]!.getByRole("button", { name: "Play on the board" }).click();
    await startGame(phones[0]!, ...phones.slice(1));
    await expect(board.locator(".sidebar .np-title")).toContainText("Sample Singer");
    for (const [width, height] of [[1280, 720], [1280, 670], [1920, 1080], [1920, 940]] as const) {
      await board.setViewportSize({ width, height });
      const wrong = () =>
        board.evaluate(() => {
          const at = (e: Element) => e.getBoundingClientRect();
          const out: string[] = [];
          const inside = (box: string, parts: string) =>
            document.querySelectorAll(box).forEach((b) =>
              b.querySelectorAll(parts).forEach((p) => {
                const [x, y] = [at(p), at(b)];
                if (x.right > y.right + 2 || x.bottom > y.bottom + 2 || x.top < y.top - 2) out.push(`${p.className || p.tagName} sticks out of ${box}`);
              }),
            );
          inside(".placard", ".pname, .owns, .deciding");
          inside(".now-playing", "iframe, button, .np-label, .np-title, .np-artist");
          inside(".rejoin-qr", "svg, h3, .scan");
          const boxes = [...document.querySelectorAll(".placards, .now-playing, .history, .rejoin-qr, .settings-btn")];
          boxes.forEach((a, i) => {
            if (at(a).bottom > innerHeight) out.push(`${a.className} is off the screen`);
            for (const b of boxes.slice(i + 1)) if (at(a).left < at(b).right - 3 && at(b).left < at(a).right - 3 && at(a).top < at(b).bottom - 3 && at(b).top < at(a).bottom - 3) out.push(`${a.className} covers ${b.className}`);
          });
          const code = at(document.querySelector(".rejoin-qr svg")!).width;
          if (code < 80) out.push(`the code is only ${code} wide`);
          return out;
        });
      await expect.poll(wrong, { message: `${width}x${height}` }).toEqual([]);
    }
  });
