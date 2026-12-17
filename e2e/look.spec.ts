import { expect, test, type Browser, type Page } from "./test";
import { advance, join, openBoard, place, playOrder, setDice, setupRoom, tab, startGame as hostStarts } from "./helpers";

/** What the board shows: where each token is, who owns what, and buildings. */
async function boardPicture(board: Page) {
  return board.evaluate(() => ({
    tokens: [...document.querySelectorAll("[data-token]")].map((t) => `${t.getAttribute("data-token")}@${t.getAttribute("data-at")}${t.hasAttribute("data-detained") ? "!" : ""}`).sort(),
    squares: [...document.querySelectorAll("[data-square]")].map((s) => `${s.getAttribute("aria-label")}|${s.querySelectorAll(".house").length}`),
    turn: document.querySelector("[data-turn-banner]")?.textContent ?? "",
  }));
}

/** A second board on the same room with motion off: it shows the latest public state at once. */
async function referenceBoard(browser: Browser, board: Page): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => localStorage.setItem("mte:motion", "off"));
  const ref = await ctx.newPage();
  await ref.goto(board.url());
  await expect(ref.getByRole("grid", { name: "Game board" })).toBeVisible();
  return ref;
}

async function expectSameBoard(board: Page, ref: Page, timeout = 6_500) {
  await expect.poll(async () => JSON.stringify(await boardPicture(board)), { timeout }).toBe(JSON.stringify(await boardPicture(ref)));
}

/** Everything the board says, to people and to screen readers. */
async function boardWords(board: Page): Promise<string> {
  return board.evaluate(() => {
    const attrs = [...document.querySelectorAll("*")].flatMap((el) => ["aria-label", "title", "alt", "aria-description"].map((a) => el.getAttribute(a) ?? ""));
    return `${document.body.innerText}\n${attrs.join("\n")}`;
  });
}

/** Each phone's balance once it has settled (the screen-reader copy holds the final amount). */
async function balances(phones: Page[]): Promise<number[]> {
  const out: number[] = [];
  for (const p of phones) {
    const t = (await p.locator(".cash-wrap .sr-only").textContent()) ?? "";
    out.push(Number(t.replace(/[^\d]/g, "")));
  }
  return out;
}

function balanceShown(words: string, cash: number[]): string | null {
  for (const c of cash) {
    const plain = String(c);
    const grouped = c.toLocaleString("en-US");
    for (const form of new Set([plain, grouped])) if (new RegExp(`(^|[^\\d,])${form}(?![\\d,])`).test(words)) return form;
  }
  return null;
}

/** Scans the board several times while a payment animates. */
async function expectNoBalanceOnBoard(board: Page, phones: Page[]) {
  let last = 0;
  for (const at of [0, 300, 700, 1200, 2000, 3200]) {
    await board.waitForTimeout(at - last);
    last = at;
    const cash = await balances(phones);
    const found = balanceShown(await boardWords(board), cash);
    expect(found, `a balance (${found}) appeared on the board`).toBeNull();
  }
}

/** Rolls the given dice for whoever's phone this is, declines any purchase, and ends the turn. */
async function playTurn(p: Page, roomId: string, faces: [number, number]) {
  await expect(p.getByText("It's your turn.")).toBeVisible();
  await setDice(p, roomId, ...faces);
  await p.getByRole("button", { name: "Roll dice" }).click();
  await finishTurn(p);
}

async function finishTurn(p: Page) {
  const end = p.getByRole("button", { name: "End turn" });
  for (let i = 0; i < 40; i++) {
    const decline = p.getByRole("button", { name: "Don't buy" });
    // The buttons go away once a purchase lands, so a click may find nothing to press.
    if ((await decline.count()) && (await decline.getAttribute("aria-disabled", { timeout: 1_000 }).catch(() => "true")) !== "true") await decline.click({ timeout: 2_000 }).catch(() => {});
    if ((await end.getAttribute("aria-disabled", { timeout: 1_000 }).catch(() => "true")) !== "true") break;
    if (!(await p.getByText("It's your turn.").count())) return;
    await p.waitForTimeout(150);
  }
  await end.click();
  await expect(p.getByText("It's your turn.")).toHaveCount(0);
}

