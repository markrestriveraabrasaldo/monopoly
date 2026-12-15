/** The jeepney signboard palette. `styles.css` repeats these as CSS variables; a test keeps the two in step. */
export const P = {
  teal: "#1f6f63",
  tealDark: "#17574d",
  cream: "#fbf6e6",
  paper: "#f3ead0",
  red: "#c81e1e",
  yellow: "#f2c230",
  blue: "#14378a",
  ink: "#1b1b1b",
  muted: "#5b5346",
  chrome: "#e9ecee",
  glass: "#bfe3ec",
  green: "#2f7d46",
} as const;

/** Every text-on-background pair the styles use. Each must reach 4.5 to 1. */
export const TEXT_PAIRS: readonly (readonly [text: string, background: string, where: string])[] = [
  [P.ink, P.cream, "sign text"],
  [P.ink, P.paper, "panel text"],
  [P.muted, P.cream, "secondary text on a sign"],
  [P.muted, P.paper, "secondary text on a panel"],
  [P.cream, P.teal, "text on the board background"],
  [P.cream, P.tealDark, "text on the dark strip"],
  [P.yellow, P.tealDark, "highlight on the dark strip"],
  [P.yellow, P.ink, "highlight on ink"],
  [P.cream, P.ink, "text on ink"],
  [P.cream, P.red, "text on red"],
  [P.cream, P.blue, "text on blue"],
  [P.ink, P.yellow, "text on yellow"],
  ["#9fd3e6", P.ink, "where a bankrupt player's properties go"],
  ["#ff8a7a", P.ink, "an amount leaving a placard"],
  ["#2a1a08", "#c9a26b", "the cardboard Sira! sign"],
  [P.yellow, P.blue, "KASUNDUAN! on the blue plate"],
  [P.red, P.paper, "Bankrupt in the standings"],
  [P.blue, P.cream, "amounts on a sign"],
  [P.red, P.cream, "warnings on a sign"],
  [P.green, P.cream, "cash going up on the phone"],
  [P.blue, P.yellow, "deck name on a Tsismis card"],
  [P.blue, "#bfe6c9", "deck name on a Suerte card"],
  [P.ink, "#bfe6c9", "Suerte card text"],
  [P.ink, "#f4b7b0", "the Huli Ka! corner"],
  [P.ink, "#f4c7c3", "a refused button"],
  [P.ink, "#cfc8b8", "a mortgaged square"],
  [P.ink, "#fff0c2", "notices"],
  ["#d8e8e2", P.tealDark, "quiet text on the dark strip"],
  [P.red, "#fbf6e6", "a mortgage stamp"],
];

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  return 0.2126 * channel(r!) + 0.7152 * channel(g!) + 0.0722 * channel(b!);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Black or white, whichever reads better on the given colour (always at least 4.5 to 1). */
export function textOn(background: string): "#000000" | "#ffffff" {
  return contrast("#000000", background) >= contrast("#ffffff", background) ? "#000000" : "#ffffff";
}
