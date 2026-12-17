import { act as rAct, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { applySteps, completed, DUR, fromPublic, planTimeline, type Note, type Step } from "../src/anim/plan";
import { Animator, STILL_MS } from "../src/anim/player";
import { BoardControls, CenterPanel, SideHeader } from "../src/board/BoardApp";
import { MomentLayer } from "../src/board/Moments";
import { PlayerList } from "../src/board/PlayerList";
import { noteText, oneAway } from "../src/lib/explain";
import { turnTimerRunning } from "../src/lib/clocks";
import { effectFor } from "../src/sound/sfx";
import { dice, place, started, type Fixture } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const own = (f: Fixture, seat: string, names: string[], mortgaged = false) => {
  for (const n of names) f.state.properties[place(n)] = { owner: seat, level: 0, mortgaged };
  return f;
};
const kinds = (steps: Step[]) => steps.map((s) => s.kind);
const after = (f: Fixture, go: () => unknown) => {
  const before = fromPublic(f.pub());
  go();
  return planTimeline(f.events, before);
};
const notes = (steps: Step[]) => steps.filter((s): s is Note => s.kind === "fullColour");

describe("full colour", () => {
  it("is shown right after buying the last place, in at most 2 seconds, with its own sound", () => {
    const f = own(started(3), "s1", ["Malate", "Cubao"]).rollTo("s1", "Pasay");
    const { steps } = after(f, () => f.do("s1", { type: "buy", confirmed: true }));
    expect(kinds(steps)).toEqual(["stamp", "fullColour"]);
    expect(steps[1]).toMatchObject({ player: "s1", squares: ["Malate", "Pasay", "Cubao"].map(place).sort((a, b) => a - b), mortgaged: [] });
    expect(steps[1]!.ms).toBeLessThanOrEqual(2000);
    expect(effectFor(steps[1]!)).toBe("complete");
    expect(noteText(steps[1] as Note, f.pub())).toEqual({ head: "Ana completed Mango!", why: "Rent is doubled on places without houses, and Ana can build now." });
  });

  it("says that a mortgage comes first before building", () => {
    const f = own(own(started(3), "s1", ["Malate"]), "s1", ["Cubao"], true).rollTo("s1", "Pasay");
    const { steps } = after(f, () => f.do("s1", { type: "buy", confirmed: true }));
    expect(noteText(steps[1] as Note, f.pub()).why).toBe("Rent is doubled on places without houses. To build, Ana first lifts the mortgage on Cubao.");
  });

  it("one trade completes a colour for each trader: both, one after the other", () => {
    const f = own(own(started(3), "s1", ["Malate", "Cubao", "Paco"]), "s2", ["Tondo", "Pasay"]);
    const { steps } = after(f, () => {
      f.do("s1", { type: "offer", to: "s2", give: { properties: [place("Paco")], cash: 0, releaseCards: [] }, get: { properties: [place("Pasay")], cash: 0, releaseCards: [] } });
      f.do("s2", { type: "acceptOffer", offer: 1, confirmed: true });
    });
    // Both actions' events: only the trade moves anything.
    expect(kinds(steps)).toEqual(["trade", "fullColour", "fullColour"]);
    expect(notes(steps).map((n) => n.kind === "fullColour" && n.player).sort()).toEqual(["s1", "s2"]);
  });

  it("comes after the exit when a bankruptcy completes it", () => {
    const f = own(own(started(3), "s2", ["Malate", "Cubao"]), "s1", ["Pasay"]);
    const shown = fromPublic(f.pub());
    const { steps } = planTimeline([{ type: "out", player: "s1", reason: "bankrupt", creditor: "s2", properties: [place("Pasay")] } as never], shown);
    expect(kinds(steps)).toEqual(["bankrupt", "fullColour"]);
  });

  it("is not replayed on a refresh, and a colour that was whole already is not news", () => {
    const f = own(started(3), "s1", ["Malate", "Cubao", "Pasay"]);
    const a = new Animator({ play: async () => {} }, () => {});
    a.receive(f.pub(), f.events, true);
    expect(a.shown!.note).toBeNull();
    expect(completed(f.pub().properties, f.pub().properties)).toEqual([]);
  });

  it.each(["simple", "off"] as const)("keeps its words at %s", async (level) => {
    vi.useFakeTimers();
    const f = own(started(3), "s1", ["Malate", "Cubao"]).rollTo("s1", "Pasay");
    const seen: (string | undefined)[] = [];
    const a = new Animator({ play: async () => {} }, (s) => seen.push(s.note?.kind), { level });
    a.receive(f.pub(), [], true);
    f.do("s1", { type: "buy", confirmed: true });
    a.receive(f.pub(), f.events);
    if (level === "off") {
      render(<MomentLayer shown={a.shown!} level="off" />);
      expect(screen.getByRole("status").textContent).toContain("Ana completed Mango!");
    }
    await rAct(async () => void (await vi.advanceTimersByTimeAsync(STILL_MS + 10)));
    expect(seen).toContain("fullColour");
    expect(a.shown!.note).toBeNull();
  });
});

describe("Presinto", () => {
  const inside = (tries: number, seats = 3) => {
    const f = started(seats);
    Object.assign(f.player("s1"), { detention: tries, position: place("Presinto") });
    return f;
  };
  const sign = (f: Fixture, n: Note) => {
    render(<CenterPanel pub={f.pub()} shown={{ ...fromPublic(f.pub()), note: n }} />);
    return document.querySelector(".cell-sign")!;
  };

  it("doubles open the bars before the vehicle drives off", () => {
    const f = inside(0);
    const { steps } = after(f, () => f.do("s1", { type: "roll" }, dice(2, 2)));
    expect(kinds(steps).slice(0, 3)).toEqual(["dice", "freed", "hop"]);
    const s = sign(f, steps[1] as Note);
    expect(s.className).toContain("freed");
    expect(s.textContent).toContain("Out!Doubles got Ana out");
  });

  it("once out, the board stops saying they are in Presinto, also while the vehicle drives", () => {
    const f = inside(1);
    const shown = fromPublic(f.pub());
    f.events = [];
    f.do("s1", { type: "roll" }, dice(4, 4));
    const { steps } = planTimeline(f.events, shown);
    const at = applySteps(shown, steps.slice(0, steps.findIndex((s) => s.kind === "hop") + 1));
    render(<CenterPanel pub={f.pub()} shown={{ ...at, note: null }} />);
    expect(document.querySelector(".center-panel")!.textContent).not.toContain("In Presinto");
  });

  it("the fee and a release card say how, and that the player can roll", () => {
    const f = inside(0);
    const fee = after(f, () => f.do("s1", { type: "payRelease", confirmed: true } as never)).steps.at(-1) as Note;
    expect(noteText(fee, f.pub()).why).toBe("Ana paid ₱500 and can roll now");
    expect(noteText({ kind: "freed", player: "s1", how: "card", ms: 1 }, f.pub()).why).toBe("Ana used a release card and can roll now");
  });

  it("a miss keeps the bars shut and counts the tries; the sign goes with the turn", () => {
    const f = inside(0);
    const { steps } = after(f, () => f.do("s1", { type: "roll" }, dice(1, 2)));
    expect(kinds(steps)).toEqual(["dice", "stayed", "turn"]);
    const s = sign(f, steps[1] as Note);
    expect(s.className).toContain("stayed");
    expect(s.textContent).toContain("1 of 3 triesNo doubles, so Ana stays");
    expect(fromPublic(f.pub(), { ...fromPublic(f.pub()), note: steps[1] as Note }).note).toBeNull();
  });

  it("the third miss says they pay and move", () => {
    const f = inside(2);
    const { steps } = after(f, () => f.do("s1", { type: "roll" }, dice(1, 2)));
    const freed = steps.find((s) => s.kind === "freed") as Note;
    expect(noteText(freed, f.pub()).why).toBe("No doubles in 3 tries: Ana pays ₱500 and moves");
    expect(steps.some((s) => s.kind === "hop")).toBe(true);
  });
});

describe("not bought", () => {
  it("says so on the sign when auctions are off, with no stamp", () => {
    const f = started(3).rollTo("s1", "Paco");
    const shown = { ...fromPublic(f.pub()), landed: place("Paco") };
    f.do("s1", { type: "decline" });
    const { steps } = planTimeline(f.events, shown);
    expect(kinds(steps)).toEqual(["notSold"]);
    render(<CenterPanel pub={f.pub()} shown={{ ...shown, note: steps[0] as Note }} />);
    expect(document.querySelector(".landed")!.textContent).toContain("Not soldThe next player to land here can buy it");
  });

  it("still says that a double rolls again", () => {
    const f = started(3).rollTo("s1", "Pandacan", 2, 2);
    const shown = { ...fromPublic(f.pub()), landed: place("Pandacan") };
    f.do("s1", { type: "decline" });
    const { steps } = planTimeline(f.events, shown);
    render(<CenterPanel pub={f.pub()} shown={{ ...shown, pub: f.pub(), note: steps[0] as Note }} />);
    expect(screen.getByLabelText("What is happening").textContent).toBe("Doubles! Ana rolls again");
  });

  it("is left out when an auction follows", () => {
    const f = started(3, true).rollTo("s1", "Paco");
    expect(kinds(after(f, () => f.do("s1", { type: "decline" })).steps)).toEqual(["auction"]);
  });
});

describe("between turns", () => {
  const quiet = (f: Fixture) => {
    f.player("s1").position = place("Paco");
    return f;
  };
  it("names at most two players who are one place away, the nearest first", () => {
    const f = quiet(own(own(own(started(4), "s1", ["Malate", "Cubao"]), "s2", ["Paco"]), "s3", ["Sampaloc", "Santa Mesa"]));
    expect(oneAway(f.pub())).toEqual(["Ben needs Tondo to complete Maroon", "Carla needs Quiapo to complete Sky"]);
    render(<CenterPanel pub={f.pub()} />);
    expect(screen.getByLabelText("One place away").children).toHaveLength(2);
    expect(document.body.textContent).not.toContain("15,000");
  });

  it("leaves out a place another player owns, so the TV never hints at a trade", () => {
    const f = quiet(own(own(started(3), "s1", ["Malate", "Cubao"]), "s2", ["Pasay"]));
    expect(oneAway(f.pub())).toEqual([]);
    render(<CenterPanel pub={f.pub()} />);
    expect(screen.queryByLabelText("One place away")).toBeNull();
    // Someone with another colour one free place away is still named for that one.
    own(f, "s1", ["Paco"]);
    expect(oneAway(f.pub())).toEqual(["Ana needs Tondo to complete Maroon"]);
  });

  it("shows nothing when nobody is close, says nothing about who can pay, and goes when the dice roll", () => {
    const f = quiet(started(3));
    expect(oneAway(f.pub())).toEqual([]);
    own(f, "s1", ["Malate", "Cubao"]);
    const rich = oneAway(f.pub());
    f.player("s1").cash = 0;
    expect(oneAway(f.pub())).toEqual(rich);
    f.do("s1", { type: "roll" }, dice(1, 2));
    render(<CenterPanel pub={f.pub()} />);
    expect(screen.queryByLabelText("One place away")).toBeNull();
  });
});

describe("the end of a turn and of the game", () => {
  it("the clock turns red and the middle says whose time is running out", () => {
    const f = started(3);
    render(<SideHeader turnMs={8000} gameMs={null} soon />);
    expect(screen.getByLabelText("Turn timer").className).toContain("soon");
    cleanup();
    render(<CenterPanel pub={f.pub()} soon />);
    expect(screen.getByText("Hurry, Ana! Time is almost up.")).toBeTruthy();
    f.do("s1", { type: "pause" });
    expect(turnTimerRunning(f.pub())).toBe(false);
  });

  it("the final turn gets a sign that says why and who wins, once", () => {
    const f = started(3);
    const { steps } = planTimeline([{ type: "finalTurn" }], fromPublic(f.pub()));
    expect(steps).toEqual([{ kind: "finalTurn", ms: DUR.finalTurn }]);
    render(<MomentLayer shown={{ ...fromPublic(f.pub()), note: steps[0] as Note }} level="full" />);
    expect(screen.getByRole("status").textContent).toBe("Final turn!Time is up. After this turn, the richest player wins: cash, places and houses all count.");
    expect(planTimeline([{ type: "finalTurn" }], fromPublic(started(3, true).rollTo("s1", "Paco").do("s1", { type: "decline" }).pub())).steps).toEqual([]);
  });

  it("Motion says what each choice does", () => {
    const props = { sound: 5, onSound: vi.fn(), onLevel: vi.fn(), soundBlocked: false, onUnlock: vi.fn() };
    const { rerender } = render(<BoardControls {...props} level="full" />);
    rAct(() => screen.getByRole("button", { name: /Settings/ }).click());
    expect(screen.getByText(/^Full: vehicles drive/)).toBeTruthy();
    rerender(<BoardControls {...props} level="off" />);
    expect(screen.getByText("Off: nothing moves. Words say what happened.")).toBeTruthy();
  });
});

describe("the longest names on the TV", () => {
  it("a card knows its name is long, so it can be made to fit", () => {
    const f = started(2);
    f.state.players[0]!.nickname = "Bartolome Santos";
    const { container } = render(<PlayerList pub={f.pub()} />);
    const cards = [...container.querySelectorAll<HTMLElement>(".placard")];
    expect(cards.map((c) => c.classList.contains("long-name"))).toEqual([true, false]);
    expect(cards[0]!.style.getPropertyValue("--name-len")).toBe("16");
  });
});
