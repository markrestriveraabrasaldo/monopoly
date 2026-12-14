import { expect, test } from "@playwright/test";
import { join } from "node:path";
// @ts-expect-error: a plain JavaScript build script
import { findSecrets } from "../scripts/check-secrets.mjs";
import { join as joinRoom, openBoard } from "./helpers";

test("the host plays the tutorial: the board spotlights and captions, phones follow, Tagalog, and Start game ends it", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });
  const host = await joinRoom(browser, joinLink, "Ana", /Jeepney/);
  const other = await joinRoom(browser, joinLink, "Ben", /Tricycle/);
  await expect(other.getByText("The host controls the tutorial.")).toBeVisible();
  await expect(other.getByRole("button", { name: "Play tutorial" })).toHaveCount(0);

  await host.getByRole("button", { name: "Play tutorial" }).click();
  const caption = board.locator(".tutorial-caption");
  await expect(caption).toContainText("Welcome to Manila Tycoon Exposed!");
  await expect(board.locator("[data-lit]")).toHaveCount(1);
  await expect(other.getByText("Now playing chapter 1 of 8: The goal")).toBeVisible();

  // The phone chapter: the board draws the phone; the phones show the tabs.
  await host.getByRole("button", { name: "Next chapter" }).click();
  await expect(caption).toContainText("Your phone is your hand.");
  await expect(board.locator("[data-tutorial-phone]")).toBeVisible();
  await expect(other.getByRole("navigation", { name: "Phone sections in the tutorial" })).toBeVisible();

  await host.getByLabel("Language").selectOption("tl");
  await expect(caption).toContainText("Ang inyong telepono ang inyong hawak na baraha.");

  await host.getByRole("button", { name: "Pause" }).click();
  await expect(caption).toContainText("Naka-pause ang tutorial");
  await host.getByRole("button", { name: "Resume" }).click();
  await expect(caption).not.toContainText("Naka-pause");

  await host.getByRole("button", { name: /Start game/ }).click();
  await expect(board.locator("[data-tutorial]")).toHaveCount(0);
});

test("the built web app never names the voice service's address or key", () => {
  expect(findSecrets(join(process.cwd(), "apps/web/dist"))).toEqual([]);
});
