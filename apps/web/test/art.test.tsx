import { manilaContent as C, squareIndex } from "@mte/engine";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DISTRICT_LANDMARKS, Landmark, missingArt, missingTokens, SQUARE_PICTURES, SquareArt, TokenArt } from "../src/art";
import { iconArt, landmarkArt, tokenArt } from "../src/art/drawings";
import { MOMENT_DRAWINGS, banknote, crown, medal } from "../src/art/moments";
import { Drawn } from "../src/art";

describe("every square and token has a drawing (board-presentation)", () => {
  it("no square is missing its picture or landmark", () => {
    expect(missingArt()).toEqual([]);
  });

  it("Baclaran has its own landmark and PNR Tutuban the stations' picture", () => {
    const keys = Object.values(DISTRICT_LANDMARKS);
    expect(new Set(keys).size).toBe(22);
    expect(DISTRICT_LANDMARKS[squareIndex("Baclaran")]).toBe("baclaran");
    expect(SQUARE_PICTURES[squareIndex("PNR Tutuban")]!.key).toBe("train");
  });

  it("names the square whose drawing was removed", () => {
    const district = C.squares.find((s) => s.kind === "district")!;
    const landmarks = { ...DISTRICT_LANDMARKS };
    delete (landmarks as Record<number, string>)[district.index];
    expect(missingArt(C, SQUARE_PICTURES, landmarks)).toEqual([district.name]);
    const other = C.squares.find((s) => s.kind !== "district")!;
    const pictures = { ...SQUARE_PICTURES };
    delete (pictures as Record<number, unknown>)[other.index];
    expect(missingArt(C, pictures)).toEqual([other.name]);
  });

  it("every token in the game has a vehicle drawing, and a missing one is caught", () => {
    expect(missingTokens()).toEqual([]);
    const extra = { ...C, tokens: [...C.tokens, { id: "rocket", name: "Rocket", color: "#123456" }] };
    expect(missingTokens(extra)).toEqual(["rocket"]);
  });

  it("drawings are our own plain shapes: no scripts, links, images or text from elsewhere", () => {
    const all = [...Object.values(tokenArt).map((d) => d("#123456")), ...Object.values(iconArt).map((i) => i.art), ...Object.values(landmarkArt).map((l) => l.art)];
    for (const svg of all) {
      expect(svg).not.toMatch(/<script|<image|<foreignObject|href=|on\w+=|url\(http/i);
    }
  });

  it("each district's landmark has a label", () => {
    for (const key of Object.values(DISTRICT_LANDMARKS)) expect(landmarkArt[key]!.label.length).toBeGreaterThan(2);
  });
});

describe("art components", () => {
  it("draws a token in its colour, with a label for screen readers", () => {
    const { container } = render(<TokenArt id="jeepney" color="#c81e1e" label="Ana's Jeepney" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-label")).toBe("Ana's Jeepney");
    expect(svg.innerHTML).toContain("#c81e1e");
    expect(svg.classList.contains("token-fallback")).toBe(false);
  });

  it("falls back to a plain marker for an unknown token", () => {
    const { container } = render(<TokenArt id="rocket" color="#123456" />);
    expect(container.querySelector("svg")!.classList.contains("token-fallback")).toBe(true);
  });

  it("shows a district's landmark and a special square's picture", () => {
    const district = Number(Object.keys(DISTRICT_LANDMARKS)[0]);
    const { container } = render(
      <>
        <Landmark index={district} />
        <SquareArt index={0} />
      </>,
    );
    expect(container.querySelectorAll("svg").length).toBe(2);
  });

  it("draws nothing for a square with no art rather than failing", () => {
    const { container } = render(<Landmark index={999} />);
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("moment drawings (finish-look-and-feel)", () => {
  it("draws the crown, medals, coin, banknote, tow truck, bunting, release key and sleeping TV as plain SVG", () => {
    expect(MOMENT_DRAWINGS).toHaveLength(12);
    for (const d of MOMENT_DRAWINGS) {
      expect(d.art).not.toMatch(/<script|<image|<foreignObject|href=|on\w+=|url\(http/i);
      expect(d.label.length).toBeGreaterThan(2);
      const { container, unmount } = render(<Drawn d={d} />);
      const svg = container.querySelector("svg")!;
      expect(svg.getAttribute("viewBox")).toBe(d.vb);
      expect(svg.children.length).toBeGreaterThan(0);
      unmount();
    }
  });

  it("numbers each medal by place", () => {
    expect(medal(1).art).toContain(">1<");
    expect(medal(3).label).toBe("Bronze medal");
  });

  it("never puts an amount on the banknote", () => {
    // Its only text is the peso sign: no number ever.
    expect(banknote.art.replace(/<[^>]+>/g, "")).toBe("₱");
    expect(crown.label).toBe("Crown");
  });
});
