import { expect, test, type Page } from "./test";
import { join, openBoard, place, playOrder, setDice, setupRoom, startGame, tab } from "./helpers";

test("a waiting player plans a mortgage and houses, and the TV shows them when the turn ends", async ({ browser }) => {
  const { board, joinLink, roomId } = await openBoard(browser);
  const phones: Record<string, Page> = {};
  for (const [name, t] of [["Ana", /Jeepney/], ["Ben", /Tricycle/], ["Carla", /Bangka/]] as [string, RegExp][]) phones[name] = await join(browser, joinLink, name, t);
  await phones.Ana!.getByLabel("Turn timer").selectOption("0");
  await startGame(phones.Ana!, phones.Ben!, phones.Carla!);
  const [A, B, C] = (await playOrder(board)) as [string, string, string];
  const [a, b, c] = [A, B, C].map((n) => phones[n]!) as [Page, Page, Page];
  const errors: string[] = [];
  for (const p of [a, b, c, board]) p.on("pageerror", (e) => errors.push(String(e)));
  const sky = ["Sampaloc", "Santa Mesa", "Quiapo"].map(place);
  await setupRoom(board, roomId, { owners: { ...Object.fromEntries(sky.map((s) => [s, B])), [place("LRT-2 Recto")]: B, [place("Paco")]: C, [place("Tondo")]: C }, cash: { [A]: 9000, [B]: 8317, [C]: 9000 } });

  const plan = async (p: Page, where: string, button: RegExp) => {
    const open = p.locator(".open-place");
    if (!(await open.filter({ hasText: where }).count())) await p.locator(".sign-card", { hasText: where }).first().click();
    await open.getByRole("button", { name: button }).click();
    await expect(p.getByRole("dialog")).toContainText(`when ${A}'s turn ends.`);
    await p.getByRole("dialog").getByRole("button", { name: "Plan it" }).click();
    await expect(p.getByRole("dialog")).toHaveCount(0);
  };
  await tab(b, /Properties/).click();
  await plan(b, "LRT-2 Recto", /^Mortgage/);
  await plan(b, "Quiapo", /^Build a house/);
  await plan(b, "Santa Mesa", /^Build a house/);
  const list = b.locator(".plan-card");
  await expect(list.locator("li")).toHaveCount(3);
  await expect(list).toContainText("You will have ₱7,817");

  // Taking one back takes only that one, and a reload keeps the rest.
  await list.locator("li", { hasText: "Santa Mesa" }).getByRole("button", { name: /Take back/ }).click();
  await expect(list.locator("li")).toHaveCount(2);
  await b.reload();
  await tab(b, /Properties/).click();
  await expect(list.locator("li")).toHaveCount(2);

  // C plans what the rules will not allow by the time the turn ends.
  await tab(c, /Properties/).click();
  await plan(c, "Paco", /^Mortgage/);
  await setupRoom(board, roomId, { owners: { [place("Paco")]: A } });

  // Nothing happens yet, and nobody else is told.
  const quiapo = board.locator(`[data-square="${place("Quiapo")}"]`);
  await expect(quiapo).toHaveAttribute("aria-label", /rent ₱160/);
  await expect(board.locator("[data-moment]")).toHaveCount(0);
  expect(await a.locator("body").innerText()).not.toContain("planned");

  await setDice(a, roomId, 4, 6);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await a.getByRole("button", { name: "End turn" }).click();
  const scene = board.locator("[data-moment='moves']");
  await expect(scene).toContainText("Between turns");
  await expect(scene).toContainText(`${B} mortgaged LRT-2 Recto and built a house on Quiapo`);
  // B is next, and can't roll until the TV is done.
  await tab(b, /Hand/).click();
  await expect(b.getByText("Watch the board! Then it's your turn.")).toBeVisible();
  await expect(b.getByRole("button", { name: "Roll dice" })).toHaveCount(0);
  await expect(b.getByRole("button", { name: "Roll dice" })).toBeVisible({ timeout: 12_000 });
  await expect(b.getByLabel("Your cash")).toHaveText("₱8,567");
  await expect(quiapo).toHaveAttribute("aria-label", /rent ₱400/);
  // C reads why theirs didn't happen; no one else does.
  await expect(c.locator("body")).toContainText("You no longer own Paco, so nothing changed.");
  for (const p of [board, a]) expect(await p.locator("body").innerText()).not.toMatch(/8,567|8,317/);
  expect(errors).toEqual([]);
});
