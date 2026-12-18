import { act as step, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { apply, MOVES_SCENE_MS, type PlanKind } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Animator } from "../src/anim/player";
import { applyStep, DUR, fromPublic, isBetween, planTimeline, totalMs, type Step } from "../src/anim/plan";
import { MomentLayer } from "../src/board/Moments";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { TOPICS } from "../src/help/topics";
import { useInStep } from "../src/lib/inStep";
import type { RoomSnapshot } from "../src/lib/net";
import { newsFor } from "../src/lib/news";
import { afterPlans, missedText, movesText, whyNotPlan } from "../src/lib/plans";
import { Hand } from "../src/phone/Hand";
import { Manage } from "../src/phone/Manage";
import { allLines } from "../src/tutorial/script";
import { fakeAct, place, started, type Fixture } from "./fixtures";

const [SAMPALOC, SANTA_MESA, QUIAPO, RECTO] = ["Sampaloc", "Santa Mesa", "Quiapo", "LRT-2 Recto"].map(place) as [number, number, number, number];

afterEach(() => vi.useRealTimers());

/** Ana is on turn. Ben has all of Sky and LRT-2 Recto. */
function setup(n = 4): Fixture {
  const f = started(n);
  for (const i of [SAMPALOC, SANTA_MESA, QUIAPO, RECTO]) f.state.properties[i] = { owner: "s2", level: 0, mortgaged: false };
  f.state.properties[place("Paco")] = { owner: "s3", level: 0, mortgaged: false };
  return f;
}
const plan = (f: Fixture, seat: string, kind: PlanKind, square: number) => f.do(seat, { type: "plan", kind, square, confirmed: true });
function endTurn(f: Fixture): Fixture {
  Object.assign(f.state.turn!, { rolled: true, rollOwed: false });
  return f.do("s1", { type: "endTurn" });
}
const props = (f: Fixture, seat: string, act = fakeAct()) => ({ pub: f.pub(), priv: f.priv(seat), act });
const manage = (f: Fixture, seat = "s2", act = fakeAct()) => (
  <ConfirmProvider>
    <Manage {...props(f, seat, act)} />
  </ConfirmProvider>
);
const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
const card = () => screen.getByRole("region", { name: "Your plans" });

