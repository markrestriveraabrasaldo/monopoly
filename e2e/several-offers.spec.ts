import { expect, test, type Page } from "@playwright/test";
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

  // The notice comes to whatever tab the player is on.
  await tab(a, /Properties/).click();
  await send(b, "2511", "Tondo");
  await expect(notice(a)).toContainText(`${B} wants to trade with you.`);
  await send(c, "1522", "Tondo", "LRT-1 Carriedo");
  await send(d, "733", "Sampaloc");
  await expect(notice(a)).toContainText("3 offers for you!");
  await expect(board.locator(".trading-line")).toHaveText(`${B}, ${C} and ${D} are trading with ${A}`);

  // A reload keeps all three.
  await a.reload();
  await expect(notice(a)).toContainText("3 offers for you!");
  await expect(a.getByText("It's your turn!")).toHaveCount(0);
  await notice(a).getByRole("button", { name: "See offers" }).click();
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

  // Ending the turn closes what is left, and the next player gets the turn sign on any tab.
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
  await expect(d.getByRole("region", { name: "Trades" })).toContainText("The turn ended before it was answered.");

  const seen = await board.locator("body").innerText();
  for (const n of ["2,511", "1,522", "733", "944"]) expect(seen).not.toContain(n);
  for (const n of ["2,511", "733", "944"]) expect(await c.locator("body").innerText()).not.toContain(n);
  expect(errors).toEqual([]);
});
