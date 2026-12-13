import { describe, expect, it } from "vitest";
import { squareBox, tokenArea, tokenSpot } from "../src/board/geometry";

const ASPECT = 90 / 140;
const inside = (inner: { x: number; y: number; w: number; h: number }, outer: { x: number; y: number; w: number; h: number }) =>
  inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9 && inner.x + inner.w <= outer.x + outer.w + 1e-9 && inner.y + inner.h <= outer.y + outer.h + 1e-9;

describe("token placement", () => {
  it("a lone token stands in the middle of its square", () => {
    for (let i = 0; i < 36; i++) {
      const b = squareBox(i);
      const s = tokenSpot(i, 0, 1);
      expect(s.x, `square ${i}`).toBeCloseTo(b.x + b.w / 2, 9);
      expect(s.y, `square ${i}`).toBeCloseTo(b.y + b.h / 2, 9);
      expect(inside(tokenArea(i), b), `square ${i}`).toBe(true);
    }
  });

  it("several tokens are centred on the square as a group and never overlap each other", () => {
    for (let i = 0; i < 36; i++)
      for (let n = 2; n <= 8; n++) {
        const boxes = Array.from({ length: n }, (_, k) => {
          const s = tokenSpot(i, k, n);
          return { x: s.x - s.w / 2, y: s.y - (s.w * ASPECT) / 2, w: s.w, h: s.w * ASPECT };
        });
        const b = squareBox(i);
        const left = Math.min(...boxes.map((q) => q.x));
        const right = Math.max(...boxes.map((q) => q.x + q.w));
        const top = Math.min(...boxes.map((q) => q.y));
        const bottom = Math.max(...boxes.map((q) => q.y + q.h));
        expect((left + right) / 2, `square ${i}, ${n} tokens`).toBeCloseTo(b.x + b.w / 2, 6);
        expect((top + bottom) / 2, `square ${i}, ${n} tokens`).toBeCloseTo(b.y + b.h / 2, 6);
        for (let p = 0; p < n; p++)
          for (let q = p + 1; q < n; q++) {
            const A = boxes[p]!;
            const B = boxes[q]!;
            const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
            const oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
            expect(ox > 1e-9 && oy > 1e-9, `square ${i}, ${n} tokens: ${p} and ${q}`).toBe(false);
          }
      }
  });

  it("one to eight tokens on a square all stay inside the square", () => {
    for (let i = 0; i < 36; i++)
      for (let n = 1; n <= 8; n++)
        for (let k = 0; k < n; k++) {
          const s = tokenSpot(i, k, n);
          const box = { x: s.x - s.w / 2, y: s.y - (s.w * ASPECT) / 2, w: s.w, h: s.w * ASPECT };
          expect(inside(box, tokenArea(i)), `square ${i}, token ${k + 1} of ${n}`).toBe(true);
        }
  });
});