async function startGame(browser: Browser, names: [string, RegExp][], opts: { turnTimer?: string; viewport?: { width: number; height: number } } = {}) {
  const { board, joinLink, roomId } = await openBoard(browser);
  if (opts.viewport) await board.setViewportSize(opts.viewport);
  const phones: Record<string, Page> = {};
  for (const [n, t] of names) phones[n] = await join(browser, joinLink, n, t);
  // Cards are drawn at random. A release card opens a message that covers the buttons until it is closed.
  for (const p of Object.values(phones)) {
    const pop = p.getByRole("dialog", { name: "You got a release card" });
    await p.addLocatorHandler(pop, () => pop.getByRole("button", { name: "Got it" }).click());
  }
  const host = phones[names[0]![0]]!;
  await host.getByLabel("Turn timer").selectOption(opts.turnTimer ?? "0");
  await hostStarts(host, ...Object.values(phones).filter((p) => p !== host));
  const order = await playOrder(board);
  return { board, joinLink, roomId, phones, host, order, inOrder: order.map((n) => phones[n]!) };
}

/** The squares whose name is not fully inside the cream part of its own sign. */
const namesOutside = (board: Page) =>
  board.evaluate(() =>
    [...document.querySelectorAll("[data-square]")].flatMap((sq) => {
      const n = sq.querySelector(".sq-name") as HTMLElement;
      const words = document.createRange();
      words.selectNodeContents(n);
      const a = words.getBoundingClientRect();
      const b = sq.querySelector(".sign-face")!.getBoundingClientRect();
      const band = sq.querySelector(".band")?.getBoundingClientRect();
      // The box of a line is a little taller than its letters.
      const inside = a.left >= b.left && a.right <= b.right && a.top >= b.top - 2 && a.bottom <= b.bottom + 2;
      const onBand = !!band && Math.min(a.right, band.right) - Math.max(a.left, band.left) > 1 && Math.min(a.bottom, band.bottom) - Math.max(a.top, band.top) > 1;
      return inside && !onBand ? [] : [n.textContent];
    }),
  );

