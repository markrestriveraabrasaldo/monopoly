import { manilaContent as C } from "@mte/engine";

/** Squares from one corner to the next: the corners are 0, SIDE, 2 x SIDE and 3 x SIDE. */
const SIDE = C.squares.length / 4;
/** Rows and columns of the ring the squares are drawn on. */
export const RING = SIDE + 1;

/** Grid cell (1-based row, column) of each square on the ring. Start is bottom-right and play goes clockwise. */
export function cellOf(i: number): { row: number; col: number; side: "bottom" | "left" | "top" | "right" } {
  if (i <= SIDE) return { row: RING, col: RING - i, side: "bottom" };
  if (i <= SIDE * 2) return { row: RING - (i - SIDE), col: 1, side: "left" };
  if (i <= SIDE * 3) return { row: 1, col: 1 + (i - SIDE * 2), side: "top" };
  return { row: 1 + (i - SIDE * 3), col: RING, side: "right" };
}

/** Corner rows and columns are this many times wider than the others. */
export const CORNER = 1.4;
/** The board's width, counted in ordinary squares. */
export const TRACK = CORNER * 2 + SIDE - 1;

function span(n: number): { start: number; size: number } {
  const start = n === 1 ? 0 : CORNER + (n - 2);
  const size = n === 1 || n === RING ? CORNER : 1;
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

/** A district whose name takes two lines on the low signs of the two sides, so its vehicles get a little less room. */
export const longName = (i: number): boolean => C.squares[i]!.kind === "district" && C.squares[i]!.name.length > 11;

/**
 * Where the vehicles on square i stand, in percent of the board: on the place itself. Along the top and bottom that is
 * the colour band, on the sides the lower half, and on places with a picture (the corners too) where the picture is.
 * The sign moves its words out of the way (`.occupied`), so the name and the owner's badge can always be read.
 */
export function tokenArea(i: number): { x: number; y: number; w: number; h: number } {
  const b = squareBox(i);
  const { side } = cellOf(i);
  const unit = 100 / TRACK;
  const flat = side === "left" || side === "right";
  const corner = b.w > unit * 1.1 && b.h > unit * 1.1;
  const district = C.squares[i]!.kind === "district";
  const h = corner ? 0.46 : flat ? (longName(i) ? 0.3 : 0.37) : district ? 0.54 : 0.47;
  // Near the top of the sign, or near its bottom where that is the side with the colour band or the free half.
  const low = !corner && district && side !== "bottom";
  const edge = 0.08 * unit;
  return { x: b.x + edge, y: low ? b.y + b.h - edge - h * unit : b.y + edge, w: b.w - edge * 2, h: h * unit };
}

/**
 * Where the k-th of n tokens on square i sits and how wide it is (percent of the board). A lone token
 * stands in the middle of that place; several share it in a centred grid, so each stays visible.
 */
export function tokenSpot(i: number, k: number, n: number): { x: number; y: number; w: number } {
  const r = tokenArea(i);
  if (n <= 1) return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: Math.min(TOKEN_WIDTH, r.w, r.h / TOKEN_ASPECT) };
  // Columns that suit the region's shape, then rows to fit everyone.
  const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt((n * r.w * TOKEN_ASPECT) / r.h))));
  const rows = Math.ceil(n / cols);
  const cw = r.w / cols;
  const ch = r.h / rows;
  const w = Math.min(TOKEN_WIDTH, cw * 0.9, (ch * 0.94) / TOKEN_ASPECT);
  // Pack the tokens together around the middle of it, a short last row centred under the others.
  const stepX = Math.min(cw, w * 1.12);
  const stepY = Math.min(ch, w * TOKEN_ASPECT * 1.12);
  const row = Math.floor(k / cols);
  const inRow = row === rows - 1 ? n - row * cols : cols;
  const col = k - row * cols;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  return { x: cx + (col - (inRow - 1) / 2) * stepX, y: cy + (row - (rows - 1) / 2) * stepY, w };
}
