import { rollForOrder } from "@mte/engine";
import { describe, expect, it } from "vitest";
import { secureRandom } from "../src/crypto";

/**
 * The dice as a room rolls them: the game's own roll code on the server's own random source. The limits are six
 * standard deviations wide, so fair dice fail about once in many millions of runs.
 */
describe("the dice are fair", () => {
  const ROLLS = 240_000;
  const pairs = Array.from({ length: 6 }, () => [0, 0, 0, 0, 0, 0]);
  const seats = Array.from({ length: 8 }, (_, i) => `p${i}`);
  for (let n = 0; n < ROLLS; n += 8) for (const r of rollForOrder(seats, secureRandom).rolls.slice(0, 8)) pairs[r.dice[0] - 1]![r.dice[1] - 1]!++;
  const near = (got: number, p: number, what: string) => expect(Math.abs(got - ROLLS * p), what).toBeLessThan(6 * Math.sqrt(ROLLS * p * (1 - p)));

  it("each number comes up one time in six on both dice", () => {
    for (let f = 0; f < 6; f++) {
      near(pairs[f]!.reduce((a, b) => a + b, 0), 1 / 6, `first die ${f + 1}`);
      near(pairs.reduce((t, row) => t + row[f]!, 0), 1 / 6, `second die ${f + 1}`);
    }
  });

  it("doubles come up one time in six", () => {
    near(pairs.reduce((t, row, f) => t + row[f]!, 0), 1 / 6, "doubles");
  });

  it("the second die does not depend on the first: all 36 pairs are equally likely", () => {
    pairs.forEach((row, a) => row.forEach((n, b) => near(n, 1 / 36, `${a + 1} and ${b + 1}`)));
  });
});