test("the TV board is readable at 1920 by 1080 and fits 1280 by 720", async ({ browser }) => {
  const g = await startGame(browser, [
    ["Ana", /Jeepney/],
    ["Benjie Santos", /Tricycle/],
    ["Carla", /Bangka/],
    ["Dodong", /Kalesa/],
  ], { viewport: { width: 1920, height: 1080 } });
  const [p1, p2] = g.inOrder as [Page, Page];
  // The first player buys Sampaloc; the second lands on it, so the stage shows dice, a sign and a payment.
  await setDice(p1, g.roomId, 5, 6);
  await p1.getByRole("button", { name: "Roll dice" }).click();
  await p1.getByRole("button", { name: "Buy Sampaloc" }).click();
  await p1.getByRole("dialog").getByRole("button", { name: "Buy" }).click();
  await finishTurn(p1);
  // A person looks up first: the board has shown the first turn before the second player rolls.
  await expect(g.board.locator("[data-turn-banner]")).toContainText(`${g.order[1]}'s turn`);
  await setDice(p2, g.roomId, 5, 6);
  await p2.getByRole("button", { name: "Roll dice" }).click();
  await expect(g.board.locator("[data-landed]")).toBeVisible({ timeout: 6_000 });
  await expect(g.board.locator("[data-landed]")).toContainText("Rent");

  const sizes = await g.board.evaluate(() => {
    const px = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
    const all = (sel: string) => [...document.querySelectorAll(sel)].filter((e) => (e as HTMLElement).offsetParent !== null);
    const min = (sel: string) => Math.min(...all(sel).map(px));
    // Every element that holds its own text, in the centre stage and on the placards.
    const textNodes = (root: string) =>
      all(`${root} *`).filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== "")).map((e) => ({ cls: e.className, px: px(e) }));
    return {
      squareNames: min(".sq-name"),
      banner: min("[data-turn-banner]"),
      diceTotal: min(".dice-total"),
      landedName: min(".landed-name"),
      nicknames: min(".pname"),
      stage: textNodes(".center-panel").filter((t) => !String(t.cls).includes("script-title")),
      placards: textNodes(".placards"),
    };
  });
  expect(sizes.squareNames).toBeGreaterThanOrEqual(16);
  // Every square's name, at its own size, keeps its longest word inside the landed sign.
  const spills = await g.board.evaluate(() => {
    const sign = document.querySelector(".landed-name") as HTMLElement;
    const was = { text: sign.textContent, size: sign.style.fontSize };
    const bad = [...document.querySelectorAll(".sq-name")].map((n) => n.textContent!.trim()).filter((name) => {
      const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
      sign.textContent = name;
      sign.style.fontSize = `${Math.min(4.4, 20.8 / (longest * 0.8))}cqw`;
      return sign.scrollWidth > sign.clientWidth + 1;
    });
    sign.textContent = was.text;
    sign.style.fontSize = was.size;
    return bad;
  });
  expect(spills).toEqual([]);
  for (const k of ["banner", "diceTotal", "landedName", "nicknames"] as const) expect(sizes[k], k).toBeGreaterThanOrEqual(32);
  for (const t of [...sizes.stage, ...sizes.placards]) expect(t.px, `text in .${t.cls}`).toBeGreaterThanOrEqual(20);
  expect(await namesOutside(g.board)).toEqual([]);

  // The fiesta flags hang in their own strip: nothing of the game is under them, at either screen size.
  const flagsClear = () =>
    g.board.evaluate(() => {
      const flags = document.querySelector(".top-flags")!.getBoundingClientRect();
      const tops = [".board", ".side-header", ".clocks", ".script-hello", ".placards"].map((q) => document.querySelector(q)!.getBoundingClientRect().top);
      return { shown: flags.height > 0, clear: Math.min(...tops) >= flags.bottom };
    });
  expect(await flagsClear()).toEqual({ shown: true, clear: true });

  // The ticking clocks never change size, so the header and the placards below it stay still.
  const header = () => g.board.evaluate(() => [".side-header", ".clocks", ".placards"].map((q) => JSON.stringify(document.querySelector(q)!.getBoundingClientRect())).join(" "));
  const before = await header();
  const tickedFrom = await g.board.getByLabel("Game clock").textContent();
  await expect(g.board.getByLabel("Game clock")).not.toHaveText(tickedFrom!, { timeout: 3_000 });
  expect(await header()).toBe(before);

  await g.board.setViewportSize({ width: 1280, height: 720 });
  await g.board.waitForTimeout(300);
  expect(await flagsClear()).toEqual({ shown: true, clear: true });
  const fit = await g.board.evaluate(() => {
    const doc = document.documentElement;
    const rects = [...document.querySelectorAll(".pname, .owns, .tags, .history li, .rejoin-qr h3, .board-controls button, .turn-banner, .dice-big, [data-landed], .clocks, .latest-event")]
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e) => {
        // History lines past the bottom of the history box are clipped by it, so only the visible part counts.
        const r = e.getBoundingClientRect();
        const box = e.closest(".history")?.getBoundingClientRect();
        return { e, r: box ? new DOMRect(r.x, r.y, r.width, Math.max(0, Math.min(r.bottom, box.bottom) - r.y)) : r };
      })
      .filter(({ r }) => r.width > 0 && r.height > 0 && r.bottom <= innerHeight);
    const overlaps: string[] = [];
    for (let i = 0; i < rects.length; i++)
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!;
        const b = rects[j]!;
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x > 1 && y > 1) overlaps.push(`${a.e.tagName}.${a.e.className} "${a.e.textContent!.slice(0, 20)}" / ${b.e.tagName}.${b.e.className} "${b.e.textContent!.slice(0, 20)}"`);
      }
    const names = [...document.querySelectorAll(".sq-name")].filter((n) => (n as HTMLElement).scrollWidth > (n as HTMLElement).clientWidth + 1).map((n) => n.textContent);
    return { scrollX: doc.scrollWidth > innerWidth, scrollY: doc.scrollHeight > innerHeight, overlaps, names };
  });
  expect(await namesOutside(g.board)).toEqual([]);
  expect(fit).toEqual({ scrollX: false, scrollY: false, overlaps: [], names: [] });

  // Four houses, a tower and the highest rents stay inside their own squares, at both sizes.
  const full = ["Baclaran", "Pandacan", "Santa Mesa", "Quiapo", "Ortigas", "Eastwood", "Kapitolyo", "Forbes Park"].map(place);
  await setupRoom(g.board, g.roomId, {
    owners: Object.fromEntries([...full, place("Kuryente Co-op"), place("Tubig Works"), place("PNR Tutuban")].map((i) => [i, g.order[0]!])),
    levels: Object.fromEntries(full.map((i) => [i, i === place("Ortigas") ? 5 : 4])),
  });
  for (const [width, height] of [[1280, 720], [1920, 1080]] as const) {
    await g.board.setViewportSize({ width, height });
    await expect(g.board.locator(`[data-square="${place("Pandacan")}"] .house`)).toHaveCount(4);
    await g.board.waitForTimeout(300);
    const out = await g.board.evaluate(() =>
      [...document.querySelectorAll("[data-square] .house, [data-square] .owner, [data-square] .sq-rent")].flatMap((e) => {
        const a = e.getBoundingClientRect();
        const sq = e.closest("[data-square]")!;
        const b = sq.getBoundingClientRect();
        return a.left >= b.left - 1 && a.right <= b.right + 1 ? [] : [`${e.className} on ${sq.getAttribute("aria-label")}`];
      }),
    );
    expect(out, `${width} by ${height}`).toEqual([]);
    expect(await namesOutside(g.board)).toEqual([]);
  }
});

