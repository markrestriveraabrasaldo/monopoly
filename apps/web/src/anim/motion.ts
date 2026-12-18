import type { MotionLevel } from "./plan";

const KEY = "mte:motion";

export function supportsAnimation(): boolean {
  return typeof Element !== "undefined" && typeof (Element.prototype as Partial<Element>).animate === "function";
}

export function prefersReducedMotion(): boolean {
  try {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** The motion level a board starts with: what was chosen on this browser, else what the device can do. */
export function initialMotion(): MotionLevel {
  if (!supportsAnimation()) return "off";
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    // storage blocked
  }
  if (stored === "full" || stored === "simple" || stored === "off") return stored === "full" && prefersReducedMotion() ? "simple" : stored;
  return prefersReducedMotion() ? "simple" : "full";
}

export function saveMotion(level: MotionLevel): void {
  try {
    localStorage.setItem(KEY, level);
  } catch {
    // storage blocked
  }
}

/** A typical frame above this, in each of `SLOW_WINDOWS` checks in a row, means the screen cannot keep up. */
export const SLOW_FRAME_MS = 40;
/** A typical frame above this means a screen that is a little slow: Full leaves out its small extras. */
export const TRIM_FRAME_MS = 25;
/** One check covers this much motion. */
export const SLOW_WINDOW_MS = 2000;
export const SLOW_WINDOWS = 3;
/** Nothing is judged this soon after the page opened, while pictures and fonts are still arriving. */
export const SETTLE_MS = 3000;
/** A gap this long is a sleeping or hidden screen, not a slow one. */
const GAP_MS = 1000;

/** The middle value: one long hiccup does not move it. */
export function median(values: readonly number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** What the last full check measured. */
export interface Smoothness {
  typicalMs: number;
  slowestMs: number;
}

/**
 * Watches frame times while something is moving. Each check uses the typical frame; three slow checks in a row
 * report once, then counting starts again, so a board that is still slow is reported again later.
 */
export class FrameMonitor {
  latest: Smoothness | null = null;
  private window: number[] = [];
  private total = 0;
  private slowInARow = 0;
  /** `limit` is the typical frame that counts as slow now: lower before the extras are trimmed. */
  constructor(
    private onSlow: (seen: Smoothness) => void,
    private limit: () => number = () => SLOW_FRAME_MS,
  ) {}

  /** Feed the time since the previous frame, only while animating. */
  frame(deltaMs: number): void {
    if (!(deltaMs > 0)) return;
    if (deltaMs > GAP_MS) return this.skip();
    this.window.push(deltaMs);
    this.total += deltaMs;
    if (this.total < SLOW_WINDOW_MS) return;
    const seen = { typicalMs: median(this.window), slowestMs: Math.max(...this.window) };
    this.latest = seen;
    this.skip();
    this.slowInARow = seen.typicalMs > this.limit() ? this.slowInARow + 1 : 0;
    if (this.slowInARow < SLOW_WINDOWS) return;
    this.slowInARow = 0;
    this.onSlow(seen);
  }

  /** Drops the unfinished check: the screen was hidden, asleep, paused or still loading. */
  skip(): void {
    this.window = [];
    this.total = 0;
  }

  /** Starts the count of slow checks again, after the amount of motion changed. */
  restart(): void {
    this.skip();
    this.slowInARow = 0;
  }
}
