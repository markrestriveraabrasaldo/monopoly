import { expect, test } from "./test";
import type { Page } from "@playwright/test";
import { join, openBoard, place, playOrder, setDice, setupRoom, startGame, tab } from "./helpers";

const SIZES = [[960, 540], [1024, 576], [1024, 768], [1280, 720], [1366, 768], [1920, 1080], [3840, 2160]] as const;
const TOKENS = [/Jeepney/, /Tricycle/, /Bangka/, /Kalesa/, /Pedicab/, /Bus/, /Taxi/, /Habal/];
const NAMES = ["Maximiliano Wow", "Wilhelmina Gome", "Carla", "Dodong", "Ella", "Wee", "Gabo", "Hana"];

/** Words of the middle of the board that are cut by their own box or lie over the next part. */
const cut = (board: Page) =>
  board.evaluate(() => {
    const bad: string[] = [];
    const sign = document.querySelector(".landed")!.getBoundingClientRect();
    for (const q of [".landed-name", ".landed-owner", ".landed-amount"]) {
      const el = document.querySelector(q);
      if (!el) bad.push(`${q} is missing`);
      else if (el.getBoundingClientRect().bottom > sign.bottom + 1) bad.push(`${q} is cut`);
    }
    const parts = [".stage-row", ".card-face", ".payment-ribbon"].map((q) => document.querySelector(q)!.getBoundingClientRect());
    for (let i = 1; i < parts.length; i++) if (parts[i]!.top < parts[i - 1]!.bottom - 6) bad.push(`part ${i} covers the one above`);
    const frame = document.querySelector(".center-panel")!.getBoundingClientRect();
    if (parts[2]!.bottom > frame.bottom + 8) bad.push("the yellow line leaves the middle");
    return bad;
  });

test("a birthday and a crowded train: every screen size shows all of it, and the money is right", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const phones: Page[] = [];
  for (let i = 0; i < 8; i++) phones.push(await join(browser, joinLink, NAMES[i]!, TOKENS[i]!));
  await startGame(phones[0]!, ...phones.slice(1));
  const order = (await playOrder(board)).map((n) => NAMES.indexOf(n));
  const ana = phones[order[0]!]!;
  const ben = phones[order[1]!]!;
  const anaName = NAMES[order[0]!]!;
  const benName = NAMES[order[1]!]!;

  // Tsismis is 3 squares from the start, and 1 and 2 is no double.
  await setupRoom(board, roomId, { nextCard: "t13", cash: { [benName]: 200 }, owners: { [place("Tondo")]: benName } });
  await ana.setViewportSize({ width: 320, height: 568 });
  await setDice(ana, roomId, 1, 2);
  await ana.getByRole("button", { name: "Roll dice" }).click();
  const card = ana.getByRole("group", { name: "You drew Tsismis" });
  await expect(card).toContainText("₱500 from each player");
  await expect(card).toContainText(`${benName} still owes you ₱500`);
  expect(await card.locator(".drawn-text").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  expect(await card.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await expect(board.locator("[data-payment]")).toContainText(`${anaName} gets ₱500 each from 6 players`);
  // Ben raises it while it is still Ana's turn.
  await expect(ben.getByText(new RegExp(`You owe ₱500 to ${anaName}`)).first()).toBeVisible();
  await tab(ben, /Properties/).click();
  await ben.getByRole("button", { name: /Tondo/ }).first().click();
  await ben.getByRole("button", { name: /Mortgage/ }).first().click();
  await ben.getByRole("alertdialog").or(ben.getByRole("dialog")).getByRole("button", { name: /Mortgage/ }).last().click();
  await expect(board.getByLabel("Game history")).toContainText("paid the ₱500 they owed");

  // The next player rides the crowded train: Suerte is 8 squares from the start.
  await ana.getByRole("button", { name: "End turn" }).click();
  const owner = anaName;
  await setupRoom(board, roomId, { nextCard: "s15", cash: { [benName]: 9000 }, owners: { [place("LRT-2 Recto")]: owner, [place("PNR Tutuban")]: owner } });
  await setDice(ben, roomId, 3, 5);
  await tab(ben, /Hand/).click();
  await ben.setViewportSize({ width: 320, height: 568 });
  await ben.getByRole("button", { name: "Roll dice" }).click();
  await expect(ben.getByRole("group", { name: "You drew Suerte" })).toContainText(`₱1,000 double rent`);
  await expect(ben.locator(".news-pop", { hasText: "You paid rent" })).toHaveCount(0);
  await expect(board.locator("[data-landed]")).toContainText("Double rent");
  await expect(board.locator("[data-payment]")).toContainText(`${benName} pays ${owner} ₱1,000`);
  for (const [width, height] of SIZES) {
    await board.setViewportSize({ width, height });
    expect(await cut(board), `${width}x${height}`).toEqual([]);
  }
});
