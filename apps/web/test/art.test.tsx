import { manilaContent as C } from "@mte/engine";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DISTRICT_LANDMARKS, Landmark, missingArt, missingTokens, SQUARE_PICTURES, SquareArt, TokenArt } from "../src/art";
import { iconArt, landmarkArt, tokenArt } from "../src/art/drawings";

describe("every square and token has a drawing (board-presentation)", () => {
  it("no square is missing its picture or landmark", () => {
    expect(missingArt()).toEqual([]);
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
