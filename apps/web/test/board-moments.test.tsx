import { BUNCHES, FIREWORKS, SIMPLE_COINS } from "../src/anim/moments";
import type { GameEvent, PublicView } from "@mte/engine";
import { render, renderHook, screen, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Animator, type Stage } from "../src/anim/player";
import { bankruptMs, DUR, fromPublic, type Shown, type Step } from "../src/anim/plan";
import { DomStage } from "../src/anim/stage";
import { Celebration, MomentLayer, StandingCards, WinnerSign } from "../src/board/Moments";
import { NUDGE_AFTER_MS, useNudge } from "../src/board/useNudge";
import { dice, started, type Fixture, place } from "./fixtures";

afterEach(() => {
  vi.useRealTimers();
  delete (Element.prototype as { animate?: unknown }).animate;
  document.body.innerHTML = "";
});

function stubAnimate() {
  // Each motion takes its real time (on the fake clock), so the test can see what is on screen meanwhile.
  (Element.prototype as unknown as { animate: unknown }).animate = (_f: Keyframe[], o: { duration?: number; delay?: number } = {}) => ({
    finished: new Promise((r) => setTimeout(r, (o.duration ?? 0) + (o.delay ?? 0))),
  });
}

/** A page with the parts the stage looks for. */
function page(pub: PublicView): HTMLElement {
  const root = document.createElement("main");
  const squares = Object.keys(pub.properties)
    .map((i) => `<div data-square="${i}"><span class="owner"></span></div>`)
    .join("");
  const placards = pub.players.map((p) => `<li data-placard="${p.id}"></li>`).join("");
  root.innerHTML = `<div data-board>${squares}<div class="center" data-bank></div><div data-moments></div></div><ul>${placards}</ul><div data-fx></div><div data-parade></div>`;
  document.body.appendChild(root);
  return root;
}

const stageFor = (root: HTMLElement, pub: PublicView, simple: boolean, calm = false) => new DomStage(() => root, { simple: () => simple, calm: () => calm, onSlow: () => {}, view: () => pub });

async function play(stage: DomStage, step: Step, during: () => void = () => {}): Promise<void> {
  vi.useFakeTimers();
  const done = stage.play(step, 1);
  await vi.advanceTimersByTimeAsync(Math.min(step.ms, 300));
  during();
  await vi.advanceTimersByTimeAsync(step.ms + 1000);
  await done;
}

