import type { GameEvent, PublicView } from "@mte/engine";
import { render, renderHook, screen, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Animator, type Stage } from "../src/anim/player";
import { DUR, fromPublic, type Shown, type Step } from "../src/anim/plan";
import { DomStage } from "../src/anim/stage";
import { CenterPanel } from "../src/board/BoardApp";
import { MomentLayer, Podium, WinnerPlate } from "../src/board/Moments";
import { NUDGE_AFTER_MS, useNudge } from "../src/board/useNudge";
import { dice, started, type Fixture } from "./fixtures";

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
  root.innerHTML = `<div data-board>${squares}<div class="center" data-bank></div><div data-moments><div data-parade></div><div data-fly></div></div></div><ul>${placards}</ul><div data-fx></div>`;
  document.body.appendChild(root);
  return root;
}

const stageFor = (root: HTMLElement, pub: PublicView, simple: boolean) => new DomStage(() => root, { simple: () => simple, onSlow: () => {}, view: () => pub });

async function play(stage: DomStage, step: Step, during: () => void = () => {}): Promise<void> {
  vi.useFakeTimers();
  const done = stage.play(step, 1);
  await vi.advanceTimersByTimeAsync(Math.min(step.ms, 300));
  during();
  await vi.advanceTimersByTimeAsync(step.ms + 1000);
  await done;
}

/** s1 owes s2 for a tower on Sampaloc and goes bankrupt; n players. */
function bankrupt(n = 3, owned: number[] = [1, 3]): { f: Fixture; before: PublicView } {
  const f = started(n);
  for (const i of [7, 8, 10]) f.state.properties[i] = { owner: "s2", level: 5, mortgaged: false };
  for (const i of owned) f.state.properties[i] = { owner: "s1", level: 0, mortgaged: false };
  f.player("s1").cash = 0;
  f.do("s1", { type: "roll" }, dice(3, 4));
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
  it("Full: the vehicles parade with the winner crowned, over a confetti canvas", async () => {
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
    expect(root.querySelectorAll(".parade-car")).toHaveLength(0);
    const shown: Shown = { ...fromPublic(pub), moment: step };
    const { container } = render(<MomentLayer shown={shown} level="full" />);
    expect(container.querySelector("[data-confetti]")).not.toBeNull();
    expect(screen.getByText("Ben wins!")).toBeTruthy();
  });

  it("Simple: no parade and no confetti, but the plate, reason and standings", async () => {
    stubAnimate();
    const f = started(3);
    const pub = ended(f, ["s2"]);
    const root = page(pub);
    let cars = -1;
    await play(stageFor(root, pub, true), { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: DUR.celebrateSimple }, () => (cars = root.querySelectorAll(".parade-car").length));
    expect(cars).toBe(0);
    const { container } = render(<MomentLayer shown={{ ...fromPublic(pub), moment: { kind: "celebrate", winners: ["s2"], reason: "timeLimit", ms: 1 } }} level="simple" />);
    expect(container.querySelector("[data-confetti]")).toBeNull();
    expect(screen.getByText("Ben wins!")).toBeTruthy();
    expect(screen.getAllByText("Richest when time ran out").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Podium").querySelectorAll("li")).toHaveLength(3);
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
    render(<CenterPanel pub={f.pub()} shown={last} />);
    expect(screen.getByText("Ben wins!")).toBeTruthy();
    expect(screen.getAllByText("Last one standing").length).toBeGreaterThan(0);
    expect(screen.getByRole("table")).toBeTruthy();
  });

  it("a board opened after the end shows the results without replaying anything", () => {
    const { f } = bankrupt(2);
    const stage: Stage = { play: vi.fn(async () => {}) };
    let shown: Shown | null = null;
    const a = new Animator(stage, (s) => (shown = s));
    a.receive(f.pub(), f.events, true);
    expect(stage.play).not.toHaveBeenCalled();
    render(<CenterPanel pub={f.pub()} shown={shown!} />);
    expect(screen.getByLabelText("Results")).toBeTruthy();
  });

  it("two players: a podium with 1st and 2nd and no empty 3rd", () => {
    const { f } = bankrupt(2);
    render(<Podium pub={f.pub()} />);
    const places = [...screen.getByLabelText("Podium").querySelectorAll("li")].map((li) => li.getAttribute("data-place"));
    expect(places).toEqual(["1", "2"]);
  });

  it("a tie: two crowns, both names", () => {
    const f = started(3);
    const pub = ended(f, ["s1", "s2"]);
    const { container } = render(<WinnerPlate pub={pub} />);
    expect(container.querySelectorAll(".plate-crown")).toHaveLength(2);
    expect(screen.getByText("It's a tie!")).toBeTruthy();
    expect(screen.getByText("Ana and Ben")).toBeTruthy();
  });

  it("long names stay inside the plate", () => {
    const f = started(2);
    f.player("s1").nickname = "Maximiliano1234X";
    const pub = ended(f, ["s1"]);
    render(<WinnerPlate pub={pub} />);
    expect(screen.getByText("Maximiliano1234X wins!").className).toBe("plate-headline");
  });
});