describe("planning on the phone", () => {
  it("asks, and sends the plan instead of doing it", async () => {
    const act = fakeAct();
    render(manage(setup(), "s2", act));
    expect(screen.queryByRole("region", { name: "Your plans" })).toBeNull();
    fireEvent.click(btn("Quiapo"));
    expect(screen.getByRole("group").textContent).toContain("It happens when Ana's turn ends.");
    fireEvent.click(btn("Build a house (₱750)"));
    expect(screen.getByRole("dialog").textContent).toContain("Plan a house on Quiapo for ₱750?");
    expect(screen.getByRole("dialog").textContent).toContain("You can take it back until then.");
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Plan it"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "plan", kind: "build", square: QUIAPO, confirmed: true }));
    fireEvent.click(btn(/^Mortgage/));
    fireEvent.click(btn("Plan it"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "plan", kind: "mortgage", square: QUIAPO, confirmed: true }));
  });

  it("lists the plans with their money, takes one back, and only that player has the list", async () => {
    const f = setup();
    f.player("s2").cash = 3400;
    plan(f, "s2", "mortgage", RECTO);
    plan(f, "s2", "build", QUIAPO);
    plan(f, "s2", "build", SAMPALOC);
    const act = fakeAct();
    const { unmount } = render(manage(f, "s2", act));
    expect([...card().querySelectorAll("li")].map((x) => x.textContent)).toEqual(["MortgageLRT-2 Recto+₱1,000Take back", "Build a houseQuiapo−₱750Take back", "Build a houseSampaloc−₱750Take back"]);
    expect(card().textContent).toContain("You will have ₱2,900");
    expect(card().textContent).toContain("Only you can see this until it happens.");
    fireEvent.click(btn("Take back: Build a house, Quiapo"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "takeBackPlan", plan: 2 }));
    unmount();
    render(manage(f, "s3"));
    expect(screen.queryByRole("region", { name: "Your plans" })).toBeNull();
  });

  it("says which plan can't happen any more, and why", () => {
    const f = setup();
    plan(f, "s2", "build", QUIAPO);
    f.player("s2").cash = 400;
    render(manage(f));
    expect(card().textContent).toContain("As things are now, this can't happen: You need ₱350 more.");
    expect(card().textContent).toContain("You will have ₱400");
  });

  it("shows what is planned already on the place itself", () => {
    const f = setup();
    plan(f, "s2", "mortgage", RECTO);
    plan(f, "s2", "build", QUIAPO);
    render(manage(f));
    fireEvent.click(btn("LRT-2 Recto"));
    expect(screen.getByRole("group").textContent).toContain("You planned this already.");
    fireEvent.click(btn("Quiapo"));
    expect(screen.getByRole("group").textContent).toContain("You planned houses in this colour.");
    expect(screen.queryByRole("button", { name: /^Sell/ })).toBeNull();
  });

  it("on the player's own turn the buttons do it at once, as before", () => {
    const f = setup();
    render(manage(endTurn(f)));
    fireEvent.click(btn("Quiapo"));
    expect(screen.getByRole("group").textContent).not.toContain("It happens when");
    fireEvent.click(btn("Build a house (₱750)"));
    expect(screen.getByRole("dialog").textContent).toContain("Build on Quiapo for ₱750?");
  });

  it("Hand counts the plans, unless an offer waits for an answer", () => {
    const f = setup();
    plan(f, "s2", "build", QUIAPO);
    const hand = () => (
      <ConfirmProvider>
        <Hand {...props(f, "s2")} goTo={() => {}} />
      </ConfirmProvider>
    );
    const { rerender } = render(hand());
    const line = () => screen.getByRole("status", { name: "What you can do now" }).textContent;
    expect(line()).toBe("You planned 1 thing for when Ana's turn ends. See Properties to change it.");
    plan(f, "s2", "mortgage", RECTO);
    rerender(hand());
    expect(line()).toContain("You planned 2 things");
    f.do("s3", { type: "offer", to: "s2", give: { properties: [], cash: 5, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } });
    rerender(hand());
    expect(line()).toContain("Carla sent you a trade offer.");
  });

  it("the reason is always the one the server would give", () => {
    let seed = 11;
    const r = (n: number) => ((seed = (seed * 48271) % 2147483647), seed % n);
    const seen = new Set<string>();
    const kinds = ["build", "sellBuilding", "mortgage", "liftMortgage"] as const;
    for (let k = 0; k < 1500; k++) {
      const f = setup(3);
      const level = r(3) ? 0 : 1 + r(4);
      for (const i of [SAMPALOC, SANTA_MESA, QUIAPO]) Object.assign(f.state.properties[i]!, level ? { level } : { mortgaged: r(5) === 0, owner: r(12) ? "s2" : "s3" });
      f.player("s2").cash = r(3) ? 5000 : r(1200);
      if (!r(5) && !level && f.state.properties[QUIAPO]!.owner === "s2") {
        f.do("s2", { type: "offer", to: "s3", give: { properties: [QUIAPO], cash: 0, releaseCards: [] }, get: { properties: [], cash: 100, releaseCards: [] } });
        f.do("s3", { type: "acceptOffer", offer: 1, confirmed: true });
      }
      const places = [SAMPALOC, SANTA_MESA, QUIAPO, RECTO];
      for (let n = r(5); n > 0; n--) {
        const x = apply(f.state, { type: "plan", kind: kinds[r(4)]!, square: places[r(4)]!, confirmed: true }, { actor: "s2", now: f.now, random: () => 0 });
        if (x.ok) f.state = x.state;
      }
      if (!r(6)) f.player("s2").cash = r(900);
      if (!r(15)) f.player("s2").debt = { creditor: "bank", amount: 50_000, for: "tax" };
      if (!r(15)) f.state.paused = true;
      for (const square of places)
        for (const kind of kinds) {
          if (f.state.properties[square]!.owner !== "s2") continue;
          const said = whyNotPlan(kind, square, f.pub(), f.priv("s2"));
          const real = apply(f.state, { type: "plan", kind, square, confirmed: true }, { actor: "s2", now: f.now, random: () => 0 });
          // While they owe, the phone offers Sell and Mortgage at once instead of a plan.
          if (f.player("s2").debt) continue;
          expect(said?.code ?? "ok", `${kind} ${square} ${k}`).toBe(real.ok ? "ok" : real.reason);
          seen.add(said?.code ?? "ok");
        }
    }
    for (const x of ["ok", "paused", "already_planned", "promised", "not_enough_cash", "uneven_building", "set_has_buildings", "mortgaged", "not_mortgaged", "no_building", "incomplete_set", "not_a_district"]) expect([...seen]).toContain(x);
  });

  it("the cash it shows is what the player has when the turn has ended", () => {
    const f = setup();
    f.do("s2", { type: "offer", to: "s3", give: { properties: [], cash: 300, releaseCards: [] }, get: { properties: [place("Paco")], cash: 0, releaseCards: [] } });
    f.do("s3", { type: "acceptOffer", offer: 1, confirmed: true });
    plan(f, "s2", "mortgage", RECTO);
    plan(f, "s2", "build", QUIAPO);
    const shown = afterPlans(f.pub(), f.priv("s2")).priv.cash;
    expect(endTurn(f).player("s2").cash).toBe(shown);
  });
});