/** s1 owes s2 for a tower on Sampaloc and goes bankrupt; n players. */
function bankrupt(n = 3, owned: number[] = [place("Tondo"), place("Paco")]): { f: Fixture; before: PublicView } {
  const f = started(n);
  for (const i of [place("Sampaloc"), place("Santa Mesa"), place("Quiapo")]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
  for (const i of owned) f.state.properties[i] = { owner: "s1", level: 0, mortgaged: false };
  f.player("s1").cash = 0;
  f.rollTo("s1", "Sampaloc");
  const before = f.pub();
  f.do("s1", { type: "declareBankruptcy", confirmed: true });
  return { f, before };
}

function ended(f: Fixture, winners: string[], reason: "lastStanding" | "timeLimit" = "timeLimit"): PublicView {
  f.state.phase = "ended";
  f.state.winners = winners;
  f.state.endReason = reason;
  return f.pub();
}

describe("winner celebration (finish-look-and-feel 4.2)", () => {
  it("Full: the vehicles parade with the winner crowned, over falling confetti", async () => {
    stubAnimate();
    const f = started(3);
    const pub = ended(f, ["s2"]);
    const root = page(pub);
    const step: Step = { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrate };
    let cars = 0;
    let crowns = 0;
    await play(stageFor(root, pub, false), step, () => {
      cars = root.querySelectorAll(".parade-car").length;
      crowns = root.querySelectorAll(".parade-car.winner .parade-crown").length;
    });
    expect([cars, crowns]).toEqual([3, 1]);
    root.remove();
  });

  it("Full: nothing is added to the page while the parade drives, so a TV never works out the board again", async () => {
    stubAnimate();
    const pub = ended(started(8), ["s2"]);
    const root = page(pub);
    const added: Node[] = [];
    vi.useFakeTimers();
    const step: Step = { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrate };
    const done = stageFor(root, pub, false).play(step, 1);
    const seen = new MutationObserver((l) => l.forEach((m) => added.push(...m.addedNodes, ...m.removedNodes)));
    await vi.advanceTimersByTimeAsync(100);
    expect(root.querySelectorAll(".parade-puffs")).toHaveLength(8);
    seen.observe(root, { childList: true, subtree: true });
    await vi.advanceTimersByTimeAsync(step.ms + 1000);
    await done;
    expect(added).toHaveLength(0);
  });

  it("Full: the vehicles stay parked, and the sign names the winner", async () => {
    stubAnimate();
    const pub = ended(started(3), ["s2"]);
    const root = page(pub);
    const step: Step = { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrate };
    await play(stageFor(root, pub, false), step);
    // They stay parked by the final standings.
    expect(root.querySelectorAll(".parade-car")).toHaveLength(3);
    const shown: Shown = { ...fromPublic(pub), moment: step };
    const { container } = render(<Celebration shown={shown} pub={pub} level="full" />);
    expect(container.querySelector("[data-confetti]")).not.toBeNull();
    expect(screen.getByText("Ben wins!")).toBeTruthy();
  });

  it("extras left out: the parade, sign and confetti still play, with fewer pieces and no puffs", async () => {
    stubAnimate();
    const pub = ended(started(3), ["s2"]);
    const step: Step = { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrate };
    const count = async (trimmed: boolean) => {
      vi.useFakeTimers();
      const root = page(pub);
      const sky = document.createElement("div");
      sky.setAttribute("data-confetti", "");
      root.appendChild(sky);
      const stage = new DomStage(() => root, { simple: () => false, onSlow: () => {}, view: () => pub, trimmed: () => trimmed });
      const done = stage.play(step, 1);
      await vi.advanceTimersByTimeAsync(1000);
      const n = (sel: string) => root.querySelectorAll(sel).length;
      const seen = { cars: n(".parade-car"), puffs: n(".parade-puffs"), bunches: n(".confetti-bunch"), fireworks: n(".firework") };
      await vi.advanceTimersByTimeAsync(step.ms);
      await done;
      vi.useRealTimers();
      root.remove();
      return seen;
    };
    expect(await count(false)).toEqual({ cars: 3, puffs: 3, bunches: BUNCHES.full, fireworks: FIREWORKS.full });
    expect(await count(true)).toEqual({ cars: 3, puffs: 0, bunches: BUNCHES.trimmed, fireworks: FIREWORKS.trimmed });
  });

  it("Full: every movement is handed to the browser at the start and lasts no longer than the celebration", async () => {
    const asked: { frames: Keyframe[]; end: number }[] = [];
    const real = Element.prototype.animate;
    Element.prototype.animate = function (frames: Keyframe[], o: KeyframeAnimationOptions) {
      asked.push({ frames, end: (o.delay ?? 0) + Number(o.duration) * (o.iterations ?? 1) });
      return { finished: Promise.resolve(), cancel() {} };
    } as unknown as typeof real;
    vi.useFakeTimers();
    const pub = ended(started(8), ["s2"]);
    const root = page(pub);
    root.appendChild(Object.assign(document.createElement("div"), { innerHTML: "<div data-confetti></div>" }));
    const step: Step = { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrate };
    const done = stageFor(root, pub, false).play(step, 1);
    await vi.advanceTimersByTimeAsync(100);
    const atStart = asked.length;
    await vi.advanceTimersByTimeAsync(step.ms + 1000);
    await done;
    Element.prototype.animate = real;
    vi.useRealTimers();
    root.remove();
    expect(atStart).toBeGreaterThan(BUNCHES.full + FIREWORKS.full);
    expect(asked).toHaveLength(atStart);
    for (const a of asked) {
      expect(a.end).toBeLessThanOrEqual(step.ms + 1);
      const at = a.frames.map((f) => f.offset).filter((o): o is number => typeof o === "number");
      expect([...at].sort((x, y) => x - y)).toEqual(at);
    }
  });

  it("Simple: five coins for any payment, none on a calm board", async () => {
    stubAnimate();
    const root = page(started(3).pub());
    const coins = async (amount: number, simple: boolean, calm: boolean) => {
      let n = -1;
      await play(stageFor(root, started(3).pub(), simple, calm), { kind: "coins", from: "s1", to: "s2", amount, ms: DUR.coins }, () => (n = root.querySelectorAll(".coin").length));
      return n;
    };
    expect([await coins(100, true, false), await coins(3000, true, false)]).toEqual([SIMPLE_COINS, SIMPLE_COINS]);
    expect(await coins(3000, true, true)).toBe(0);
    expect(await coins(3000, false, false)).toBeGreaterThan(SIMPLE_COINS);
  });

  it("Simple: a fall of confetti, no parade or fireworks, and the plate, reason and standings", async () => {
    stubAnimate();
    const f = started(3);
    const pub = ended(f, ["s2"]);
    const root = page(pub);
    root.insertAdjacentHTML("beforeend", "<div data-confetti></div>");
    let cars = -1;
    const falling = () => [root.querySelectorAll(".confetti-bunch").length, root.querySelectorAll(".firework").length];
    // A device that asks for less motion gets none of it.
    await play(stageFor(root, pub, true, true), { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrateSimple });
    expect(falling()).toEqual([0, 0]);
    await play(stageFor(root, pub, true), { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrateSimple }, () => (cars = root.querySelectorAll(".parade-car").length));
    expect(cars).toBe(0);
    expect(falling()).toEqual([BUNCHES.simple, 0]);
    const { container } = render(<Celebration pub={pub} shown={{ ...fromPublic(pub), moment: { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: 1 } }} level="simple" />);
    expect(container.querySelector("[data-confetti]")).not.toBeNull();
    expect(screen.getByText("Ben wins!")).toBeTruthy();
    expect(screen.getAllByText("Richest when time ran out").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Final standings").querySelectorAll("li")).toHaveLength(3);
  });

  it("Off: the board shows the plate, reason and results at once", () => {
    const { f, before } = bankrupt(2);
    const shownLog: Shown[] = [];
    const stage: Stage = { play: vi.fn(async () => {}) };
    const a = new Animator(stage, (s) => shownLog.push(s), { level: "off" });
    a.receive(before, [], true);
    a.receive(f.pub(), f.events);
    expect(stage.play).not.toHaveBeenCalled();
    const last = shownLog.at(-1)!;
    expect(last.moment).toBeNull();
    render(<Celebration pub={f.pub()} shown={last} level="off" />);
    expect(screen.getByText("Ben wins!")).toBeTruthy();
    expect(screen.getAllByText("Last one standing").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Final standings").querySelectorAll("li")).toHaveLength(2);
  });

  it("a board opened after the end shows the results without replaying anything", () => {
    const { f } = bankrupt(2);
    const stage: Stage = { play: vi.fn(async () => {}) };
    let shown: Shown | null = null;
    const a = new Animator(stage, (s) => (shown = s));
    a.receive(f.pub(), f.events, true);
    expect(stage.play).not.toHaveBeenCalled();
    const { container } = render(<Celebration pub={f.pub()} shown={shown!} level="full" />);
    expect(screen.getByLabelText("Results").className).toBe("celebration");
    expect(container.querySelector("[data-confetti]")).toBeNull();
  });

  it("two players: standings with 1st and 2nd and no empty 3rd", () => {
    const { f } = bankrupt(2);
    render(<StandingCards pub={f.pub()} />);
    const places = [...screen.getByLabelText("Final standings").querySelectorAll("li")].map((li) => li.getAttribute("data-place"));
    expect(places).toEqual(["2", "1"]);
  });

  it("a tie: two crowns, both names", async () => {
    stubAnimate();
    const f = started(3);
    const pub = ended(f, ["s1", "s2"]);
    const root = page(pub);
    let crowns = 0;
    await play(stageFor(root, pub, false), { kind: "celebrate", winners: ["s1", "s2"], reason: "timeLimit", ms: DUR.celebrate }, () => (crowns = root.querySelectorAll(".parade-crown").length));
    expect(crowns).toBe(2);
    render(<WinnerSign pub={pub} />);
    expect(screen.getByText("It's a tie!")).toBeTruthy();
    expect(screen.getByText("Ana and Ben win!")).toBeTruthy();
  });

  it("long names get smaller letters, so they stay inside the plate", () => {
    const f = started(2);
    const size = () => Number(/calc\((\d+)/.exec(document.querySelector<HTMLElement>(".winner-who")!.getAttribute("style")!)![1]);
    const short = render(<WinnerSign pub={ended(f, ["s1"])} />);
    expect(size()).toBe(64);
    short.unmount();
    f.player("s1").nickname = "Maximiliano1234X";
    f.player("s2").nickname = "Maximiliano1234Y";
    render(<WinnerSign pub={ended(f, ["s1", "s2"])} />);
    expect(size()).toBeLessThan(40);
  });
});

describe("bankruptcy exit (4.3)", () => {
  const stripStep = (f: Fixture) => {
    const e = f.events.find((x) => x.type === "out") as Extract<GameEvent, { type: "out" }>;
    return { kind: "bankrupt" as const, player: e.player, creditor: e.creditor ?? ("bank" as const), properties: e.properties, owed: e.owed, couldRaise: e.couldRaise, short: false, ms: bankruptMs(e.properties.length) };
  };

  it("bankrupt to a player: strip, tow truck, smoke and badge flips with +1", async () => {
    stubAnimate();
    const { f, before } = bankrupt(3);
    const step = stripStep(f);
    render(<MomentLayer shown={{ ...fromPublic(before), moment: step }} level="full" />);
    expect(screen.getByText("ANA IS OUT")).toBeTruthy();
    expect(screen.getByText("Couldn't pay ₱4,340 rent to Ben and chose to go bankrupt.")).toBeTruthy();
    expect(screen.getByText("Ana's 2 properties go to Ben")).toBeTruthy();
    document.body.innerHTML = "";
    const root = page(before);
    const seen = { truck: 0, smoke: 0, plus: [] as string[] };
    vi.useFakeTimers();
    const reveal = vi.fn();
    const done = stageFor(root, before, false).play(step, 1, reveal);
    for (let t = 0; t < step.ms + 1500; t += 100) {
      await vi.advanceTimersByTimeAsync(100);
      seen.truck = Math.max(seen.truck, root.querySelectorAll(".tow-truck").length);
      seen.smoke = Math.max(seen.smoke, root.querySelectorAll(".smoke-puff").length);
      for (const p of root.querySelectorAll(".plus-one")) if (!seen.plus.includes(p.textContent!)) seen.plus.push(p.textContent!);
    }
    await done;
    expect(seen.truck).toBe(1);
    expect(seen.smoke).toBeGreaterThan(0);
    expect(seen.plus).toEqual(["+1 Ben"]);
    // Each badge is drawn on the board as it flips, and the placard goes out last.
    expect(reveal.mock.calls.map((c) => c[0] as unknown)).toEqual([{ squares: [1] }, { squares: [place("Paco")] }, { out: true }]);
    expect(root.querySelector("[data-fx]")!.children).toHaveLength(0);
  });

  it("bankrupt to the bank: properties go back to the bank and no +1", () => {
    const { before } = bankrupt(3);
    render(<MomentLayer shown={{ ...fromPublic(before), moment: { kind: "bankrupt", player: "s1", creditor: "bank", properties: [place("Tondo"), place("Paco")], owed: { amount: 2000, for: "tax", square: place("Barangay Clearance Fee") }, couldRaise: false, short: false, ms: 1 } }} level="simple" />);
    expect(screen.getByText("Ana's 2 properties go back to the bank")).toBeTruthy();
    expect(screen.getByText(/to the bank, even after selling everything/)).toBeTruthy();
  });

  it("owning nothing: says so and flips no badge", async () => {
    stubAnimate();
    const { f, before } = bankrupt(3, []);
    const step = stripStep(f);
    expect(step.properties).toEqual([]);
    render(<MomentLayer shown={{ ...fromPublic(before), moment: step }} level="simple" />);
    expect(screen.getByText("Ana had no properties")).toBeTruthy();
  });

  it("Simple: the strip and badge flips, no tow truck or smoke", async () => {
    stubAnimate();
    const { f, before } = bankrupt(3);
    const root = page(before);
    let parts = -1;
    await play(stageFor(root, before, true), { ...stripStep(f), ms: DUR.bankruptSimple }, () => (parts = root.querySelectorAll(".tow-truck, .smoke-puff, .broke-car").length));
    expect(parts).toBe(0);
  });

  it("the placard turns grey with a BANKRUPT stamp and moves to the bottom", async () => {
    const { PlayerList } = await import("../src/board/PlayerList");
    const { f } = bankrupt(3);
    render(<PlayerList pub={f.pub()} />);
    const items = screen.getByLabelText("Players").querySelectorAll("li");
    expect(items[items.length - 1]!.getAttribute("data-placard")).toBe("s1");
    expect(items[items.length - 1]!.className).toContain("out");
    expect(items[items.length - 1]!.textContent).toContain("BANKRUPT");
  });
});

describe("trade animation (4.4)", () => {
  const tradeStep = (aCash: boolean, fees: { player: string; amount: number }[] = []): Extract<Step, { kind: "trade" }> => ({
    kind: "trade",
    a: "s1",
    b: "s2",
    aGave: { properties: [place("Pasay")], releaseCards: 0, cash: aCash },
    bGave: { properties: [place("LRT-1 Carriedo")], releaseCards: 0, cash: false },
    fees,
    ms: DUR.trade,
  });

  it("no trade cash amount is ever in the board's DOM; a banknote with no amount shows that cash moved", async () => {
    stubAnimate();
    const f = started(3);
    f.do("s1", { type: "offer", to: "s2", give: { properties: [], cash: 777, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } });
    const pub = f.pub();
    const { container } = render(<MomentLayer shown={{ ...fromPublic(pub), moment: tradeStep(true) }} level="full" />);
    expect(screen.getByText("KASUNDUAN!")).toBeTruthy();
    expect(container.querySelector(".deal-summary")!.textContent).toBe("Ana gave Pasay + cash · Ben gave LRT-1 Carriedo");
    expect(document.body.innerHTML).not.toContain("777");
    const root = page(pub);
    let html = "";
    await play(stageFor(root, pub, false), tradeStep(true), () => (html = root.innerHTML));
    expect(html).toContain("trade-note");
    expect(html).not.toContain("777");
  });

  it("a trade with a mortgaged property shows the fee line", () => {
    const f = started(3);
    f.state.properties[place("Pasay")] = { owner: "s2", level: 0, mortgaged: true };
    const pub = f.pub();
    render(<MomentLayer shown={{ ...fromPublic(pub), moment: tradeStep(false, [{ player: "s2", amount: 90 }]) }} level="simple" />);
    expect(screen.getByText("Ben pays the bank ₱90: a 10% fee, because Pasay is mortgaged.")).toBeTruthy();
  });

  it("a trade without cash shows no banknote", async () => {
    stubAnimate();
    const pub = started(3).pub();
    const { container } = render(<MomentLayer shown={{ ...fromPublic(pub), moment: tradeStep(false) }} level="full" />);
    expect(container.querySelector(".deal-summary")!.textContent).toBe("Ana gave Pasay · Ben gave LRT-1 Carriedo");
    const root = page(pub);
    let notes = -1;
    await play(stageFor(root, pub, false), tradeStep(false), () => (notes = root.querySelectorAll(".trade-note").length));
    expect(notes).toBe(0);
  });

  it("a place never shows two owner initials: the small badge hides while the big one turns, and comes back before the scene ends", async () => {
    stubAnimate();
    const pub = started(3).pub();
    const root = page(pub);
    const square = root.querySelector(`[data-square="${place("Pasay")}"]`)!;
    const seen: string[] = [];
    vi.useFakeTimers();
    const one = { ...tradeStep(false), bGave: { properties: [], releaseCards: 0, cash: true } };
    const done = stageFor(root, pub, false).play(one, 1);
    for (let t = 0; t < DUR.trade - 100; t += 50) {
      await vi.advanceTimersByTimeAsync(50);
      const small = square.hasAttribute("data-flipping") ? "hidden" : "shown";
      const big = [...root.querySelectorAll<HTMLElement>(".flip-badge")].some((b) => b.style.opacity !== "0") ? "turning" : "none";
      if (seen.at(-1) !== `${small} ${big}`) seen.push(`${small} ${big}`);
    }
    expect(seen).toContain("hidden turning");
    expect(seen).not.toContain("shown turning");
    expect(seen.at(-1)).toBe("shown none");
    await vi.advanceTimersByTimeAsync(2000);
    await done;
    expect(root.querySelectorAll("[data-flipping]")).toHaveLength(0);
  });

  it("the dark shade is a layer of its own, so it can lie under the vehicles on the board's edge", () => {
    const pub = started(3).pub();
    const { container } = render(<MomentLayer shown={{ ...fromPublic(pub), moment: tradeStep(false) }} level="full" />);
    expect(container.querySelectorAll(".deal-shade")).toHaveLength(1);
    expect(container.querySelector("[data-moments] .deal-shade")).toBeNull();
  });

  it("a trade agreed by waiting players says it is between turns, and more than three share a list without amounts", () => {
    const pub = started(4).pub();
    const { container, rerender } = render(<MomentLayer shown={{ ...fromPublic(pub), moment: { ...tradeStep(true), between: true } }} level="off" />);
    expect(container.querySelector(".deal-route")!.textContent).toBe("Between turns");
    const deal = tradeStep(true);
    rerender(<MomentLayer shown={{ ...fromPublic(pub), moment: { kind: "tradeList", deals: [deal, { ...deal, a: "s3", b: "s4" }, deal], ms: DUR.trade, between: true } }} level="off" />);
    expect(container.querySelector(".deal-plate")!.textContent).toBe("Between turns3 more trades");
    expect([...container.querySelectorAll(".deal-list li")].map((x) => x.textContent)[1]).toBe("Carla gave Pasay + cash · Dodong gave LRT-1 Carriedo");
  });
});

describe("payments (4.5)", () => {
  async function coinsFor(amount: number): Promise<{ coins: number; text: string }> {
    stubAnimate();
    const f = started(3);
    f.player("s2").cash = 98765;
    const pub = f.pub();
    const root = page(pub);
    const out = { coins: 0, text: "" };
    let watch: ReturnType<typeof setInterval> | undefined;
    await play(stageFor(root, pub, false), { kind: "coins", from: "s1", to: "s2", amount, ms: DUR.coins, square: place("Pasay") }, () => {
      out.coins = root.querySelectorAll(".coin").length;
      out.text = root.textContent ?? "";
      watch = setInterval(() => (out.text += root.textContent ?? ""), 100);
    });
    clearInterval(watch);
    return out;
  }

  it("more coins travel for 1,820 than for 130, between 6 and 16", async () => {
    const small = await coinsFor(130);
    const big = await coinsFor(1820);
    expect(small.coins).toBeGreaterThanOrEqual(6);
    expect(big.coins).toBeLessThanOrEqual(16);
    expect(big.coins).toBeGreaterThan(small.coins);
  });

  it("shows RENT on the square and −/+ on the placards, never a balance", async () => {
    const { text } = await coinsFor(560);
    expect(text).toContain("RENT ₱560");
    expect(text).toContain("−₱560");
    expect(text).toContain("+₱560");
    expect(text).not.toMatch(/98,765|98765/);
  });
});

describe("idle nudge (4.6)", () => {
  it("appears after 20 seconds, goes on action, never while paused, restarts after resume, and names an offline player", () => {
    vi.useFakeTimers();
    const f = started(3);
    const { result, rerender } = renderHook(({ pub }) => useNudge(pub), { initialProps: { pub: f.pub() } });
    act(() => void vi.advanceTimersByTime(NUDGE_AFTER_MS - 100));
    expect(result.current).toBeNull();
    act(() => void vi.advanceTimersByTime(100));
    expect(result.current).toBe("Ana, it's still your turn: roll the dice on your phone.");

    f.rollTo("s1", "Kuryente Co-op");
    rerender({ pub: f.pub() });
    expect(result.current).toBeNull();

    f.do("s1", { type: "pause" });
    rerender({ pub: f.pub() });
    act(() => void vi.advanceTimersByTime(NUDGE_AFTER_MS * 3));
    expect(result.current).toBeNull();

    f.do("s1", { type: "resume" });
    rerender({ pub: f.pub() });
    act(() => void vi.advanceTimersByTime(NUDGE_AFTER_MS - 100));
    expect(result.current).toBeNull();
    act(() => void vi.advanceTimersByTime(100));
    expect(result.current).toBe("Ana, it's still your turn: buy or skip Kuryente Co-op on your phone.");

    f.player("s1").connected = false;
    rerender({ pub: f.pub() });
    act(() => void vi.advanceTimersByTime(NUDGE_AFTER_MS));
    expect(result.current).toBe("Ana's phone is offline. The game waits for Ana to reconnect and buy or skip Kuryente Co-op.");
  });

  it("idle never changes the turn timer: it only reads the public view", () => {
    vi.useFakeTimers();
    const f = started(3);
    const pub = f.pub();
    const before = JSON.stringify(pub);
    renderHook(() => useNudge(pub));
    act(() => void vi.advanceTimersByTime(NUDGE_AFTER_MS * 2));
    expect(JSON.stringify(pub)).toBe(before);
  });

  it("the current placard says what they are deciding", async () => {
    const { PlayerList } = await import("../src/board/PlayerList");
    const f = started(3);
    f.rollTo("s1", "Kuryente Co-op");
    render(<PlayerList pub={f.pub()} />);
    expect(screen.getByText("Buy Kuryente Co-op?")).toBeTruthy();
  });
});

describe("celebration priority (4.1)", () => {
  it("steps still queued when the game ends are cut short and the celebration plays in full", async () => {
    const played: Step[] = [];
    let release: () => void = () => {};
    const stage: Stage = {
      play: (st) => {
        played.push(st);
        return played.length === 1 ? new Promise<void>((r) => (release = r)) : Promise.resolve();
      },
    };
    const f = started(2);
    const a = new Animator(stage, () => {});
    a.receive(f.pub(), [], true);
    f.do("s1", { type: "roll" }, dice(1, 2));
    a.receive(f.pub(), f.events);
    const ending: GameEvent[] = [{ type: "ended", winners: ["s2"], reason: "timeLimit" }];
    f.state.phase = "ended";
    f.state.winners = ["s2"];
    f.state.endReason = "timeLimit";
    a.receive(f.pub(), ending);
    release();
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    const after = played.slice(1);
    expect(after.at(-1)).toMatchObject({ kind: "celebrate", ms: DUR.celebrate });
    expect(after.slice(0, -1).every((st) => st.ms === 0)).toBe(true);
  });
});
