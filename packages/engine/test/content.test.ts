import { describe, expect, it } from "vitest";
import { manilaContent } from "../src/content/manila";
import { validateContent } from "../src/content/validate";
import type { GameContent } from "../src/content/types";

describe("Manila board content", () => {
  it("passes validation", () => {
    expect(validateContent(manilaContent)).toEqual([]);
  });

  it("has 40 squares with the corners in place", () => {
    expect(manilaContent.squares).toHaveLength(40);
    expect(manilaContent.squares[0]!.kind).toBe("start");
    expect(manilaContent.squares[10]!.kind).toBe("detention");
    expect(manilaContent.squares[20]!.kind).toBe("rest");
    expect(manilaContent.squares[30]!.kind).toBe("goToDetention");
  });

  it("rejects a board with a missing square", () => {
    const broken: GameContent = { ...manilaContent, squares: manilaContent.squares.slice(0, 39) };
    expect(validateContent(broken).join(" ")).toMatch(/expected 40 squares, got 39/);
  });

  it("rejects an incomplete rent table and duplicate names", () => {
    const squares = manilaContent.squares.map((s) =>
      s.index === 1 && s.kind === "district" ? { ...s, rent: [40, 200, 560] as unknown as typeof s.rent } : s.index === 2 ? { ...s, name: "Tondo" } : s,
    );
    const problems = validateContent({ ...manilaContent, squares }).join(" | ");
    expect(problems).toMatch(/Tondo needs a full rent table/);
    expect(problems).toMatch(/duplicate square names/);
  });

  it("rejects a set with the wrong size", () => {
    const squares = manilaContent.squares.map((s) => (s.index === 1 && s.kind === "district" ? { ...s, set: "sky" as const } : s));
    expect(validateContent({ ...manilaContent, squares }).join(" ")).toMatch(/set maroon has 1 districts, expected 2/);
  });

  it("has 28 places to buy: 22 districts in 8 colours, 4 stations and 2 utilities", () => {
    const count = (kind: string) => manilaContent.squares.filter((s) => s.kind === kind).length;
    expect([count("district"), count("transit"), count("utility"), manilaContent.sets.length]).toEqual([22, 4, 2, 8]);
    const sizes = manilaContent.sets.map((set) => [set.id, manilaContent.squares.filter((s) => s.kind === "district" && s.set === set.id).length]);
    expect(Object.fromEntries(sizes)).toEqual({ maroon: 2, leaf: 2, sky: 3, rose: 3, mango: 3, chili: 3, gold: 3, navy: 3 });
  });

  it("walks the agreed order from Kilometer Zero", () => {
    expect(manilaContent.squares.map((s) => s.name)).toEqual([
      ...["Kilometer Zero", "Tondo", "Paco", "Tsismis", "Pandacan", "Barangay Clearance Fee", "LRT-1 Carriedo", "Baclaran", "Suerte", "Kuryente Co-op"],
      ...["Presinto", "Sampaloc", "Santa Mesa", "LRT-2 Recto", "Quiapo", "Tsismis", "Binondo", "Intramuros", "Suerte", "Ermita"],
      ...["Luneta Rest Stop", "Malate", "Pasay", "Cubao", "PNR Tutuban", "Eastwood", "Kapitolyo", "Tubig Works", "Ortigas", "Tsismis"],
      ...["Huli Ka!", "Rockwell", "Greenhills", "Alabang", "Suerte", "Salcedo Village", "MRT-3 Ayala", "Traffic Fine", "Bonifacio Global City", "Forbes Park"],
    ]);
  });

  it("sends every card that names a place to that place", () => {
    const cards = Object.values(manilaContent.decks).flatMap((d) => d.cards);
    const moves = cards.flatMap((c) => (c.effect.type === "moveTo" ? [{ text: c.text, to: manilaContent.squares[c.effect.square]!.name }] : []));
    expect(moves.map((m) => m.to).sort()).toEqual(["Bonifacio Global City", "Forbes Park", "Intramuros", "Kilometer Zero", "PNR Tutuban", "Quiapo"]);
    for (const m of moves) for (const word of m.to.split(" ")) expect(m.text).toContain(word);
  });

  it("rejects a colour that wraps a corner, even with the right number of places", () => {
    // Ermita and Malate swap colours: Rose and Mango each still have 3 places, but cross a corner.
    const ermita = manilaContent.squares.findIndex((s) => s.name === "Ermita");
    const malate = manilaContent.squares.findIndex((s) => s.name === "Malate");
    const squares = manilaContent.squares.map((s) =>
      s.kind !== "district" ? s : s.index === ermita ? { ...s, set: "mango" as const } : s.index === malate ? { ...s, set: "rose" as const } : s,
    );
    const problems = validateContent({ ...manilaContent, squares });
    expect(problems).toContain("set rose is on more than one side of the board");
    expect(problems).toContain("set mango is on more than one side of the board");
  });
});
