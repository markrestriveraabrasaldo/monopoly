import { expect, test } from "@playwright/test";
import { join, openBoard } from "./helpers";

test("the host sets a YouTube playlist from the lobby; only the host sees the field; the board shows Now playing", async ({ browser }) => {
  const { board, joinLink } = await openBoard(browser);
  const ana = await join(browser, joinLink, "Ana", /Jeepney/);
  const ben = await join(browser, joinLink, "Ben", /Tricycle/);
  await expect(board.getByRole("button", { name: "Music on" })).toBeVisible();
  await expect(ben.getByLabel("YouTube playlist link")).toHaveCount(0);

  await ana.getByLabel("YouTube playlist link").fill("https://www.youtube.com/@somechannel");
  await ana.getByRole("button", { name: "Play on the board" }).click();
  await expect(ana.getByRole("alert")).toContainText("No YouTube playlist or song found");

  await ana.getByLabel("YouTube playlist link").fill("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
  await ana.getByRole("button", { name: "Play on the board" }).click();
  await expect(ana.getByText("The board is playing your YouTube playlist.")).toBeVisible();
  await expect(board.getByRole("region", { name: "Now playing" })).toContainText("Marikina Medley");

  await board.getByRole("button", { name: "Music on" }).click();
  await expect(ana.getByRole("group", { name: "Music volume" }).locator(".volume-now")).toHaveText("Off");
  await expect(board.getByRole("region", { name: "Now playing" })).toContainText("Music is off");
  await expect(ana.getByLabel("Now playing on the board")).toContainText("Music is off");
});