test("several animated turns each end with the board matching the game", async ({ browser }) => {
  const g = await startGame(browser, [
    ["Ana", /Jeepney/],
    ["Ben", /Tricycle/],
    ["Carla", /Bangka/],
  ]);
  const ref = await referenceBoard(browser, g.board);
  const rolls: [number, number][] = [[3, 4], [1, 3], [5, 6], [2, 3], [4, 6], [1, 4]];
  for (const [i, faces] of rolls.entries()) {
    await playTurn(g.inOrder[i % 3]!, g.roomId, faces);
    await expectSameBoard(g.board, ref);
  }
});

test("no balance appears on the board during rent, tax, card and Kilometer Zero payments", async ({ browser }) => {
  const g = await startGame(browser, [
    ["Ana", /Jeepney/],
    ["Ben", /Tricycle/],
  ]);
  const [x, y] = g.inOrder as [Page, Page];
  const phones = [x, y];
  // Rent.
  await setDice(x, g.roomId, 5, 6);
  await x.getByRole("button", { name: "Roll dice" }).click();
  await x.getByRole("button", { name: "Buy Sampaloc" }).click();
  await x.getByRole("dialog").getByRole("button", { name: "Buy" }).click();
  await finishTurn(x);
  await setDice(y, g.roomId, 5, 6);
  await y.getByRole("button", { name: "Roll dice" }).click();
  await expect(g.board.getByLabel("Game history")).toContainText("rent");
  await expectNoBalanceOnBoard(g.board, phones);
  await finishTurn(y);
  // A card: from Sampaloc to Tsismis.
  await setDice(x, g.roomId, 1, 3);
  await x.getByRole("button", { name: "Roll dice" }).click();
  await expect(g.board.getByLabel("Game history")).toContainText(/drew/);
  await expectNoBalanceOnBoard(g.board, phones);
  await finishTurn(x);
  // Ben goes round to the Traffic Fine, then past Kilometer Zero. Ana keeps rolling 1 and 2.
  const ben: [number, number][] = [[5, 6], [4, 6], [2, 3]];
  for (const faces of ben) {
    await playTurn(y, g.roomId, faces);
    await playTurn(x, g.roomId, [1, 2]);
  }
  await expect(g.board.getByLabel("Game history")).toContainText("Traffic Fine");
  await setDice(y, g.roomId, 1, 3);
  await y.getByRole("button", { name: "Roll dice" }).click();
  await expect(g.board.getByLabel("Game history")).toContainText("Kilometer Zero");
  await expectNoBalanceOnBoard(g.board, phones);

  // The scan itself works: a balance put on a placard is caught.
  const [cash] = await balances([y]);
  await g.board.evaluate((c) => {
    document.querySelector(".placard .owns")!.textContent = `Cash ₱${c.toLocaleString("en-US")}`;
  }, cash!);
  expect(balanceShown(await boardWords(g.board), [cash!])).not.toBeNull();
});

test("a board refreshed mid-move shows the final square without replaying it", async ({ browser }) => {
  const g = await startGame(browser, [
    ["Ana", /Jeepney/],
    ["Ben", /Tricycle/],
  ]);
  const [x] = g.inOrder as [Page, Page];
  const xSeat = await g.board.evaluate(() => {
    const cur = document.querySelector(".placard.current");
    return cur?.getAttribute("data-placard") ?? null;
  });
  expect(xSeat).toBeTruthy();
  await setDice(x, g.roomId, 5, 6);
  await x.getByRole("button", { name: "Roll dice" }).click();
  await g.board.waitForTimeout(700);
  await g.board.reload();
  await expect(g.board.getByRole("grid", { name: "Game board" })).toBeVisible();
  const token = g.board.locator(`[data-token="${xSeat}"]`);
  const seen: string[] = [];
  for (let i = 0; i < 10; i++) {
    seen.push((await token.getAttribute("data-at")) ?? "");
    await g.board.waitForTimeout(200);
  }
  expect(new Set(seen)).toEqual(new Set(["11"]));
});

