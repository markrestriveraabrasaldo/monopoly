import { expect, test } from "@playwright/test";
import { join } from "node:path";
// @ts-expect-error: a plain JavaScript build script
import { findSecrets } from "../scripts/check-secrets.mjs";
import { join as joinRoom, openBoard, startGame, tab } from "./helpers";

test("the host plays the tutorial: the board spotlights and captions, phones follow, Taglish, and Start game ends it", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  await board.setViewportSize({ width: 1920, height: 1080 });
  const host = await joinRoom(browser, joinLink, "Ana", /Jeepney/);
  const other = await joinRoom(browser, joinLink, "Ben", /Tricycle/);
  await expect(other.getByText("The host controls the tutorial.")).toBeVisible();
  await expect(other.getByRole("button", { name: "Play tutorial" })).toHaveCount(0);

  await host.getByRole("button", { name: "Play tutorial" }).click();
  await expect(board.locator("[data-tutorial]")).toHaveCount(0);
  await host.getByRole("button", { name: "English" }).click();
  const caption = board.locator(".tutorial-caption");
  await expect(caption).toContainText("Welcome to Manila Tycoon Exposed!");
  await expect(board.locator("[data-lit]")).toHaveCount(1);
  await expect(other.getByText("Now playing chapter 1 of 8: The goal")).toBeVisible();

  // The phone chapter: the board draws the phone; the phones show the tabs.
  await host.getByRole("button", { name: "Next chapter" }).click();
  await expect(caption).toContainText("You roll, buy, and trade on your phone.");
  await expect(board.locator("[data-tutorial-phone]")).toBeVisible();
  await expect(other.getByRole("navigation", { name: "Phone sections in the tutorial" })).toBeVisible();

  await host.getByLabel("Language").selectOption("tl");
  await expect(caption).toContainText("Sa phone mo ka magro-roll, bibili, at makikipag-trade.");

  await host.getByRole("button", { name: "Pause" }).click();
  await expect(caption).toContainText("Naka-pause muna ang tutorial");
  await host.getByRole("button", { name: "Resume" }).click();
  await expect(caption).not.toContainText("Naka-pause");

  // Start game asks first while the tutorial is on, also when it is paused.
  await host.getByRole("button", { name: "Pause" }).click();
  await host.getByRole("button", { name: /Start game \(/ }).click();
  const ask = host.getByRole("dialog", { name: "Stop the tutorial and start the game?" });
  await ask.getByRole("button", { name: "Keep watching" }).click();
  await expect(ask).toHaveCount(0);
  await expect(board.locator("[data-tutorial]")).toHaveCount(1);
  await host.getByRole("button", { name: /Start game \(/ }).click();
  await ask.getByRole("button", { name: "Start game" }).click();
  await expect(board.locator("[data-tutorial]")).toHaveCount(0);
});

test("help on every phone starts in the language the host picked, also after a reload, and a player can switch", async ({ browser }) => {
  const { joinLink } = await openBoard(browser);
  const host = await joinRoom(browser, joinLink, "Ana", /Jeepney/);
  const other = await joinRoom(browser, joinLink, "Ben", /Tricycle/);
  await host.getByRole("button", { name: "Play tutorial" }).click();
  await host.getByRole("button", { name: "English" }).click();
  await expect(other.getByText(/Now playing chapter 1/)).toBeVisible();
  await host.getByRole("button", { name: "Stop" }).click();
  await expect(host.getByRole("button", { name: "Play tutorial" })).toBeVisible();
  await startGame(host, other);
  await other.reload();
  await tab(other, /Options/).click();
  await other.getByRole("button", { name: /How does this work/ }).click();
  await expect(other.getByRole("button", { name: /^Mortgage/ })).toBeVisible();
  await other.getByRole("radio", { name: "Taglish" }).click();
  await expect(other.getByRole("button", { name: /^Sangla/ })).toBeVisible();
  await tab(host, /Options/).click();
  await host.getByRole("button", { name: /How does this work/ }).click();
  await expect(host.getByRole("button", { name: /^Mortgage/ })).toBeVisible();
});

test("the built web app never names the voice service's address or key", () => {
  expect(findSecrets(join(process.cwd(), "apps/web/dist"))).toEqual([]);
});
