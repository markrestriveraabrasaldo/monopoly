import { useEffect, useState } from "react";
import { isTv } from "./screenInfo";

/** Lets a TV remote use the shared screens: arrows move between buttons, OK presses, Back closes what is open. */

export type Direction = "left" | "right" | "up" | "down";
const ARROWS: Record<number, Direction> = { 37: "left", 38: "up", 39: "right", 40: "down" };
/** Back on an LG remote. On other TVs and on a keyboard, Escape does the same. */
const BACK = 461;

const CONTROLS = "button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled)";
/** What Back closes. While one of the first two is open, the arrows stay inside it. */
const DIALOGS = '[role="dialog"]';
const CLOSABLE = `${DIALOGS}, .settings-pop, .tour-buttons, .home-lang`;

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
    const step = (to: readonly HTMLElement[]) => to[nearest(now.getBoundingClientRect(), to.map((el) => el.getBoundingClientRect()), dir)];
    // A volume's two buttons stand apart with the bars between them; a row above or below may be closer.
    const pair = dir === "left" || dir === "right" ? now.closest(".volume") : null;
    next = (pair && step(others.filter((el) => pair.contains(el)))) ?? step(others);
  } else next = (last && near(last, all)) ?? begin(all);
  next?.focus();
  return next ?? null;
}

/** Where to begin on a screen: the button marked `data-first`, then the main one, then the first. */
const begin = (all: readonly HTMLElement[]): HTMLElement | undefined => all.find((el) => "first" in el.dataset) ?? all.find((el) => el.classList.contains("primary")) ?? all[0];

/**
 * YouTube's video is a page of its own: while it has the keys, the board gets none. If it is removed then, an LG TV
 * gives them to nobody until someone clicks, so the board takes them back first.
 */
export function leaveVideo(): void {
  const at = document.activeElement;
  if (at?.tagName !== "IFRAME") return;
  (at as HTMLElement).blur();
  window.focus();
}

/** How long after a change the choice is checked: pages load, questions open and the TV's browser redraws at their own pace. */
const SETTLE_MS = [50, 300, 900, 2500];

/**
 * Nothing runs until a button on the remote or keyboard is pressed. Once one is, or on a TV from the start, there is
 * always a chosen button: a TV's browser needs one to move into from its own address bar.
 */
export function useRemote(): void {
  useEffect(() => {
    const root = document.documentElement;
    let last: Box | null = null;
    let chosen: HTMLElement | null = null;
    let timers: ReturnType<typeof setTimeout>[] = [];
    // The ring follows this mark, not the browser's focus: around full screen a TV can take the focus from the whole
    // page, and then the button is still the chosen one but nothing would show it.
    const choose = (el: HTMLElement) => {
      if (chosen !== el) chosen?.removeAttribute("data-chosen");
      el.dataset.chosen = "";
      chosen = el;
      last = el.getBoundingClientRect();
    };
    const keep = () => {
      if (root.dataset.remote === undefined) return;
      const all = reachable();
      const now = all.find((el) => el === document.activeElement);
      if (now) {
        // The page itself lost the keys: let go and take hold again, so the TV sends them here.
        if (!document.hasFocus()) {
          window.focus();
          now.blur();
          now.focus();
        }
        return choose(now);
      }
      const next = all.find((el) => el === chosen) ?? all.find((el) => "first" in el.dataset) ?? (last && near(last, all)) ?? begin(all);
      if (!next) return;
      next.focus();
      choose(next);
    };
    const settle = () => {
      timers.forEach(clearTimeout);
      timers = SETTLE_MS.map((ms) => setTimeout(keep, ms));
    };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.keyCode === BACK) {
        if (!document.querySelector(CLOSABLE)) return; // nothing open: the TV goes back as usual
        e.preventDefault();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return settle();
      }
      // OK or Back may change the screen under the chosen button.
      if (e.key === "Enter" || e.key === "Escape") return settle();
      const dir = ARROWS[e.keyCode];
      if (!dir) return;
      timers.forEach(clearTimeout);
      // The ring is for the remote; a mouse or a finger takes it away again.
      root.dataset.remote = "";
      const el = move(dir, last);
      if (!el) return;
      e.preventDefault();
      choose(el);
    };
    const pointer = (e: Event) => {
      // Some TVs send OK as a click on the chosen button.
      if (root.dataset.remote !== undefined && chosen?.isConnected && chosen.contains(e.target as Node)) return settle();
      delete root.dataset.remote;
    };
    // Full screen takes the keys away from the page on some TVs, and coming back from the address bar can too.
    const back = () => {
      if (root.dataset.remote === undefined) return;
      window.focus();
      settle();
    };
    // The video took the keys, after a click on it or by itself. A click on it has already counted.
    const tv = isTv(navigator.userAgent);
    let leaving: ReturnType<typeof setTimeout> | undefined;
    const taken = () => {
      if (!tv) return;
      clearTimeout(leaving);
      leaving = setTimeout(() => {
        if (document.activeElement?.tagName !== "IFRAME") return;
        leaveVideo();
        root.dataset.remote = "";
        settle();
      }, SETTLE_MS[0]);
    };
    window.addEventListener("blur", taken);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", pointer);
    document.addEventListener("fullscreenchange", back);
    window.addEventListener("focus", settle);
    if (tv) root.dataset.remote = "";
    back();
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(leaving);
      window.removeEventListener("blur", taken);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", pointer);
      document.removeEventListener("fullscreenchange", back);
      window.removeEventListener("focus", settle);
    };
  }, []);
}

/** Going into full screen takes the keys away for about three seconds on an LG TV; after this long they are lost. */
const LOST_MS = 4000;
/** After full screen ends an LG TV does not give them back at all, so that is worth saying sooner. */
const LOST_AFTER_EXIT_MS = 1000;

/**
 * On a TV: whether its browser keeps the remote for itself, as LG's does after an address is typed and after full
 * screen ends ("lost": no page can take it back, tried on a 2024 LG TV, but one click with the pointer does), or
 * only for a moment, while the TV goes into full screen ("wait").
 */
export function useKeysLost(): "wait" | "lost" | null {
  const [state, setState] = useState<"wait" | "lost" | null>(null);
  useEffect(() => {
    if (!isTv(navigator.userAgent)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = (e?: Event) => {
      clearTimeout(timer);
      if (document.hasFocus()) return setState(null);
      const switched = e?.type === "fullscreenchange";
      const entered = switched && !!document.fullscreenElement;
      if (entered) setState("wait");
      timer = setTimeout(() => setState(document.hasFocus() ? null : "lost"), switched && !entered ? LOST_AFTER_EXIT_MS : LOST_MS);
    };
    window.addEventListener("focus", check);
    window.addEventListener("blur", check);
    document.addEventListener("fullscreenchange", check);
    check();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("blur", check);
      document.removeEventListener("fullscreenchange", check);
    };
  }, []);
  return state;
}
