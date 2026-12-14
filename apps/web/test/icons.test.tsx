import { render } from "@testing-library/react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ICON_NAMES, Icon } from "../src/components/Icon";

/** Emoji and pictograph symbols: the game draws its own icons instead. */
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{23E9}-\u{23FF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{25B6}\u{25C0}\u{266A}\u{266B}]/u;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx?|css|html)$/.test(f) ? [p] : [];
  });
}

describe("drawn icons", () => {
  it("uses no emoji or symbol characters anywhere in the app's screens", () => {
    const found = files(join(__dirname, "../src")).flatMap((p) =>
      readFileSync(p, "utf8")
        .split("\n")
        .flatMap((l, i) => (EMOJI.test(l) ? [`${p}:${i + 1}`] : [])),
    );
    expect(found).toEqual([]);
  });

  it("draws every icon as an SVG hidden from screen readers", () => {
    for (const name of ICON_NAMES) {
      const { container, unmount } = render(<Icon name={name} />);
      const svg = container.querySelector("svg")!;
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.children.length).toBeGreaterThan(0);
      unmount();
    }
  });
});