describe("what happened, in words", () => {
  it("groups houses by colour, and stays short", () => {
    const b = (square: number, level = 1) => ({ type: "built" as const, square, level });
    const m = (name: string) => ({ type: "mortgaged" as const, square: place(name) });
    expect(movesText([m("LRT-2 Recto"), b(QUIAPO), b(SAMPALOC), b(SANTA_MESA)])).toBe("mortgaged LRT-2 Recto and built 3 houses in Sky");
    expect(movesText([b(QUIAPO)])).toBe("built a house on Quiapo");
    expect(movesText([b(QUIAPO, 5)])).toBe("built a tower on Quiapo");
    expect(movesText([{ type: "soldBuilding", square: QUIAPO, level: 4 }, { type: "soldBuilding", square: QUIAPO, level: 3 }])).toBe("sold a tower on Quiapo and sold a house on Quiapo");
    expect(movesText([b(QUIAPO), b(place("Tondo"))])).toBe("built 2 houses");
    expect(movesText([m("Paco"), m("Tondo")])).toBe("mortgaged Paco and Tondo");
    expect(movesText([m("Paco"), m("Tondo"), m("Pasay")])).toBe("mortgaged 3 places");
    expect(movesText([b(QUIAPO), b(SAMPALOC), m("Paco"), m("Tondo"), { type: "unmortgaged", square: RECTO }])).toBe("built 2 houses, mortgaged 2 places and lifted the mortgage on LRT-2 Recto");
  });

  it("tells the player once, with the money, and the others without it", () => {
    const f = setup();
    plan(f, "s2", "mortgage", RECTO);
    for (const i of [QUIAPO, SAMPALOC, SANTA_MESA]) plan(f, "s2", "build", i);
    endTurn(f);
    const mine = newsFor(f.events, f.pub(), "s2", f.priv("s2").missedPlans);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ mine: true, title: "Your plans are done", text: "You mortgaged LRT-2 Recto and built 3 houses in Sky.", amount: -1250 });
    const others = newsFor(f.events, f.pub(), "s3", []);
    expect(others.map((x) => [x.text, x.amount])).toEqual([["Ben mortgaged LRT-2 Recto and built 3 houses in Sky.", undefined]]);
  });

  it("says what was skipped and why, as a pop-up and in Properties until the next turn ends", () => {
    const f = setup();
    plan(f, "s2", "build", QUIAPO);
    f.player("s2").cash = 400;
    endTurn(f);
    expect(newsFor(f.events, f.pub(), "s2", f.priv("s2").missedPlans)).toMatchObject([{ mine: true, title: "House not built", text: "You were ₱350 short for a house on Quiapo, so nothing was paid." }]);
    expect(newsFor(f.events, f.pub(), "s3", f.priv("s3").missedPlans)).toEqual([]);
    // Something else that happens later doesn't say it again.
    expect(newsFor([], f.pub(), "s2", f.priv("s2").missedPlans)).toEqual([]);
    render(manage(f));
    expect(screen.getByText(/You were ₱350 short for a house on Quiapo/)).toBeTruthy();
  });

  it("has words for every reason a plan can be skipped", () => {
    const x = { id: 1, player: "s2", square: QUIAPO };
    for (const kind of ["build", "sellBuilding", "mortgage", "liftMortgage"] as const)
      for (const why of ["not_owner", "incomplete_set", "in_debt", "mortgaged", "uneven_building", "set_has_buildings", "max_level", "no_building"] as const) {
        const { title, text } = missedText({ ...x, kind, why });
        expect(title).toMatch(/not/i);
        expect(text).toMatch(/^[A-Z].*, so nothing (was paid|changed)\.$/);
      }
  });
});

