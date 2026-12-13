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

/** Average frame time above this, over at least `windowMs` of animation, means the screen cannot keep up. */
export const SLOW_FRAME_MS = 40;
export const SLOW_WINDOW_MS = 2000;

/** Watches frame times while something is moving and reports once when the screen is too slow. */
export class FrameMonitor {
  private total = 0;
  private frames = 0;
  private fired = false;
  constructor(private onSlow: () => void) {}

  /** Feed the time since the previous frame, only while animating. */
  frame(deltaMs: number): void {
    if (this.fired || !(deltaMs > 0) || deltaMs > 1000) return;
    this.total += deltaMs;
    this.frames++;
    if (this.total >= SLOW_WINDOW_MS) {
      if (this.total / this.frames > SLOW_FRAME_MS) {
        this.fired = true;
        this.onSlow();
      }
      this.total = 0;
      this.frames = 0;
    }
  }
}
