import { act as rAct, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { CashCounter, COUNT_MS } from "../src/phone/CashCounter";
import { GameButton } from "../src/phone/GameButton";
import { DICE_REVEAL_MS, Hand, OwnedSigns } from "../src/phone/Hand";
import { TURN_VIBRATION, useTurnPulse } from "../src/phone/useTurnPulse";
import { renderHook } from "@testing-library/react";
import { fakeAct, started, place } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

function setReducedMotion(on: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: on && q.includes("reduce"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => setReducedMotion(false));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("touch feedback (phone-presentation)", () => {
  it("an unavailable button stays pressable, wiggles, says why and sends nothing", () => {
    const press = vi.fn();
    const refused = vi.fn();
    render(
      <GameButton unavailable reason="It's not your turn." onPress={press} onRefused={refused}>
        Roll dice
      </GameButton>,
    );
    const b = btn("Roll dice");
    expect(b.disabled).toBe(false);
    expect(b.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(b);
    expect(press).not.toHaveBeenCalled();
    expect(refused).toHaveBeenCalledWith("It's not your turn.");
    expect(b.className).toContain("refused");
  });

  it("an available button acts at once on the first press", () => {
    const press = vi.fn();
    render(<GameButton onPress={press}>End turn</GameButton>);
    fireEvent.click(btn("End turn"));
    expect(press).toHaveBeenCalledTimes(1);
    expect(btn("End turn").hasAttribute("aria-disabled")).toBe(false);
  });

  it("tapping Roll out of turn shows the reason and sends no action", () => {
    const f = started(3);
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s2")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Roll dice"));
    expect(screen.getByRole("alert").textContent).toBe("It's not your turn.");
    expect(act).not.toHaveBeenCalled();
  });

  it("a second tap while a roll is on its way sends nothing more", async () => {
    const f = started(3);
    let release!: () => void;
    const act = vi.fn(() => new Promise<{ ok: true }>((r) => (release = () => r({ ok: true }))));
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Roll dice"));
    fireEvent.click(btn("Roll dice"));
    expect(act).toHaveBeenCalledTimes(1);
    await rAct(async () => release());
  });
});

describe("dice reveal", () => {
  it("shakes for about 1.2 s before showing the player's own roll", async () => {
    vi.useFakeTimers();
    const f = started(3);
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Roll dice"));
    expect(screen.getByText("Rolling…")).toBeTruthy();
    expect(btn("Roll dice").className).toContain("shaking");
    await rAct(async () => vi.advanceTimersByTime(DICE_REVEAL_MS - 100));
    expect(screen.queryByText("Rolling…")).toBeTruthy();
    await rAct(async () => vi.advanceTimersByTime(200));
    expect(screen.queryByText("Rolling…")).toBeNull();
    expect(DICE_REVEAL_MS).toBeGreaterThanOrEqual(1000);
    expect(DICE_REVEAL_MS).toBeLessThanOrEqual(1500);
  });

  it("calm mode shows the roll without shaking", async () => {
    setReducedMotion(true);
    const f = started(3);
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Roll dice"));
    expect(screen.queryByText("Rolling…")).toBeNull();
    expect(btn("Roll dice").className).not.toContain("shaking");
  });
});

describe("cash counter", () => {
  it("counts to the new amount and lands exactly on it", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<CashCounter value={15_000} />);
    rerender(<CashCounter value={13_500} />);
    const cash = screen.getByLabelText("Your cash");
    expect(cash.className).toContain("down");
    await rAct(async () => vi.advanceTimersByTime(COUNT_MS / 2));
    const mid = Number(cash.textContent!.replace(/[^\d]/g, ""));
    expect(mid).toBeLessThan(15_000);
    expect(mid).toBeGreaterThan(13_500);
    await rAct(async () => vi.advanceTimersByTime(COUNT_MS));
    expect(cash.textContent).toBe("₱13,500");
  });

  it("calm mode changes the number at once", () => {
    setReducedMotion(true);
    const { rerender } = render(<CashCounter value={15_000} />);
    rerender(<CashCounter value={16_000} />);
    expect(screen.getByLabelText("Your cash").textContent).toBe("₱16,000");
  });
});

describe("property signs", () => {
  it("draws each owned property as a sign with its landmark, and stamps a new one", () => {
    const { container, rerender } = render(<OwnedSigns owned={[{ index: place("Sampaloc"), level: 0, mortgaged: false }]} />);
    const sign = container.querySelector(`[data-sign="${place("Sampaloc")}"]`)!;
    expect(sign.textContent).toContain("Sampaloc");
    expect(sign.querySelector("svg")).toBeTruthy();
    rerender(
      <OwnedSigns
        owned={[
          { index: place("Sampaloc"), level: 1, mortgaged: false },
          { index: place("Tondo"), level: 0, mortgaged: true },
        ]}
      />,
    );
    expect(container.querySelector('[data-sign="1"]')!.className).toContain("stamped");
    expect(container.querySelector('[data-sign="1"]')!.className).toContain("mortgaged");
    expect(container.querySelector(`[data-sign="${place("Sampaloc")}"] .new-house`)).toBeTruthy();
  });

  it("the hand shows signs for what the player owns", async () => {
    const f = started(3).rollTo("s1", "Sampaloc").do("s1", { type: "buy", confirmed: true });
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    await waitFor(() => expect(document.querySelector(`[data-sign="${place("Sampaloc")}"]`)).toBeTruthy());
  });
});

describe("turn pulse", () => {
  it("buzzes once and pulses when the turn starts, not on every update", () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const { result, rerender } = renderHook(({ mine }) => useTurnPulse(mine, false), { initialProps: { mine: false } });
    expect(result.current).toEqual({ pulse: false, sign: false });
    rerender({ mine: true });
    expect(vibrate).toHaveBeenCalledWith(TURN_VIBRATION);
    expect(result.current).toEqual({ pulse: true, sign: true });
    rerender({ mine: true });
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("works on a phone with no vibration", () => {
    Object.defineProperty(navigator, "vibrate", { value: undefined, configurable: true });
    const { result, rerender } = renderHook(({ mine }) => useTurnPulse(mine, false), { initialProps: { mine: false } });
    rerender({ mine: true });
    expect(result.current).toEqual({ pulse: true, sign: true });
  });

  it("calm mode buzzes and shows the sign but does not pulse", () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const { result, rerender } = renderHook(({ mine }) => useTurnPulse(mine, true), { initialProps: { mine: false } });
    rerender({ mine: true });
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual({ pulse: false, sign: true });
  });
});
