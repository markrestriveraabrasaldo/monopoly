import { manilaContent as C } from "@mte/engine";
import { describe, expect, it } from "vitest";
import { place } from "./fixtures";
import { cellOf, RING, squareBox, tokenArea, tokenSpot } from "../src/board/geometry";

const ASPECT = 90 / 140;
const inside = (inner: { x: number; y: number; w: number; h: number }, outer: { x: number; y: number; w: number; h: number }) =>
  inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9 && inner.x + inner.w <= outer.x + outer.w + 1e-9 && inner.y + inner.h <= outer.y + outer.h + 1e-9;

describe("token placement", () => {
  it("vehicles stand inside their own place, in the half the words leave free", () => {
    for (let i = 0; i < C.squares.length; i++) {
      const b = squareBox(i);
      const a = tokenArea(i);
      expect(inside(a, b), `square ${i}`).toBe(true);
      expect(a.h, `square ${i}`).toBeLessThan(b.h / 2);
      const s = tokenSpot(i, 0, 1);
      expect(s.x, `square ${i}`).toBeCloseTo(a.x + a.w / 2, 9);
      expect(s.y, `square ${i}`).toBeCloseTo(a.y + a.h / 2, 9);
    }
  });

  it("several tokens are centred there as a group and never overlap each other", () => {
    for (let i = 0; i < C.squares.length; i++)
      for (let n = 2; n <= 8; n++) {
        const boxes = Array.from({ length: n }, (_, k) => {
          const s = tokenSpot(i, k, n);
          return { x: s.x - s.w / 2, y: s.y - (s.w * ASPECT) / 2, w: s.w, h: s.w * ASPECT };
        });
        const b = tokenArea(i);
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

  it("one to eight tokens on a square all stay in that place", () => {
    for (let i = 0; i < C.squares.length; i++)
      for (let n = 1; n <= 8; n++)
        for (let k = 0; k < n; k++) {
          const s = tokenSpot(i, k, n);
          const box = { x: s.x - s.w / 2, y: s.y - (s.w * ASPECT) / 2, w: s.w, h: s.w * ASPECT };
          expect(inside(box, tokenArea(i)), `square ${i}, token ${k + 1} of ${n}`).toBe(true);
        }
  });
});

describe("the ring of 40 squares (add-28-place-board)", () => {
  it("has Kilometer Zero, Presinto, Luneta Rest Stop and Huli Ka! on the corners, clockwise from the bottom right", () => {
    const corner = (name: string) => cellOf(place(name));
    expect(corner("Kilometer Zero")).toMatchObject({ row: 11, col: 11 });
    expect(corner("Presinto")).toMatchObject({ row: 11, col: 1 });
    expect(corner("Luneta Rest Stop")).toMatchObject({ row: 1, col: 1 });
    expect(corner("Huli Ka!")).toMatchObject({ row: 1, col: 11 });
  });

  it("puts every square on its own cell of the edge, touching the one before it", () => {
    const cells = C.squares.map((s) => cellOf(s.index));
    expect(new Set(cells.map((c) => `${c.row},${c.col}`)).size).toBe(40);
    cells.forEach((c, i) => {
      expect(c.row === 1 || c.row === RING || c.col === 1 || c.col === RING, `square ${i}`).toBe(true);
      const prev = cells[(i + 39) % 40]!;
      expect(Math.abs(c.row - prev.row) + Math.abs(c.col - prev.col), `square ${i}`).toBe(1);
    });
  });

  it("the squares of a side fill the board exactly, corners 1.4 times as wide", () => {
    const bottom = C.squares.slice(0, 11).map((s) => squareBox(s.index));
    expect(bottom.reduce((w, b) => w + b.w, 0)).toBeCloseTo(100, 9);
    expect(bottom[0]!.w / bottom[1]!.w).toBeCloseTo(1.4, 9);
  });
});