describe("the sign on the board", () => {
  const happened = () => {
    const f = setup();
    const before = f.pub();
    plan(f, "s2", "mortgage", RECTO);
    for (const i of [QUIAPO, SAMPALOC, SANTA_MESA]) plan(f, "s2", "build", i);
    plan(f, "s3", "mortgage", place("Paco"));
    endTurn(f);
    return { f, before };
  };

  it("is one step for everyone, after the trades and before the next turn", () => {
    for (const level of ["full", "simple"] as const) {
      const { f, before } = happened();
      const { steps, resync } = planTimeline(f.events, fromPublic(before), level);
      expect(resync).toBe(false);
      expect(steps.map((s) => s.kind)).toEqual(["moves", "turn"]);
      expect(isBetween(steps[0]!)).toBe(true);
      expect(totalMs(steps.slice(0, 1))).toBeLessThanOrEqual(MOVES_SCENE_MS);
      const after = applyStep(fromPublic(before), steps[0]!).pub.properties;
      expect(after).toEqual(f.pub().properties);
    }
    const f = setup();
    const before = f.pub();
    f.do("s2", { type: "offer", to: "s3", give: { properties: [], cash: 300, releaseCards: [] }, get: { properties: [place("Paco")], cash: 0, releaseCards: [] } });
    f.do("s3", { type: "acceptOffer", offer: 1, confirmed: true });
    plan(f, "s2", "build", QUIAPO);
    endTurn(f);
    expect(planTimeline(f.events, fromPublic(before)).steps.map((s) => s.kind)).toEqual(["trade", "moves", "turn"]);
  });

  it("stays longer for more than four players, as long as the server waits", () => {
    const f = setup(8);
    const free = ["Tondo", "Pandacan", "Binondo", "Malate", "Cubao"].map(place);
    plan(f, "s2", "mortgage", RECTO);
    plan(f, "s3", "mortgage", place("Paco"));
    free.forEach((i, n) => {
      f.state.properties[i] = { owner: `s${n + 4}`, level: 0, mortgaged: false };
      plan(f, `s${n + 4}`, "mortgage", i);
    });
    const before = f.pub();
    endTurn(f);
    const st = planTimeline(f.events, fromPublic(before)).steps[0] as Extract<Step, { kind: "moves" }>;
    expect(st.by).toHaveLength(7);
    expect(st.ms).toBeGreaterThan(DUR.moves);
    expect(st.ms).toBeLessThanOrEqual(f.state.clocks.holdMs!);
    const { container } = render(<MomentLayer shown={{ ...fromPublic(before), moment: st }} level="full" />);
    expect(container.querySelectorAll(".move-list.many li")).toHaveLength(7);
  });

  it("says who did what, and never any cash", () => {
    const { f, before } = happened();
    const moment = planTimeline(f.events, fromPublic(before)).steps[0] as Extract<Step, { kind: "moves" }>;
    const { container } = render(<MomentLayer shown={{ ...fromPublic(before), moment }} level="full" />);
    expect(container.querySelector(".deal-plate")!.textContent).toBe("Between turnsMGA NAGANAP!");
    expect([...container.querySelectorAll("li > span")].map((x) => x.textContent)).toEqual(["Ben mortgaged LRT-2 Recto and built 3 houses in Sky", "Carla mortgaged Paco"]);
    expect(container.textContent).not.toContain("₱");
  });

  it("still shows with motion off, and then the board is as the server has it", async () => {
    vi.useFakeTimers();
    const { f, before } = happened();
    const kinds: string[] = [];
    const a = new Animator({ play: (s: Step) => new Promise((r) => setTimeout(r, s.ms)) } as never, (s) => void kinds.push(s.moment?.kind ?? "none"), { level: "off" });
    a.receive(before, [], true);
    a.receive(f.pub(), f.events);
    expect(kinds.at(-1)).toBe("moves");
    await vi.advanceTimersByTimeAsync(DUR.moves - 100);
    expect(kinds.at(-1)).toBe("moves");
    await vi.advanceTimersByTimeAsync(300);
    expect(a.shown!.pub).toEqual(f.pub());
  });

  it("phones wait for it and say what it is; the next player then gets their buttons", () => {
    vi.useFakeTimers();
    for (const level of ["full", "simple", "off"] as const) {
      const f = setup();
      plan(f, "s3", "mortgage", place("Paco"));
      const snap = (fresh = false) => ({ public: f.pub(), private: f.priv("s2"), events: fresh ? [] : f.events, fresh }) as unknown as RoomSnapshot;
      const { result, rerender, unmount } = renderHook(({ s }) => useInStep(s, level), { initialProps: { s: snap(true) } });
      endTurn(f);
      rerender({ s: snap() });
      step(() => void vi.advanceTimersByTime(300));
      expect(result.current.moving).toEqual({ player: "s2", dice: null, trades: true, moves: true });
      step(() => void vi.advanceTimersByTime(4800));
      expect(result.current.moving).toBeNull();
      expect(result.current.snap!.public.turn!.player).toBe("s2");
      unmount();
    }
    const f = setup();
    render(
      <ConfirmProvider>
        <Hand {...props(f, "s3")} goTo={() => {}} moving={{ player: "s2", dice: null, trades: true, moves: true }} />
      </ConfirmProvider>,
    );
    expect(screen.getByText("MGA NAGANAP!")).toBeTruthy();
    expect(screen.getByText("Players built, sold or mortgaged while they waited.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Roll dice" })).toBeNull();
  });
});

describe("tutorial and help", () => {
  it("the Properties step says it in both languages", () => {
    const line = allLines().find((l) => l.id === "phone-3")!;
    expect(line.en).toContain("You can plan these while you wait, and they happen when the turn ends.");
    expect(line.tl).toContain("Puwede ka nang magplano habang naghihintay");
  });

  it("no help topic says building or mortgaging is only for the player's turn", () => {
    const all = JSON.stringify(TOPICS);
    expect(all).not.toContain("Only on your turn");
    expect(all).not.toContain("Sa turn mo lang");
    expect(all.match(/On your turn or while waiting/g)).toHaveLength(2);
  });
});
