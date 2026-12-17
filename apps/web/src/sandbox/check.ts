/**
 * What looks wrong on one screen, in plain words. Only a hint: a person decides. While things still move
 * (`settled` is false), what is wholly outside is left alone: it is usually waiting there to slide in.
 */
export function problemsIn(win: Window, board: boolean, settled = true): string[] {
  const doc = win.document;
  const out = new Set<string>();
  const W = doc.documentElement.clientWidth;
  const H = win.innerHeight;
  const root = doc.scrollingElement;
  if (root && root.scrollWidth > W + 2) out.add(`The page is ${root.scrollWidth - W} px wider than the screen`);
  if (board && root && root.scrollHeight > H + 2) out.add(`The board is ${root.scrollHeight - H} px taller than the screen`);
  // The TV's history drops its oldest lines below its edge on purpose.
  for (const el of doc.body.querySelectorAll<HTMLElement>("*")) {
    if (el.closest("svg, style, script, option, [aria-hidden='true'], [inert], .visually-hidden, .sr-only, .history")) continue;
    const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent?.trim());
    if (!nodes.length) continue;
    const style = win.getComputedStyle(el);
    if (style.visibility === "hidden" || faded(el, win)) continue;
    const range = doc.createRange();
    range.setStartBefore(nodes[0]!);
    range.setEndAfter(nodes.at(-1)!);
    const r = range.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const words = nodes.map((n) => n.textContent!.trim()).join(" ");
    const said = `“${words.length > 40 ? `${words.slice(0, 40)}…` : words}”`;
    if (!settled && (r.left >= W || r.right <= 0 || r.top >= H || r.bottom <= 0)) continue;
    // A line of text is taller than its letters, so a little may stick out at the top and bottom.
    const spare = Math.max(3, (parseFloat(style.fontSize) || 16) * 0.3);
    const box = hidingBox(el, win);
    if (box === "scrolls") continue;
    if (box && (r.left < box.left - 2 || r.right > box.right + 2 || r.top < box.top - spare || r.bottom > box.bottom + spare)) {
      // Names that are too long are made to end in "…".
      if (!shortened(el, win)) out.add(`${said} is cut off`);
    } else if (!box && (r.left < -2 || r.right > W + 2 || (board && (r.top < -spare || r.bottom > H + spare)))) out.add(`${said} goes off the screen`);
  }
  return [...out].slice(0, 12);
}

function faded(el: Element, win: Window): boolean {
  for (let e: Element | null = el; e; e = e.parentElement) if (Number(win.getComputedStyle(e).opacity) < 0.15) return true;
  return false;
}

function shortened(el: Element, win: Window): boolean {
  for (let e: Element | null = el, i = 0; e && i < 3; e = e.parentElement, i++) {
    const s = win.getComputedStyle(e);
    if (s.textOverflow === "ellipsis" || (s.webkitLineClamp && s.webkitLineClamp !== "none")) return true;
  }
  return false;
}

/** The nearest box, the element itself first, that hides what is outside it; "scrolls" when a person can get to it. */
function hidingBox(el: Element, win: Window): DOMRect | "scrolls" | null {
  for (let e: Element | null = el; e && e !== el.ownerDocument.body; e = e.parentElement) {
    const s = win.getComputedStyle(e);
    if (/auto|scroll/.test(s.overflowX + s.overflowY)) return "scrolls";
    if (/hidden|clip/.test(s.overflowX + s.overflowY)) return e.getBoundingClientRect();
  }
  return null;
}
