import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]));

describe("the normal build", () => {
  it("never reads the sandbox", () => {
    const game = [...files("src").filter((f) => !f.startsWith(join("src", "sandbox"))), "index.html", "vite.config.ts"].filter((f) => /\.(tsx?|css|html)$/.test(f));
    expect(game.length).toBeGreaterThan(50);
    expect(game.filter((f) => /sandbox/i.test(readFileSync(f, "utf8")))).toEqual([]);
  });
});
