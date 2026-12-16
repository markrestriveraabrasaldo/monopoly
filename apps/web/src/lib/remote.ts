import { useEffect } from "react";

/** Lets a TV remote use the shared screens: arrows move between buttons, OK presses, Back closes what is open. */

export type Direction = "left" | "right" | "up" | "down";
const ARROWS: Record<number, Direction> = { 37: "left", 38: "up", 39: "right", 40: "down" };
/** Back on an LG remote. On other TVs and on a keyboard, Escape does the same. */
const BACK = 461;

const CONTROLS = "button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled)";
/** What Back closes. While one of the first two is open, the arrows stay inside it. */
const DIALOGS = '[role="dialog"]';
const CLOSABLE = `${DIALOGS}, .settings-pop, .tour-buttons`;

type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

/**
 * The nearest box that way, or -1. Something straight ahead wins over something closer but off to the side.
 */
export function nearest(from: Box, boxes: readonly Box[], dir: Direction): number {
  let best = -1;
  let bestScore = Infinity;
  const across = dir === "up" || dir === "down";
  boxes.forEach((b, i) => {
    const ahead = { left: from.left - b.right, right: b.left - from.right, up: from.top - b.bottom, down: b.top - from.bottom }[dir];
    const middle = (x: Box) => (across ? x.top + x.bottom : x.left + x.right) / 2;
    const forward = dir === "left" || dir === "up" ? middle(from) - middle(b) : middle(b) - middle(from);
    // Boxes may touch or overlap a little; what counts is that its middle lies that way.
    if (forward <= 1 || ahead < -forward) return;
    const aside = across ? Math.max(0, b.left - from.right, from.left - b.right) : Math.max(0, b.top - from.bottom, from.top - b.bottom);
    const drift = across ? Math.abs(b.left + b.right - from.left - from.right) : Math.abs(b.top + b.bottom - from.top - from.bottom);
    const score = Math.max(0, ahead) + aside * 5 + drift * 0.1;
    if (score < bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}

/** Everything that can be pressed now: shown, switched on, and not under something else. */
export function reachable(root: ParentNode = document): HTMLElement[] {
  const dialog = [...root.querySelectorAll<HTMLElement>(DIALOGS)].at(-1);
  return [...(dialog ?? root).querySelectorAll<HTMLElement>(CONTROLS)].filter((el) => {
    if (el.closest("[inert], [aria-hidden='true']")) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden") return false;
    const x = (r.left + r.right) / 2;
    const y = (r.top + r.bottom) / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true; // off the screen: choosing it scrolls there
    const top = document.elementFromPoint(x, y);
    return !top || el.contains(top) || top.contains(el);
  });
}

/** The choice went away (a menu closed, a button changed): what now stands where it was, if anything does. */
function near(last: Box, all: readonly HTMLElement[]): HTMLElement | undefined {
  const apart = (el: HTMLElement) => {
    const b = el.getBoundingClientRect();
    return Math.hypot(b.left + b.right - last.left - last.right, b.top + b.bottom - last.top - last.bottom) / 2;
  };
  const closest = all.reduce<HTMLElement | undefined>((a, b) => (a && apart(a) <= apart(b) ? a : b), undefined);
  return closest && apart(closest) < innerWidth / 8 ? closest : undefined;
}

/** Moves the choice and returns it, or null when there is nothing that way. `last` is where the choice was before. */
export function move(dir: Direction, last: Box | null = null): HTMLElement | null {
  const all = reachable();
  const now = all.find((el) => el === document.activeElement);
  let next: HTMLElement | undefined;
  if (now) {
    const others = all.filter((el) => el !== now);
    next = others[nearest(now.getBoundingClientRect(), others.map((el) => el.getBoundingClientRect()), dir)];
  } else next = (last && near(last, all)) ?? all.find((el) => el.classList.contains("primary")) ?? all[0];
  next?.focus();
  return next ?? null;
}

/** One listener that does nothing until a button on the remote or keyboard is pressed. */
export function useRemote(): void {
  useEffect(() => {
    const root = document.documentElement;
    let last: Box | null = null;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.keyCode === BACK) {
        if (!document.querySelector(CLOSABLE)) return; // nothing open: the TV goes back as usual
        e.preventDefault();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return;
      }
      const dir = ARROWS[e.keyCode];
      if (!dir) return;
      // The ring is for the remote; a mouse or a finger takes it away again.
      root.dataset.remote = "";
      const chosen = move(dir, last);
      if (!chosen) return;
      e.preventDefault();
      last = chosen.getBoundingClientRect();
    };
    const pointer = () => delete root.dataset.remote;
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", pointer);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", pointer);
      pointer();
    };
  }, []);
}
