import { describe, expect, it, vi } from "vitest";
import { Animator, type Stage } from "../src/anim/player";
import { DUR, type Shown } from "../src/anim/plan";
import { isTestSite, madeUpEnd } from "../src/lib/testSite";
import { started } from "./fixtures";

describe("trying the winner screen", () => {
  it("is offered on the preview site and this machine, never on the live site", () => {
    for (const h of ["game-preview.example.workers.dev", "localhost", "192.168.1.20"]) expect(isTestSite(h), h).toBe(true);
    for (const h of ["game.example.workers.dev", "example.com", "10th.example.com"]) expect(isTestSite(h), h).toBe(false);
  });

  it("shows invented amounts, not anyone's cash", () => {
    const f = started(3);
    f.player("s1").cash = 777;
    expect(JSON.stringify(madeUpEnd(f.pub()))).not.toContain("777");
  });

  it("plays the celebration once, then shows the game as it was", async () => {
    const pub = started(3).pub();
    const play = vi.fn().mockResolvedValue(undefined);
    const seen: Shown[] = [];
    const a = new Animator({ play } as Stage, (s) => seen.push(s));
    a.receive(pub, [], true);
    a.preview({ kind: "celebrate", winners: ["s1"], reason: "timeLimit", ms: DUR.celebrate });
    expect(a.shown?.moment?.kind).toBe("celebrate");
    await new Promise<void>((r) => a.whenIdle(r));
    expect(play).toHaveBeenCalledTimes(1);
    expect(a.shown).toMatchObject({ pub, moment: null });
  });
});
