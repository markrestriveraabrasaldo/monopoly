/** Grid cell (1-based row, column) of each of the 36 squares on a 10 x 10 ring. Start is bottom-right. */
export function cellOf(i: number): { row: number; col: number; side: "bottom" | "left" | "top" | "right" } {
  if (i <= 9) return { row: 10, col: 10 - i, side: "bottom" };
  if (i <= 18) return { row: 10 - (i - 9), col: 1, side: "left" };
  if (i <= 27) return { row: 1, col: 1 + (i - 18), side: "top" };
  return { row: 1 + (i - 27), col: 10, side: "right" };
}

/** Corner rows and columns are this many times wider than the others. */
export const CORNER = 1.4;
const TRACK = CORNER * 2 + 8;

function span(n: number): { start: number; size: number } {
  const start = n === 1 ? 0 : CORNER + (n - 2);
  const size = n === 1 || n === 10 ? CORNER : 1;
  return { start: (start / TRACK) * 100, size: (size / TRACK) * 100 };
}

/** A square's box on the board, in percent of the board's width and height. */
export function squareBox(i: number): { x: number; y: number; w: number; h: number } {
  const { row, col } = cellOf(i);
  const c = span(col);
  const r = span(row);
  return { x: c.start, y: r.start, w: c.size, h: r.size };
}

/** Centre of a square, in percent of the board. */
export function squareCentre(i: number): { x: number; y: number } {
  const b = squareBox(i);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** Width of one token, in percent of the board, when it has a square to itself. */
export const TOKEN_WIDTH = (0.78 / TRACK) * 100;
const TOKEN_ASPECT = 90 / 140;

/**
 * Where the k-th of n tokens on square i sits and how wide it is (percent of the board). Tokens fan
 * out in a fixed grid over the outer part of the square, away from the name, so each stays visible.
 */
export function tokenSpot(i: number, k: number, n: number): { x: number; y: number; w: number } {
  const b = squareBox(i);
  const { side } = cellOf(i);
  // The outer 62% of the square: the part furthest from the colour band and the name.
  const f = 0.62;
  // Kept a little in from the board's outer edge so outlines never spill off it.
  const e = 0.06;
  const r =
    side === "bottom" ? { x: b.x, y: b.y + b.h * (1 - f), w: b.w, h: b.h * (f - e) }
    : side === "top" ? { x: b.x, y: b.y + b.h * e, w: b.w, h: b.h * (f - e) }
    : side === "left" ? { x: b.x + b.w * e, y: b.y, w: b.w * (f - e), h: b.h }
    : { x: b.x + b.w * (1 - f), y: b.y, w: b.w * (f - e), h: b.h };
  if (n <= 1) return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: Math.min(TOKEN_WIDTH, r.w * 0.95, (r.h * 0.95) / TOKEN_ASPECT) };
  // Columns that suit the region's shape, then rows to fit everyone.
  const cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * r.w * TOKEN_ASPECT) / r.h))));
  const rows = Math.ceil(n / cols);
  const cw = r.w / cols;
  const ch = r.h / rows;
  const w = Math.min(TOKEN_WIDTH, cw * 1.1, (ch * 0.98) / TOKEN_ASPECT);
  const col = k % cols;
  const row = Math.floor(k / cols);
  return { x: r.x + cw * (col + 0.5), y: r.y + ch * (row + 0.5), w };
}