test("a burst of auto-played turns is played faster, not skipped, and ends on the same board", async ({ browser }) => {
  const g = await startGame(browser, [
    ["Ana", /Jeepney/],
    ["Ben", /Tricycle/],
    ["Carla", /Bangka/],
  ], { turnTimer: "30" });
  const ref = await referenceBoard(browser, g.board);
  // Ten turns time out in one go.
  await advance(g.board, g.roomId, 10 * 30_000);
  await expect(ref.getByLabel("Game history")).toContainText(/ran out|timed out|auto/i);
  await expectSameBoard(g.board, ref, 20_000);
});

test("the host mutes and unmutes the board, it survives a refresh, and other phones can't change it", async ({ browser }) => {
  const g = await startGame(browser, [
    ["Ana", /Jeepney/],
    ["Ben", /Tricycle/],
  ]);
  const ben = g.phones["Ben"]!;
  await g.board.getByRole("button", { name: "Settings" }).click();
  const onBoard = g.board.getByRole("group", { name: "Game sounds volume" });
  const onPhone = g.host.getByRole("group", { name: "Game sounds volume" });
  await expect(onBoard.locator(".volume-now")).toHaveText("5");
  await tab(g.host, /Options/).click();
  for (let i = 0; i < 5; i++) await onPhone.getByRole("button", { name: /quieter/ }).click();
  await expect(onBoard.locator(".volume-now")).toHaveText("Off");
  await expect(onPhone.locator(".volume-now")).toHaveText("Off");
  await g.board.reload();
  await g.board.getByRole("button", { name: "Settings" }).click();
  await expect(onBoard.locator(".volume-now")).toHaveText("Off");
  await tab(ben, /Options/).click();
  await expect(ben.getByRole("group", { name: "Game sounds volume" })).toHaveCount(0);
  // A tap on the bars goes straight to that level.
  const bars = onPhone.locator(".volume-bars");
  const box = (await bars.boundingBox())!;
  await bars.click({ position: { x: box.width * 0.75, y: box.height / 2 } });
  await expect(onBoard.locator(".volume-now")).toHaveText("8");
  // The board itself can also change it.
  await onBoard.getByRole("button", { name: /louder/ }).click();
  await expect(onPhone.locator(".volume-now")).toHaveText("9");
});

test("phones fit a 320 pixel screen with touch targets of at least 44 pixels", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
  const small = await ctx.newPage();
  await small.goto(joinLink);
  const check = async (p: Page, where: string) => {
    const r = await p.evaluate(() => ({
      scroll: document.documentElement.scrollWidth > innerWidth,
      small: [...document.querySelectorAll("main button, main select, main input:not([type=checkbox]):not([type=radio]), nav button")]
        .filter((e) => (e as HTMLElement).offsetParent !== null)
        .map((e) => ({ t: (e.textContent || e.getAttribute("aria-label") || "").trim(), r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.height < 44 || r.width < 44)
        .map(({ t, r }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`),
      // No button label runs past its own edges.
      cut: [...document.querySelectorAll("main button, nav button")]
        .filter((e) => {
          if ((e as HTMLElement).offsetParent === null) return false;
          const range = document.createRange();
          range.selectNodeContents(e);
          const text = range.getBoundingClientRect();
          const box = e.getBoundingClientRect();
          return text.left < box.left + 2 || text.right > box.right - 2;
        })
        .map((e) => (e.textContent || "").trim()),
    }));
    expect(r, where).toEqual({ scroll: false, small: [], cut: [] });
  };
  await expect(small.getByLabel("Your name")).toBeVisible();
  await check(small, "join screen");
  await small.getByLabel("Your name").fill("Ana");
  await small.getByRole("button", { name: /Jeepney/ }).click();
  await small.getByRole("button", { name: "Join game" }).click();
  await expect(small.getByRole("heading", { name: "Lobby" })).toBeVisible();
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await check(small, "lobby");
  await small.getByLabel("Turn timer").selectOption("0");
  await hostStarts(small, ben);
  await playOrder(board);
  await expect(small.getByLabel("Your cash")).toBeVisible();
  await check(small, "hand");
  for (const t of [/Properties/, /Trade/, /Options/]) {
    await tab(small, t).click();
    await check(small, String(t));
  }
});

test("the app still works with the font files blocked, and asks no other site for fonts", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const foreign: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.hostname !== "localhost") foreign.push(r.url());
  });
  await page.route("**/*.woff2", (r) => r.abort());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Manila Tycoon Exposed" })).toBeVisible();
  await page.getByRole("button", { name: /Start a new game/ }).click();
  await expect(page.getByLabel("Join QR code")).toBeVisible();
  expect(foreign).toEqual([]);
});
