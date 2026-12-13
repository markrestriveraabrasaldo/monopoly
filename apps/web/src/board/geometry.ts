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
export const TOKEN_WIDTH = (0.84 / TRACK) * 100;
const TOKEN_ASPECT = 90 / 140;

/** The part of square i that tokens stand in, in percent of the board: the square, less a small margin. */
export function tokenArea(i: number): { x: number; y: number; w: number; h: number } {
  const b = squareBox(i);
  // Kept a little in from the square's edges so outlines never spill onto the next square or off the board.
  const e = 0.07;
  return { x: b.x + b.w * e, y: b.y + b.h * e, w: b.w * (1 - 2 * e), h: b.h * (1 - 2 * e) };
}

/**
 * Where the k-th of n tokens on square i sits and how wide it is (percent of the board). A lone token
 * stands in the middle of the square; several share it in a centred grid, so each stays visible.
 */
export function tokenSpot(i: number, k: number, n: number): { x: number; y: number; w: number } {
  const r = tokenArea(i);
  if (n <= 1) return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: Math.min(TOKEN_WIDTH, r.w, r.h / TOKEN_ASPECT) };
  // Columns that suit the region's shape, then rows to fit everyone.
  const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt((n * r.w * TOKEN_ASPECT) / r.h))));
  const rows = Math.ceil(n / cols);
  const cw = r.w / cols;
  const ch = r.h / rows;
  const w = Math.min(TOKEN_WIDTH, cw * 0.98, (ch * 0.98) / TOKEN_ASPECT);
  // Pack the tokens together around the middle of the square, a short last row centred under the others.
  const stepX = Math.min(cw, w * 1.06);
  const stepY = Math.min(ch, w * TOKEN_ASPECT * 1.06);
  const row = Math.floor(k / cols);
  const inRow = row === rows - 1 ? n - row * cols : cols;
  const col = k - row * cols;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  return { x: cx + (col - (inRow - 1) / 2) * stepX, y: cy + (row - (rows - 1) / 2) * stepY, w };
}
