import { manilaContent as C, type GameContent } from "@mte/engine";
import { fallbackToken, iconArt, landmarkArt, tokenArt } from "./drawings";
import type { Drawing } from "./moments";

/**
 * The game's art in one place. Everything is keyed by ids that already exist in the engine content
 * (square index, token id), so an illustrator's drawings can replace these without touching game code.
 */

type PictureKey = keyof typeof iconArt;

/** The picture for every square that is not a district, with its name for screen readers. */
export const SQUARE_PICTURES: Readonly<Record<number, { key: PictureKey; label: string }>> = {
  0: { key: "km0", label: "Road marker" },
  2: { key: "tsismis", label: "Speech bubbles" },
  5: { key: "clearance", label: "Stamped paper" },
  6: { key: "train", label: "Train" },
  9: { key: "presinto", label: "Police station" },
  11: { key: "kuryente", label: "Power pole" },
  14: { key: "suerte", label: "Clover" },
  18: { key: "luneta", label: "Park monument" },
  20: { key: "tsismis", label: "Speech bubbles" },
  23: { key: "train", label: "Train" },
  26: { key: "tubig", label: "Faucet" },
  27: { key: "huli", label: "Handcuffs" },
  30: { key: "suerte", label: "Clover" },
  32: { key: "train", label: "Train" },
  33: { key: "traffic", label: "Traffic light" },
};

/** The landmark for every district. */
export const DISTRICT_LANDMARKS: Readonly<Record<number, keyof typeof landmarkArt>> = {
  1: "tondo",
  3: "paco",
  4: "pandacan",
  7: "sampaloc",
  8: "santa-mesa",
  10: "quiapo",
  12: "binondo",
  13: "intramuros",
  15: "ermita",
  16: "malate",
  17: "pasay",
  19: "cubao",
  21: "eastwood",
  22: "kapitolyo",
  24: "ortigas",
  25: "rockwell",
  28: "greenhills",
  29: "alabang",
  31: "salcedo",
  34: "bgc",
  35: "forbes",
};

/** Names of squares whose drawing is missing from the given tables. Empty means every square has art. */
export function missingArt(
  content: GameContent = C,
  pictures: Readonly<Record<number, { key: string }>> = SQUARE_PICTURES,
  landmarks: Readonly<Record<number, string>> = DISTRICT_LANDMARKS,
): string[] {
  return content.squares
    .filter((sq) => (sq.kind === "district" ? !landmarkArt[landmarks[sq.index] ?? ""] : !iconArt[pictures[sq.index]?.key ?? ""]))
    .map((sq) => sq.name);
}

/** Token ids from the content that have no vehicle drawing. */
export function missingTokens(content: GameContent = C): string[] {
  return content.tokens.filter((t) => !tokenArt[t.id]).map((t) => t.id);
}

function Svg({ viewBox, markup, label, className, width, stretch }: { viewBox: string; markup: string; label?: string; className?: string; width?: number | string; stretch?: boolean }) {
  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio={stretch ? "none" : undefined}
      width={width}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      // Our own static drawings; the only values put into them are colours from the game content.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

/** One of the moment drawings (crown, medal, coin, banknote, tow truck and so on). Decorative unless labelled. */
export function Drawn({ d, label, className, width, stretch }: { d: Drawing; label?: boolean; className?: string; width?: number | string; stretch?: boolean }) {
  return <Svg viewBox={d.vb} markup={d.art} label={label ? d.label : undefined} className={`drawn${className ? ` ${className}` : ""}`} width={width} stretch={stretch} />;
}

/** A player's vehicle in their token's colour. Unknown ids get a plain round marker. */
export function TokenArt({ id, color, label, className, width }: { id: string; color: string; label?: string; className?: string; width?: number | string }) {
  const draw = tokenArt[id];
  return <Svg viewBox="0 0 140 90" markup={draw ? draw(color) : fallbackToken(color)} label={label} className={`token-art${draw ? "" : " token-fallback"}${className ? ` ${className}` : ""}`} width={width} />;
}

/** The picture on a non-district square, or null for a district or a square with no picture. */
export function SquarePicture({ index, className }: { index: number; className?: string }) {
  const pic = SQUARE_PICTURES[index];
  const art = pic && iconArt[pic.key];
  if (!pic || !art) return null;
  return <Svg viewBox={art.vb} markup={art.art} label={pic.label} className={`sq-pic${className ? ` ${className}` : ""}`} />;
}

/** A district's landmark, or null. */
export function Landmark({ index, className }: { index: number; className?: string }) {
  const key = DISTRICT_LANDMARKS[index];
  const art = key ? landmarkArt[key] : undefined;
  if (!art) return null;
  return <Svg viewBox="0 0 60 50" markup={art.art} label={art.label} className={`landmark${className ? ` ${className}` : ""}`} />;
}

/** The district landmark or the square's picture, whichever the square has. */
export function SquareArt({ index, className }: { index: number; className?: string }) {
  return C.squares[index]?.kind === "district" ? <Landmark index={index} className={className} /> : <SquarePicture index={index} className={className} />;
}

/** A small fixed tilt for each sign, so the board looks hand-hung. Degrees, between -1.2 and 1.2. */
export function signTilt(index: number): number {
  return (((index * 37) % 9) - 4) * 0.3;
}
