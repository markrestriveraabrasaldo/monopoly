import { expect, test, type Page } from "@playwright/test";
import { advance, join, openBoard, place, playOrder, setDice, setupRoom, startGameAsSet } from "./helpers";

async function four(browser: import("@playwright/test").Browser) {
  const { board, joinLink, roomId } = await openBoard(browser);
  const phones: Record<string, Page> = {
    Ana: await join(browser, joinLink, "Ana", /Jeepney/),
    Ben: await join(browser, joinLink, "Ben", /Tricycle/),
    Carla: await join(browser, joinLink, "Carla", /Bangka/),
    Dodong: await join(browser, joinLink, "Dodong", /Kalesa/),
  };
  await phones.Ana!.getByLabel("Turn timer").selectOption("0");
  await expect(phones.Ben!.getByText("When a player doesn't buy a place, everyone can bid for it.")).toBeVisible();
  await startGameAsSet(phones.Ana!, phones.Ben!, phones.Carla!, phones.Dodong!);
  const order = await playOrder(board);
  return { board, roomId, order, p: order.map((n) => phones[n]!) };
}
const auction = (p: Page) => p.getByRole("region", { name: "Auction", exact: true });

test("a place nobody buys: two bid, the others pass, the winner pays and owns it, and the TV never shows cash", async ({ browser }) => {
  const { board, roomId, order, p } = await four(browser);
  const [a, b, c, d] = p as [Page, Page, Page, Page];
  await b.setViewportSize({ width: 320, height: 568 });
  await setDice(a, roomId, 5, 6);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await expect(a.getByLabel("What you can do now")).toContainText("If you don't, everyone can bid for it, you too.");
  await a.getByRole("button", { name: "Don't buy" }).click();

  const tv = board.getByRole("region", { name: "Auction: Sampaloc" });
  await expect(tv).toContainText(`${order[0]} didn't buy it, so anyone can bid.`);
  await expect(tv).toContainText("Bid on your phone. Highest bid wins!");
  // On every tab, also on a small phone.
  await b.getByRole("navigation", { name: "Phone sections" }).getByRole("button", { name: /Options/ }).click();
  for (const x of p) await expect(auction(x)).toContainText("Sampaloc");
  expect(await b.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  await auction(b).getByRole("button", { name: /Bid ₱100/ }).first().click();
  await expect(auction(c)).toContainText(`${order[1]} has the highest bid`);
  await auction(c).getByRole("button", { name: "Bid ₱600" }).click();
  await expect(auction(b)).toContainText(`${order[2]} has the highest bid. Bid more to win it!`);
  await expect(tv).toContainText("₱600");
  await expect(board.locator("body")).not.toContainText("15,000");
  for (const x of [a, b, d]) await auction(x).getByRole("button", { name: "I'm out" }).click();

  await expect(board.getByRole("status", { name: "The auction is over" })).toContainText(`${order[2]}won Sampaloc for₱600`);
  await expect(board.locator(`[data-square="${place("Sampaloc")}"]`)).toHaveAttribute("aria-label", `Sampaloc, owned by ${order[2]}, rent ₱70`);
  await expect(c.getByText("You won the auction!")).toBeVisible();
  await expect(c.getByLabel("Your cash")).toHaveText("₱14,400");
  await expect(board.getByLabel("Game history")).toContainText(`${order[2]} won the auction for Sampaloc: ₱600`);
  await expect(board.locator("body")).not.toContainText("14,400");
  // The turn goes on where it was.
  await a.getByRole("button", { name: "End turn" }).click();
  await expect(board.locator("[data-turn-banner]")).toContainText(`${order[1]}'s turn`);
});

test("nobody bids, a phone comes back in the middle, and a bankruptcy to the bank auctions what is left", async ({ browser }) => {
  const { board, roomId, order, p } = await four(browser);
  const [a, b, c, d] = p as [Page, Page, Page, Page];
  await setDice(a, roomId, 5, 6);
  await a.getByRole("button", { name: "Roll dice" }).click();
  await a.getByRole("button", { name: "Don't buy" }).click();
  await expect(auction(c)).toBeVisible();
  await c.reload();
  await expect(auction(c)).toContainText("Be the first to bid");
  await advance(board, roomId, 15_000);
  await expect(board.getByRole("status", { name: "The auction is over" })).toContainText("Nobody wanted Sampaloc, so it stays with the bank.");
  await expect(auction(c)).toHaveCount(0);
  await a.getByRole("button", { name: "End turn" }).click();

  // The next player owes a tax they can't pay.
  await setupRoom(board, roomId, { cash: { [order[1]!]: 100 }, owners: { [place("Tondo")]: order[1]!, [place("Paco")]: order[1]!, [place("Cubao")]: order[1]! } });
  await setDice(b, roomId, 2, 3);
  await b.getByRole("button", { name: "Roll dice" }).click();
  await b.getByRole("navigation", { name: "Phone sections" }).getByRole("button", { name: /Options/ }).click();
  await b.getByRole("button", { name: "Declare bankruptcy" }).click();
  await b.getByRole("dialog").getByRole("button", { name: "Declare bankruptcy" }).click();
  await expect(auction(c)).toContainText("1 of 3");
  await expect(board.getByRole("region", { name: "Auction: Tondo" })).toContainText("3 places are up for auction");
  const host = [a, c, d].find((x) => x === p[order.indexOf("Ana")]);
  // Only the host can skip; Ana hosts unless Ana is the one who went out.
  if (host) {
    await auction(host).getByRole("button", { name: /Skip the rest/ }).click();
    await host.getByRole("dialog").getByRole("button", { name: "Skip the rest" }).click();
    await expect(auction(c).getByText("1 of 3")).toHaveCount(0);
  }
  for (let i = 0; i < 3 && (await auction(c).count()); i++) {
    await advance(board, roomId, 15_000);
    await c.waitForTimeout(500);
  }
  await expect(auction(c)).toHaveCount(0);
  await expect(board.locator("[data-turn-banner]")).toContainText(`${order[2]}'s turn`);
});
