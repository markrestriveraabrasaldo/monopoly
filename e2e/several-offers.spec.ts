import { expect, test, type Page } from "./test";
import { join, openBoard, place, playOrder, setDice, setupRoom, startGame, tab } from "./helpers";

test("four phones: the player on turn chooses between offers, and everyone is told what happened", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const phones: Record<string, Page> = {};
  for (const [name, t] of [["Ana", /Jeepney/], ["Ben", /Tricycle/], ["Carla", /Bangka/], ["Dan", /Kalesa/]] as [string, RegExp][]) phones[name] = await join(browser, joinLink, name, t);
  await phones.Ana!.getByLabel("Turn timer").selectOption("0");
  await startGame(phones.Ana!, phones.Ben!, phones.Carla!, phones.Dan!);
  const [A, B, C, D] = (await playOrder(board)) as [string, string, string, string];
  const [a, b, c, d] = [A, B, C, D].map((n) => phones[n]!) as [Page, Page, Page, Page];
  const errors: string[] = [];
  for (const p of [a, b, c, d, board]) p.on("pageerror", (e) => errors.push(String(e)));
  await setupRoom(board, roomId, { owners: { [place("Tondo")]: A, [place("Sampaloc")]: A, [place("Santa Mesa")]: B, [place("LRT-1 Carriedo")]: C }, cash: { [A]: 8000, [B]: 9000, [C]: 12000, [D]: 9000 } });

  const send = async (p: Page, cash: string, ...places: string[]) => {
    await tab(p, /Trade/).click();
    await p.getByRole("button", { name: `Trade with ${A}` }).click();
    await p.getByLabel("Cash you give").fill(cash);
    for (const x of places) await p.getByLabel("Make an offer").getByRole("button", { name: x, exact: true }).click();
    await p.getByRole("button", { name: "Send offer" }).click();
    await expect(p.getByRole("group", { name: `Offer to ${A}` })).toBeVisible();
  };
  const notice = (p: Page) => p.getByRole("status", { name: "Trade offers for you" });

  // On their own turn nothing pops up: only the number on the Trade tab changes.
  await tab(a, /Properties/).click();
  await send(b, "2511", "Tondo");
  await expect(tab(a, /Trade/)).toContainText("1");
  await send(c, "1522", "Tondo", "LRT-1 Carriedo");
  await send(d, "733", "Sampaloc");
  await expect(tab(a, /Trade/)).toContainText("3");
  await expect(notice(a)).toHaveCount(0);
  await expect(board.locator(".trading-line")).toHaveText(`${B}, ${C} and ${D} are trading with ${A}`);

  // A reload keeps all three.
  await a.reload();
  await expect(tab(a, /Trade/)).toContainText("3");
  await expect(a.getByText("It's your turn!")).toHaveCount(0);
  await tab(a, /Trade/).click();
  await expect(a.getByRole("group")).toHaveCount(3);
  await expect(notice(a)).toHaveCount(0);

  // Counter one, accept another; the third asked for the same place and closes with its reason.
  await a.getByRole("group", { name: `Offer from ${D}` }).getByRole("button", { name: "Counter" }).click();
  await a.getByLabel("Cash you get").fill("944");
  await a.getByRole("button", { name: "Send offer" }).click();
  await expect(d.getByRole("group", { name: `Offer from ${A}` })).toContainText("₱944");
  await a.getByRole("group", { name: `Offer from ${B}` }).getByRole("button", { name: "Accept" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  await expect(c.getByText(`Your offer to ${A} closed.`)).toBeVisible();
  await expect(c.getByRole("region", { name: "Trades" })).toContainText(`${A} no longer has Tondo. You keep LRT-1 Carriedo and ₱1,522.`);
  await expect(d.getByRole("group", { name: `Offer from ${A}` })).toBeVisible();
  await expect(a.getByRole("dialog", { name: "Trade done" })).toContainText("₱2,511");
  await a.getByRole("dialog", { name: "Trade done" }).getByRole("button", { name: "Got it" }).click();

  // Ending the turn leaves the last offer open for the rest of its round, and the next player gets the turn sign on any tab.
  await b.getByRole("dialog", { name: "Trade done" }).getByRole("button", { name: "Got it" }).click();
  await tab(b, /Options/).click();
  await tab(a, /Hand/).click();
  await setDice(a, roomId, 4, 6);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await a.waitForTimeout(1500);
  if (await a.getByRole("button", { name: "Don't buy" }).isVisible()) await a.getByRole("button", { name: "Don't buy" }).click();
  await a.getByRole("button", { name: "End turn" }).click();
  await expect(b.locator(".turn-sign")).toBeVisible();
  // The sign never takes a tap.
  await tab(b, /Hand/).click();
  await expect(tab(b, /Hand/)).toHaveAttribute("aria-current", "true");
  await expect(b.locator(".turn-sign")).toHaveCount(0, { timeout: 5_000 });
  await expect(d.getByRole("region", { name: "Trades" })).toContainText("Open for 3 more turns.");

  const seen = await board.locator("body").innerText();
  for (const n of ["2,511", "1,522", "733", "944"]) expect(seen).not.toContain(n);
  for (const n of ["2,511", "733", "944"]) expect(await c.locator("body").innerText()).not.toContain(n);
  expect(errors).toEqual([]);
});

test("four phones: two waiting players agree on a trade, and it happens on the TV when the turn ends", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const phones: Record<string, Page> = {};
  for (const [name, t] of [["Ana", /Jeepney/], ["Ben", /Tricycle/], ["Carla", /Bangka/], ["Dan", /Kalesa/]] as [string, RegExp][]) phones[name] = await join(browser, joinLink, name, t);
  await startGame(phones.Ana!, phones.Ben!, phones.Carla!, phones.Dan!);
  const [A, B, C, D] = (await playOrder(board)) as [string, string, string, string];
  const [a, b, c, d] = [A, B, C, D].map((n) => phones[n]!) as [Page, Page, Page, Page];
  const errors: string[] = [];
  for (const p of [a, b, c, d, board]) p.on("pageerror", (e) => errors.push(String(e)));
  await setupRoom(board, roomId, { owners: { [place("Sampaloc")]: B, [place("LRT-1 Carriedo")]: D }, cash: { [A]: 9000, [B]: 9000, [D]: 9000 } });

  // It is A's turn. B offers D cash for a station, and D gets the notice while waiting.
  await b.getByRole("button", { name: "Trade with a player" }).click();
  await b.getByRole("button", { name: `Trade with ${D}` }).click();
  await b.getByLabel("Cash you give").fill("2511");
  await b.getByLabel("Make an offer").getByRole("button", { name: "LRT-1 Carriedo", exact: true }).click();
  await b.getByRole("button", { name: "Send offer" }).click();
  await d.getByRole("status", { name: "Trade offers for you" }).getByRole("button", { name: "See offers" }).click();
  await d.getByRole("button", { name: "Accept" }).click();
  await expect(d.getByRole("dialog")).toContainText(`It happens when ${A}'s turn ends, and you can't take it back.`);
  await d.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  for (const [p, other] of [[b, D], [d, B]] as const) await expect(p.getByRole("group", { name: `Agreed with ${other}` })).toContainText(`This happens when ${A}'s turn ends. Watch the TV!`);

  // Nothing has changed hands, the TV says nothing, and A lands on the station and pays D.
  const station = board.locator(`[data-square="${place("LRT-1 Carriedo")}"]`);
  await expect(station).toHaveAttribute("aria-label", new RegExp(`owned by ${D}`));
  await expect(board.locator("[data-moment]")).toHaveCount(0);
  await setDice(a, roomId, 2, 4);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await expect(board.getByLabel("Game history")).toContainText(`${D} got it for LRT-1 Carriedo`);
  // A reload keeps the agreed trade.
  await d.reload();
  await tab(d, /Trade/).click();
  await expect(d.getByRole("group", { name: `Agreed with ${B}` })).toBeVisible();

  await a.getByRole("button", { name: "End turn" }).click();
  const scene = board.locator("[data-moment='trade']");
  await expect(scene).toContainText("Between turns");
  await expect(scene).toContainText(`${B} gave cash · ${D} gave LRT-1 Carriedo`);
  // B is next, and can't roll until the TV is done.
  await tab(b, /Hand/).click();
  await expect(b.getByText("Watch the board! Then it's your turn.")).toBeVisible();
  await expect(b.getByRole("button", { name: "Roll dice" })).toHaveCount(0);
  await expect(b.getByRole("dialog", { name: "Trade done" })).toContainText("2,511", { timeout: 10_000 });
  await b.getByRole("dialog", { name: "Trade done" }).getByRole("button", { name: "Got it" }).click();
  await expect(b.getByRole("button", { name: "Roll dice" })).toBeVisible();
  await expect(b.getByLabel("Your cash")).toHaveText("₱6,489");
  await expect(station).toHaveAttribute("aria-label", new RegExp(`owned by ${B}`));
  for (const p of [board, a, c]) expect(await p.locator("body").innerText()).not.toContain("2,511");
  expect(errors).toEqual([]);
});
