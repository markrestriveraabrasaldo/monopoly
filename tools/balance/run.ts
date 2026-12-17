import { parseArgs } from "node:util";
import { GROUPS, playGame, summarise, type Report } from "./sim.ts";

/**
 * pnpm --filter @mte/balance sim --games 2000 --players 4 --limit 90 --turn 45 --trade 0.5 --auctions off
 * Prints how often each colour wins when its owner was the first to complete any colour, and how long games last.
 */
const { values: v } = parseArgs({
  options: {
    games: { type: "string", default: "2000" },
    players: { type: "string", default: "4" },
    limit: { type: "string", default: "90" },
    turn: { type: "string", default: "45" },
    trade: { type: "string", default: "0.5" },
    auctions: { type: "string", default: "on" },
    seed: { type: "string", default: "1" },
  },
});
/* eslint-disable no-console -- this command's whole job is to print its results */
const reports: Report[] = [];
for (let i = 0; i < Number(v.games); i++) {
  reports.push(playGame({ players: Number(v.players), limit: Number(v.limit), turnSeconds: Number(v.turn), trade: Number(v.trade), auctions: v.auctions !== "off", seed: Number(v.seed) * 1_000_000 + i }));
}
const sum = summarise(reports);
const pct = (x: number | null) => (x === null ? "-" : `${(x * 100).toFixed(1)}%`);
console.log(`${reports.length} games. Even chance for each player: ${pct(1 / Number(v.players))}`);
console.log(`Turns in the middle game: ${sum.medianTurns}. Games with a bankruptcy: ${pct(sum.withBankruptcy)}. Doubles: ${pct(sum.doubles)}`);
console.log(`Auctions a game: ${sum.auctionsPerGame.toFixed(1)}, sold for ${pct(sum.soldFor)} of the price in the middle. First whole colour on turn ${sum.medianFirstSet ?? "-"}`);
console.log(`Wins by turn order: ${sum.winsByOrder.map(pct).join(", ")}`);
console.table(GROUPS.map((g) => ({ group: g, "wins when first": pct(sum.winWhenFirst[g] ?? null), "times first": sum.timesFirst[g] ?? 0, "wins when held": pct(sum.winWhenHeld[g] ?? null) })));
