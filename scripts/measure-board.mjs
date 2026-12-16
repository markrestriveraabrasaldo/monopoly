/* global fetch, setTimeout */
// Measures how hard the browser works to draw the board, in percent of one processor core, with software drawing.
// The board runs in a browser of its own, so phones cost nothing here. Local only: start `pnpm dev:test` first.
// Usage: node scripts/measure-board.mjs [http://localhost:8790] [players: 4,8]
import { execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:8790";
const sizes = (process.argv[3] ?? "4,8").split(",").map(Number);
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw new Error("Only a local test server can be measured.");

const VEHICLES = ["Jeepney", "Tricycle", "Bangka", "Kalesa", "Pedicab", "Provincial Bus", "Taxi", "Habal-habal"];
const NAMES = ["Ana", "Ben", "Carla", "Dan", "Ella", "Fe", "Gio", "Hana"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Processor seconds used so far by a process and everything under it. */
function cpuSeconds(root) {
  const rows = execSync("ps -axo pid=,ppid=,time=").toString().trim().split("\n").map((l) => l.trim().split(/\s+/));
  const ids = new Set([String(root)]);
  for (let i = 0; i < 4; i++) for (const r of rows) if (ids.has(r[1])) ids.add(r[0]);
  return rows.filter((r) => ids.has(r[0])).reduce((t, r) => t + r[2].split(":").reduce((a, b) => a * 60 + Number(b), 0), 0);
}

async function measure(players) {
  const phonesBrowser = await chromium.launch();
  const first = await phonesBrowser.newContext();
  const opener = await first.newPage();
  await opener.goto(base);
  await opener.getByRole("button", { name: /Start a new game/ }).click();
  const link = (await opener.getByLabel("Join QR code").getAttribute("data-qr-text")).replace(/^https?:\/\/[^/]+/, base);
  const room = link.split("/#/join/")[1].split("/")[0];
  const hook = async (what, body) => {
    const r = await fetch(`${base}/api/test/rooms/${room}/${what}`, { method: "POST", body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${what}: ${r.status}. Is this the test server (pnpm dev:test)?`);
  };

  const phones = {};
  for (let i = 0; i < players; i++) {
    const p = await (await phonesBrowser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await p.goto(link);
    await p.getByLabel("Your name").fill(NAMES[i]);
    await p.getByRole("button", { name: VEHICLES[i] }).click();
    await p.getByRole("button", { name: "Join game" }).click();
    await p.getByRole("heading", { name: "Lobby" }).waitFor();
    phones[NAMES[i]] = p;
  }
  const host = phones[NAMES[0]];
  await host.getByLabel("Turn timer").selectOption("0");
  const state = await first.storageState();
  const url = opener.url();
  await opener.close();

  const server = await chromium.launchServer();
  const boardBrowser = await chromium.connect(server.wsEndpoint());
  const board = await (await boardBrowser.newContext({ viewport: { width: 1920, height: 1080 }, storageState: state })).newPage();
  await board.goto(url);
  const results = {};
  const during = async (name, ms, start) => {
    const a = cpuSeconds(server.process().pid);
    const t = Date.now();
    await start?.();
    await sleep(Math.max(0, ms - (Date.now() - t)));
    results[name] = `${Math.round(((cpuSeconds(server.process().pid) - a) / ((Date.now() - t) / 1000)) * 100)}%`;
  };

  await host.getByRole("button", { name: /Start game/ }).click();
  // Distinct totals, so there is never a tie.
  for (const [i, p] of Object.values(phones).entries()) {
    const total = 12 - i;
    await hook("dice", { faces: [Math.min(6, total - 1), total - Math.min(6, total - 1)] });
    await p.getByRole("button", { name: "Roll", exact: true }).click();
    await p.getByRole("button", { name: "Roll", exact: true }).waitFor({ state: "detached" });
  }
  for (const p of Object.values(phones)) await p.getByRole("button", { name: "Let's play" }).click();
  await sleep(2500);

  const tab = (p, name) => p.getByRole("navigation", { name: "Phone sections" }).getByRole("button", { name }).click();
  const roll = async (p) => {
    const b = p.getByRole("button", { name: /^Roll/ }).first();
    await b.click({ timeout: 5000 }).catch(async () => {
      throw new Error(`Could not roll. The phone says: ${await p.getByLabel("Your hand").innerText()}`);
    });
  };
  const endTurn = async (p) => {
    const no = p.getByRole("button", { name: "Don't buy" });
    if (await no.isVisible()) await no.click();
    await p.getByRole("button", { name: "End turn" }).click();
    await sleep(2500);
  };
  const [a, b, c] = NAMES;

  await during("waiting", 5000);
  await hook("dice", { faces: [5, 6] });
  await during("roll and walk", 4500, () => roll(phones[a]));
  await endTurn(phones[a]);
  await hook("setup", { owners: { 4: a, 7: a, 22: c, 1: c, 6: a }, levels: { 4: 3, 7: 3 } });
  await hook("dice", { faces: [3, 4] });
  await during("roll and rent", 5500, () => roll(phones[b]));
  await endTurn(phones[b]);
  await tab(phones[c], "Trade");
  await phones[c].getByRole("button", { name: `Trade with ${a}` }).click();
  await phones[c].getByLabel("Make an offer").getByLabel("Pasay").check();
  await phones[c].getByLabel("Make an offer").getByLabel("LRT-1 Carriedo").check();
  await phones[c].getByLabel("Cash you give").fill("500");
  await phones[c].getByRole("button", { name: "Send offer" }).click();
  await tab(phones[a], /Trade/);
  await phones[a].getByRole("group", { name: `Offer from ${c}` }).getByRole("button", { name: "Accept" }).click();
  await during("trade", 5000, () => phones[a].getByRole("dialog").getByRole("button", { name: "Accept" }).click());
  await hook("setup", { cash: { [c]: 50 } });
  await hook("dice", { faces: [3, 4] });
  for (const p of [phones[a], phones[c]]) if (await p.getByRole("button", { name: "Got it" }).isVisible()) await p.getByRole("button", { name: "Got it" }).click();
  await tab(phones[c], "Hand");
  await roll(phones[c]);
  await sleep(4500);
  await tab(phones[c], "Options");
  await phones[c].getByRole("button", { name: "Declare bankruptcy" }).click();
  await during("bankruptcy", 9000, () => phones[c].getByRole("dialog").getByRole("button", { name: "Declare bankruptcy" }).click());
  // Time runs out, the last turn is played, and the celebration starts.
  const d = phones[NAMES[3]];
  await sleep(2000);

  await hook("advance", { ms: 90 * 60_000 });
  await hook("dice", { faces: [2, 4] });
  await roll(d);
  await sleep(3500);
  await d.getByRole("button", { name: "Don't buy" }).click().catch(() => {});
  await during("celebration", 13500, () => d.getByRole("button", { name: "End turn" }).click());
  await boardBrowser.close();
  await server.close();
  await phonesBrowser.close();
  return results;
}

const table = {};
for (const n of sizes) table[`${n} players`] = await measure(n);
// eslint-disable-next-line no-console
console.table(table);
