import { describe, expect, it } from "vitest";
import { squareBox, tokenLane, tokenSpot } from "../src/board/geometry";

const ASPECT = 90 / 140;
const inside = (inner: { x: number; y: number; w: number; h: number }, outer: { x: number; y: number; w: number; h: number }) =>
  inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9 && inner.x + inner.w <= outer.x + outer.w + 1e-9 && inner.y + inner.h <= outer.y + outer.h + 1e-9;

describe("token placement", () => {
  it("every square's token lane sits inside the square, along the edge away from the name", () => {
    for (let i = 0; i < 36; i++) {
      const b = squareBox(i);
      const lane = tokenLane(i);
      expect(inside(lane, b), `square ${i}`).toBe(true);
      // A strip, not the whole square: the name and price keep at least two thirds of it.
      expect(lane.h / b.h, `square ${i}`).toBeLessThanOrEqual(0.3);
    }
  });

  it("one to eight tokens on a square all stay inside its lane", () => {
    for (let i = 0; i < 36; i++)
      for (let n = 1; n <= 8; n++)
        for (let k = 0; k < n; k++) {
          const s = tokenSpot(i, k, n);
          const box = { x: s.x - s.w / 2, y: s.y - (s.w * ASPECT) / 2, w: s.w, h: s.w * ASPECT };
          expect(inside(box, tokenLane(i)), `square ${i}, token ${k + 1} of ${n}`).toBe(true);
        }
  });
});
