import { expect, test } from "./test";
import type { Page } from "@playwright/test";
import { join, openBoard, playOrder, setDice, startGame } from "./helpers";

/** Stands between a page and the server, so a test can make the page's connection go quiet or drop it. */
async function wire(page: Page) {
  const at = { silent: false, refuse: false, opened: 0, acts: [] as string[], drop: () => {} };
  await page.routeWebSocket(/\/ws$/, (ws) => {
    if (at.refuse) return void ws.close();
    at.opened++;
    const server = ws.connectToServer();
    let gone = at.silent;
    at.drop = () => {
      gone = true;
      void ws.close();
      void server.close();
    };
    ws.onMessage((m) => {
      const msg = JSON.parse(String(m)) as { t: string; id?: string };
      if (msg.t === "act") at.acts.push(msg.id!);
      server.send(m);
    });
    server.onMessage((m) => {
      if (!at.silent && !gone) ws.send(m);
    });
  });
  // The page is already connected without the wire: open it again through it.
  await page.reload();
  return at;
}

test("a board whose connection drops at the roll still plays the walk, and lists it", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await startGame(ana, ben);
  const now = (await playOrder(board))[0] === "Ana" ? ana : ben;
  const tv = await wire(board);
  await board.locator("[data-board]").waitFor();
  await setDice(now, roomId, 5, 6);
  tv.refuse = true;
  tv.drop();
  await now.getByRole("button", { name: "Roll dice" }).click();
  await now.getByRole("button", { name: "Buy Sampaloc" }).waitFor();
  expect(await board.getByLabel("Landed on Sampaloc").count()).toBe(0);
  // Every square the board shows the token on, from now on.
  await board.evaluate(() => {
    const seen = ((window as unknown as { walked: string[] }).walked = []) as string[];
    const look = () => {
      for (const t of document.querySelectorAll<HTMLElement>("[data-token]")) {
        const at = `${t.dataset.token}:${t.dataset.at}`;
        if (!seen.includes(at)) seen.push(at);
      }
    };
    look();
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  tv.refuse = false;
  await expect(board.getByLabel("Landed on Sampaloc")).toHaveCount(1, { timeout: 25_000 });
  // 11 steps, not one jump to the end.
  expect(await board.evaluate(() => (window as unknown as { walked: string[] }).walked.length)).toBeGreaterThan(8);
  await expect(board.getByLabel("Game history").getByRole("listitem").filter({ hasText: "rolled 5 and 6" }).first()).toBeVisible();
});

test("a phone whose connection dies at its roll connects again by itself, and the roll counts once", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await startGame(ana, ben);
  const first = (await playOrder(board))[0]!;
  const now = first === "Ana" ? ana : ben;
  const line = await wire(now);
  const roll = now.getByRole("button", { name: "Roll dice" });
  await roll.waitFor();
  await setDice(now, roomId, 5, 6, 1, 1);
  const before = line.opened;
  line.silent = true;
  await roll.click();
  await board.getByLabel("Landed on Sampaloc").waitFor({ timeout: 15_000 });
  line.silent = false;
  // Nobody touches the phone.
  await now.getByRole("button", { name: "Buy Sampaloc" }).waitFor({ timeout: 10_000 });
  expect(line.opened).toBe(before + 1);
  expect(new Set(line.acts).size).toBe(1);
  await expect(board.getByLabel("Landed on Sampaloc")).toHaveCount(1);
  // Not the roll for who goes first, which can be 1 and 1 by chance.
  await expect(board.getByLabel("Game history").getByRole("listitem").filter({ hasText: /rolled 1 and 1(?! for the first turn)/ })).toHaveCount(0);
});