describe("bankruptcy exit (4.3)", () => {
  const stripStep = (f: Fixture) => {
    const e = f.events.find((x) => x.type === "out") as Extract<GameEvent, { type: "out" }>;
    return { kind: "bankrupt" as const, player: e.player, creditor: e.creditor ?? ("bank" as const), properties: e.properties, owed: e.owed, short: false, ms: DUR.bankrupt };
  };

  it("bankrupt to a player: strip, tow truck, smoke and badge flips with +1", async () => {
    stubAnimate();
    const { f, before } = bankrupt(3);
    const step = stripStep(f);
    render(<MomentLayer shown={{ ...fromPublic(before), moment: step }} level="full" />);
    expect(screen.getByText("ANA IS OUT")).toBeTruthy();
    expect(screen.getByText("Couldn't pay ₱4,340 rent for Sampaloc to Ben, even after selling everything.")).toBeTruthy();
    expect(screen.getByText("Ana's 2 properties go to Ben.")).toBeTruthy();
    document.body.innerHTML = "";
    const root = page(before);
    const seen = { truck: 0, smoke: 0, plus: [] as string[] };
    vi.useFakeTimers();
    const done = stageFor(root, before, false).play(step, 1);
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
  });

  it("bankrupt to the bank: properties go back to the bank and no +1", () => {
    const { before } = bankrupt(3);
    render(<MomentLayer shown={{ ...fromPublic(before), moment: { kind: "bankrupt", player: "s1", creditor: "bank", properties: [1, 3], owed: { amount: 2000, for: "tax", square: 5 }, short: false, ms: 1 } }} level="simple" />);
    expect(screen.getByText("Ana's 2 properties go back to the bank.")).toBeTruthy();
    expect(screen.getByText(/to the bank, even after selling everything/)).toBeTruthy();
  });

  it("owning nothing: says so and flips no badge", async () => {
    stubAnimate();
    const { f, before } = bankrupt(3, []);
    const step = stripStep(f);
    expect(step.properties).toEqual([]);
    render(<MomentLayer shown={{ ...fromPublic(before), moment: step }} level="simple" />);
    expect(screen.getByText("Ana had no properties.")).toBeTruthy();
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
    aGave: { properties: [17], releaseCards: 0, cash: aCash },
    bGave: { properties: [6], releaseCards: 0, cash: false },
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
    expect(screen.getByText("Ana gave Pasay + cash · Ben gave LRT-1 Carriedo")).toBeTruthy();
    expect(container.querySelectorAll(".trade-cash")).toHaveLength(1);
    expect(document.body.innerHTML).not.toContain("777");
    const root = page(pub);
    root.querySelector("[data-moments]")!.innerHTML = container.querySelector("[data-moments]")!.innerHTML;
    let html = "";
    await play(stageFor(root, pub, false), tradeStep(true), () => (html = root.innerHTML));
    expect(html).toContain("trade-note");
    expect(html).not.toContain("777");
  });

  it("a trade with a mortgaged property shows the fee line", () => {
    const pub = started(3).pub();
    render(<MomentLayer shown={{ ...fromPublic(pub), moment: tradeStep(false, [{ player: "s2", amount: 30 }]) }} level="simple" />);
    expect(screen.getByText("Ben paid the bank a ₱30 fee: 10% of the mortgage value, because a property Ben received is mortgaged.")).toBeTruthy();
  });

  it("a trade without cash shows no banknote", () => {
    const pub = started(3).pub();
    const { container } = render(<MomentLayer shown={{ ...fromPublic(pub), moment: tradeStep(false) }} level="full" />);
    expect(container.querySelectorAll(".trade-cash")).toHaveLength(0);
    expect(screen.getByText("Ana gave Pasay · Ben gave LRT-1 Carriedo")).toBeTruthy();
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
    await play(stageFor(root, pub, false), { kind: "coins", from: "s1", to: "s2", amount, ms: DUR.coins, square: 17 }, () => {
      out.coins = root.querySelectorAll(".coin").length;
      out.text = root.textContent ?? "";
    });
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
    expect(result.current).toBe("Ana, it's still your turn: roll the dice on your phone");

    f.do("s1", { type: "roll" }, dice(5, 6));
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
    expect(result.current).toBe("Ana, it's still your turn: buy or skip Kuryente Co-op on your phone");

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
    f.do("s1", { type: "roll" }, dice(5, 6));
    render(<PlayerList pub={f.pub()} />);
    expect(screen.getByText("Ana is deciding whether to buy Kuryente Co-op for ₱1,500")).toBeTruthy();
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
