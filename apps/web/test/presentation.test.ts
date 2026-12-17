import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast, P, TEXT_PAIRS } from "../src/art/palette";

const SRC = join(__dirname, "../src");
const css = readFileSync(join(SRC, "styles.css"), "utf8");
const fonts = readFileSync(join(SRC, "fonts.css"), "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("colours (board-presentation)", () => {
  it.each(TEXT_PAIRS.map(([t, b, where]) => [where, t, b]))("%s reaches 4.5 to 1", (_where, text, bg) => {
    expect(contrast(text, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("the contrast check catches a pair that is too faint", () => {
    expect(contrast(P.yellow, P.cream)).toBeLessThan(4.5);
  });

  it("the stylesheet's colour variables match the palette", () => {
    const vars: Record<string, string> = { teal: P.teal, "teal-dark": P.tealDark, cream: P.cream, paper: P.paper, red: P.red, yellow: P.yellow, blue: P.blue, ink: P.ink, muted: P.muted, green: P.green };
    for (const [name, hex] of Object.entries(vars)) expect(css).toContain(`--${name}: ${hex};`);
  });
});

describe("fonts ship with the app", () => {
  it("no stylesheet, page or script loads a font or anything else from another site", () => {
    const html = readFileSync(join(__dirname, "../index.html"), "utf8");
    for (const text of [css, fonts, html]) {
      expect(text).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
      expect(text).not.toMatch(/@import\s+url\(\s*["']?https?:/);
      expect(text).not.toMatch(/url\(\s*["']?https?:/);
    }
    for (const f of files(SRC)) expect(readFileSync(f, "utf8"), f).not.toMatch(/fonts\.(googleapis|gstatic)\.com|use\.typekit/);
  });

  it("every font face points at a bundled Latin file", () => {
    const srcs = [...fonts.matchAll(/src:\s*url\("([^"]+)"\)/g)].map((m) => m[1]!);
    expect(srcs.length).toBeGreaterThanOrEqual(5);
    for (const s of srcs) {
      expect(s.startsWith("../node_modules/@fontsource/")).toBe(true);
      expect(s).toMatch(/-latin(-ext)?-\d+-normal\.woff2$/);
    }
  });

  it("the stylesheet uses the bundled families, with plain fallbacks", () => {
    for (const fam of ["Anton", "Bowlby One", "Nunito", "Kaushan Script"]) {
      expect(fonts).toContain(`font-family: "${fam}"`);
      expect(css).toContain(`"${fam}"`);
    }
    expect(css).toMatch(/--body: [^;]*system-ui/);
  });
});

describe("phones make only their own three sounds (game-sound)", () => {
  it("no phone file imports the board's sound", () => {
    for (const f of files(join(SRC, "phone"))) expect(readFileSync(f, "utf8"), f).not.toMatch(/from\s+["'][./]*sound\/(?!phoneSounds["'])/);
  });

  it("only the board's hook creates sound", () => {
    const users = files(SRC).filter((f) => !f.includes(`${join("src", "sound")}`) && /from\s+["'][./]*sound\/sfx["']/.test(readFileSync(f, "utf8")));
    expect(users.map((f) => f.slice(SRC.length + 1))).toEqual([join("board", "useAnimatedBoard.ts")]);
  });
});
