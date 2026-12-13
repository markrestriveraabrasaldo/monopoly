/** Grid cell (1-based row, column) of each of the 36 squares on a 10 x 10 ring. Start is bottom-right. */
export function cellOf(i: number): { row: number; col: number; side: "bottom" | "left" | "top" | "right" } {
  if (i <= 9) return { row: 10, col: 10 - i, side: "bottom" };
  if (i <= 18) return { row: 10 - (i - 9), col: 1, side: "left" };
  if (i <= 27) return { row: 1, col: 1 + (i - 18), side: "top" };
  return { row: 1 + (i - 27), col: 10, side: "right" };
}
