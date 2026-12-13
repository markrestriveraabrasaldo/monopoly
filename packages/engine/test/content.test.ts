import { describe, expect, it } from "vitest";
import { manilaContent } from "../src/content/manila";
import { validateContent } from "../src/content/validate";
import type { GameContent } from "../src/content/types";

describe("Manila board content", () => {
  it("passes validation", () => {
    expect(validateContent(manilaContent)).toEqual([]);
  });

  it("has 36 squares with the corners in place", () => {
    expect(manilaContent.squares).toHaveLength(36);
    expect(manilaContent.squares[0]!.kind).toBe("start");
    expect(manilaContent.squares[27]!.kind).toBe("goToDetention");
  });

  it("rejects a board with a missing square", () => {
    const broken: GameContent = { ...manilaContent, squares: manilaContent.squares.slice(0, 35) };
    expect(validateContent(broken).join(" ")).toMatch(/expected 36 squares/);
  });

  it("rejects an incomplete rent table and duplicate names", () => {
    const squares = manilaContent.squares.map((s) =>
      s.index === 1 && s.kind === "district" ? { ...s, rent: [40, 200, 560] as unknown as typeof s.rent } : s.index === 3 ? { ...s, name: "Tondo" } : s,
    );
    const problems = validateContent({ ...manilaContent, squares }).join(" | ");
    expect(problems).toMatch(/Tondo needs a full rent table/);
    expect(problems).toMatch(/duplicate square names/);
  });

  it("rejects a set with the wrong size", () => {
    const squares = manilaContent.squares.map((s) => (s.index === 1 && s.kind === "district" ? { ...s, set: "sky" as const } : s));
    expect(validateContent({ ...manilaContent, squares }).join(" ")).toMatch(/set maroon has 2 districts/);
  });
});
