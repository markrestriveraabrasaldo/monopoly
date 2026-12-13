import { expect, test } from "@playwright/test";
import { join, openBoard, phone, playOrder } from "./helpers";

test("a player on a new phone rescans the board and the host lets them back in", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await ana.getByRole("button", { name: /Start game/ }).click();
  await playOrder(board);
  await expect(ben.getByLabel("Your cash")).toHaveText("₱15,000");
  await expect(board.getByLabel("Rejoin QR code")).toBeVisible();

  // Ben's phone is gone, along with its saved seat.
  await ben.context().close();
  await expect(board.getByLabel("Players")).toContainText("offline");

  const newPhone = await phone(browser, joinLink);
  await expect(newPhone.getByText("This game has already started.")).toBeVisible();
  await expect(newPhone.getByRole("button", { name: "I'm Ana" })).toHaveCount(0);
  await newPhone.getByRole("button", { name: "I'm Ben" }).click();
  await expect(newPhone.getByRole("status")).toContainText("Waiting for the host");

  await expect(ana.getByRole("dialog")).toContainText("Ben wants to rejoin");
  await ana.getByRole("button", { name: "Allow" }).click();
  await expect(ana.getByRole("dialog")).toHaveCount(0);

  await expect(newPhone.getByLabel("Your cash")).toHaveText("₱15,000");
  await expect(board.getByLabel("Players")).not.toContainText("offline");
  // The new phone keeps the seat across a reload.
  await newPhone.reload();
  await expect(newPhone.getByLabel("Your cash")).toHaveText("₱15,000");
});
