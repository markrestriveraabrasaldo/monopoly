import { manilaContent as C, type PublicView } from "@mte/engine";
import { textOn } from "../art/palette";
import { tokenArt, fallbackToken } from "../art/drawings";
import { banknote, coin, crown, FIESTA, releaseKey, towTruck, type Drawing } from "../art/moments";
import { CORNER, TRACK } from "../board/geometry";
import { money, nameOf, releaseCardText, setColor, squareName, tokenOf } from "../lib/format";
import { bankruptFlipMs, coinCount, DUR, type Step } from "./plan";

/**
 * The motion of the big moments, as in the samples the owner approved. Sizes are written for a
 * 1920 by 1080 screen, where the board is 1038 px wide, and scaled by `u` for any other. Each effect
 * adds its own short-lived elements to the whole-screen layer and removes them when it ends; the
 * words are drawn by React. At Simple the state changes (badges, tags), a few coins and the winner's confetti play;
 * on a calm board nothing travels.
 */

export interface MomentCtx {
  simple: boolean;
  /** Plain fades only: motion is off, or the device asks for less of it. */
  calm: boolean;
  /** A slow screen keeps every main animation but fewer small extras. Asked as it plays, so it can change midway. */
  trimmed: () => boolean;
  /** What the board showed when the step began. */
  view: PublicView | null;
  /** Lets the board draw part of the step's result now: these squares' new owners, or the player being out. */
  reveal: (part: { squares?: number[]; out?: boolean }) => void;
}

/** The board's width in the approved samples. */
const BOARD_PX = 1038;

const svg = (d: Drawing) => `<svg viewBox="${d.vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${d.art}</svg>`;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const qs = (root: ParentNode, sel: string) => root.querySelector<HTMLElement>(sel);

interface Motion {
  done: Promise<void>;
  cancel: () => void;
}

/** Plays keyframes and keeps the last one, unless told otherwise. Does nothing where motion is not supported. */
function play(el: Element | null, frames: Keyframe[], o: KeyframeAnimationOptions): Motion {
  if (!el || typeof (el as HTMLElement).animate !== "function") return { done: Promise.resolve(), cancel: () => {} };
  const a = (el as HTMLElement).animate(frames, { fill: "both", ...o });
  return {
    done: a.finished.then(
      () => undefined,
      () => undefined,
    ),
    cancel: () => a.cancel?.(),
  };
}

function make(parent: HTMLElement, cls: string, html = ""): HTMLElement {
  const el = document.createElement("div");
  el.className = cls;
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = html;
  parent.appendChild(el);
  return el;
}

/** Names come from players, so they only ever go in as text. */
function makeText(parent: HTMLElement, cls: string, text: string): HTMLElement {
  const el = make(parent, cls);
  el.textContent = text;
  return el;
}

const colorOf = (view: PublicView | null, id: string) => tokenOf(view?.players.find((p) => p.id === id)?.token ?? "")?.color ?? "#555";

function vehicle(view: PublicView | null, id: string): string {
  const p = view?.players.find((q) => q.id === id);
  const draw = p ? tokenArt[p.token] : undefined;
  const c = colorOf(view, id);
  return `<svg viewBox="0 0 140 90" aria-hidden="true" focusable="false">${draw ? draw(c) : fallbackToken(c)}</svg>`;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The whole-screen layer, the scale, and boxes measured from the layer's corner. */
function space(root: HTMLElement, layerSel = "[data-fx]") {
  const layer = qs(root, layerSel);
  const board = qs(root, "[data-board]");
  if (!layer || !board) return null;
  const base = layer.getBoundingClientRect();
  const box = (el: Element | null): Box | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left - base.left, top: r.top - base.top, width: r.width, height: r.height };
  };
  return { layer, board, box, u: board.clientWidth / BOARD_PX || 1, width: base.width, square: (i: number) => qs(root, `[data-square="${i}"]`) };
}
type Space = NonNullable<ReturnType<typeof space>>;

const place = (el: HTMLElement, x: number, y: number) => {
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
};

const glow = (c: string, u: number) => `0 0 0 ${5 * u}px ${c}, 0 0 ${24 * u}px ${6 * u}px ${c}`;

/** Lights a square up: the glow is drawn once as a layer of its own and fades in and out, so the square is not repainted. */
function glowSquare(square: HTMLElement | null, shadow: string, fade: Keyframe[], o: KeyframeAnimationOptions): Promise<void> {
  if (!square) return Promise.resolve();
  const el = make(square, "square-glow");
  el.style.boxShadow = shadow;
  return play(el, fade, o).done.then(() => el.remove());
}

/** How long one badge takes to grow, turn over and shrink back. */
const FLIP_MS = 800;

/** Where the owner's badge is on a square, and how big it is next to the big one that turns. */
function badgeSpot(s: Space, sq: number): { x: number; y: number; scale: number } | null {
  const r = s.box(s.square(sq));
  if (!r) return null;
  const b = s.box(qs(s.square(sq)!, ".owner"));
  if (!b?.width) return { x: r.left + r.width / 2, y: r.top + r.height / 2, scale: 0.5 };
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, scale: b.width / (44 * s.u) };
}

/**
 * The owner's badge on a square grows, turns from one player to the other, and shrinks back into its place, while
 * the square glows. The small badge is hidden meanwhile, so there is only ever one initial on the square.
 */
function flipBadge(s: Space, fx: HTMLElement, sq: number, from: string, to: string, ctx: MomentCtx, at: number): Promise<void> {
  if (!s.square(sq)) return wait(at).then(() => ctx.reveal({ squares: [sq] }));
  const { u } = s;
  const square = s.square(sq)!;
  const spot = badgeSpot(s, sq)!;
  const small = `scale(${spot.scale})`;
  const name = ctx.view ? nameOf(ctx.view) : () => "";
  const made: HTMLElement[] = [];
  const badge = (id: string) => {
    const c = colorOf(ctx.view, id);
    const b = makeText(fx, "flip-badge", name(id).slice(0, 1).toUpperCase());
    b.style.background = c;
    b.style.color = textOn(c);
    b.style.opacity = "0";
    made.push(b);
    place(b, spot.x, spot.y);
    return b;
  };
  const parts: Promise<void>[] = [];
  const old = badge(from);
  parts.push(
    wait(at).then(() => {
      square.setAttribute("data-flipping", "");
      for (const b of made) b.style.opacity = "";
    }),
  );
  parts.push(play(old, [{ transform: `${small} rotateY(0)` }, { transform: "scale(1) rotateY(90deg)" }], { duration: 200, delay: at, easing: "ease-in" }).done);
  if (to !== "bank") {
    const next = badge(to);
    const turn = [
      { transform: "scale(1) rotateY(-90deg)" },
      { transform: "scale(1) rotateY(0)", offset: 0.3 },
      { transform: "scale(1) rotateY(0)", offset: 0.65 },
      { transform: `${small} rotateY(0)` },
    ];
    parts.push(play(next, turn, { duration: FLIP_MS - 200, delay: at + 200, easing: "ease-out" }).done);
    const c = colorOf(ctx.view, to);
    void glowSquare(s.square(sq), glow(c, u), [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 900, delay: at });
  }
  parts.push(wait(at + 200).then(() => ctx.reveal({ squares: [sq] })));
  // Its place is the small badge's again: the big one goes at once, not at the end of the whole scene.
  parts.push(
    wait(at + FLIP_MS).then(() => {
      square.removeAttribute("data-flipping");
      for (const b of made) b.remove();
    }),
  );
  return Promise.all(parts).then(() => undefined);
}

/** Simple motion: the small badges on the squares change one after another, with nothing else moving. */
async function simpleFlips(root: HTMLElement, squares: number[], ctx: MomentCtx): Promise<void> {
  for (const sq of squares) {
    await wait(Math.min(120, 900 / squares.length));
    ctx.reveal({ squares: [sq] });
    void play(qs(root, `[data-square="${sq}"] .owner`), [{ transform: "perspective(600px) rotateY(90deg)" }, { transform: "perspective(600px) rotateY(0deg)" }], { duration: 350, fill: "none" });
  }
}

export async function bankruptEffect(root: HTMLElement, step: Extract<Step, { kind: "bankrupt" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const s = space(root);
  if (step.short || !s) return wait(ms);
  if (ctx.simple) {
    await Promise.all([wait(300).then(() => simpleFlips(root, step.properties, ctx)).then(() => ctx.reveal({ out: true })), wait(ms)]);
    return;
  }
  const { u } = s;
  const fx = make(s.layer, "fx-moment");
  const token = qs(root, `[data-token="${step.player}"]`);
  const at = s.box(token) ?? s.box(s.square(ctx.view?.players.find((p) => p.id === step.player)?.position ?? 0))!;
  const x0 = at.left + at.width / 2;
  const y0 = at.top + at.height / 2;
  const held: Motion[] = [];
  const parts: Promise<void>[] = [wait(ms)];
  const run = (el: Element | null, frames: Keyframe[], o: KeyframeAnimationOptions) => void parts.push(play(el, frames, o).done);
  if (token) token.style.visibility = "hidden";
  try {
    // The vehicle stalls: it shudders, puffs black smoke, and a cardboard "Sira!" sign pops up.
    const veh = make(fx, "broke-car", `<div class="sira-sign">Sira!</div>${vehicle(ctx.view, step.player)}`);
    place(veh, x0 - 75 * u, y0 - 60 * u);
    const shake: Keyframe[] = [];
    for (let k = 0; k <= 12; k++) shake.push({ transform: `translate(${(k % 2 ? 3 : -3) * u}px, ${(k % 3 ? -2 : 1) * u}px) rotate(${k % 2 ? 1.5 : -1.5}deg)` });
    shake.push({ transform: `translate(0px, ${4 * u}px) rotate(0deg)` });
    run(veh, shake, { duration: 1100, delay: 500 });
    const sign = "translateX(-50%) rotate(-7deg)";
    run(qs(veh, ".sira-sign"), [{ transform: `${sign} scale(0)` }, { transform: `${sign} scale(1.15)`, offset: 0.7 }, { transform: `${sign} scale(1)` }], { duration: 400, delay: 1500 });
    for (let k = 0; k < 9; k++) {
      const p = make(fx, "smoke-puff");
      place(p, x0 + 40 * u, y0 + 10 * u);
      run(p, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 0.85, transform: "scale(.7)", offset: 0.15 }, { opacity: 0, transform: `translate(${(20 + k * 6) * u}px, ${(-90 - k * 8) * u}px) scale(2.4)` }], { duration: 1500, delay: 600 + k * 170, easing: "ease-out" });
    }
    // A tow truck drives in from the left, hooks up, and hauls the vehicle away. On the board's left side there is
    // no room for it there, so it comes from the right instead.
    const tw = 190 * u;
    const fromRight = x0 - 75 * u - tw - 10 * u < 4 * u;
    const dir = fromRight ? 1 : -1;
    const stopX = fromRight ? x0 + 75 * u + 10 * u : x0 - 75 * u - tw - 10 * u;
    const start = fromRight ? s.width + 40 * u : -tw - 40 * u;
    const away = fromRight ? s.width + 400 * u : -tw - 400 * u;
    const truck = make(fx, "tow-truck", svg(towTruck));
    truck.style.top = `${y0 - 70 * u}px`;
    const face = fromRight ? " scaleX(-1)" : "";
    run(truck, [{ transform: `translateX(${start}px)${face}` }, { transform: `translateX(${stopX}px)${face}` }], { duration: 1300, delay: 2100, easing: "cubic-bezier(.2,.7,.3,1)" });
    const chain = make(fx, "tow-chain");
    place(chain, fromRight ? stopX + tw * 0.26 - 22 * u : stopX + tw * 0.74, y0 - 18 * u);
    run(chain, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: 3500 });
    const haul: KeyframeAnimationOptions = { duration: 1900, delay: 3900, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" };
    run(truck, [{ transform: `translateX(${stopX}px)${face}` }, { transform: `translateX(${away}px)${face}` }], haul);
    run(chain, [{ transform: "translateX(0)", opacity: 1 }, { transform: `translateX(${away - stopX}px)`, opacity: 1 }], haul);
    if (fromRight) veh.style.transformOrigin = "15% 90%";
    const tip = `rotate(${-dir * 9}deg)`;
    run(veh, [{ transform: `translate(0px, ${4 * u}px) rotate(0deg)` }, { transform: `translate(0px, ${-6 * u}px) ${tip}`, offset: 0.12 }, { transform: `translate(${away - stopX}px, ${-6 * u}px) ${tip}` }], haul);
    // Their properties flip, one at a time, to the player they owed (or back to the bank).
    const each = bankruptFlipMs(step.properties.length);
    const name = ctx.view ? nameOf(ctx.view) : () => "";
    step.properties.forEach((sq, k) => {
      const t = 5900 + k * each;
      parts.push(flipBadge(s, fx, sq, step.player, step.creditor, ctx, t));
      const r = s.box(s.square(sq));
      if (!r || step.creditor === "bank") return;
      const plus = makeText(fx, "plus-one", `+1 ${name(step.creditor)}`);
      place(plus, r.left + r.width - 52 * u, r.top - 30 * u);
      run(plus, [{ opacity: 0, transform: `translateY(${10 * u}px)` }, { opacity: 1, transform: "translateY(0)", offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: `translateY(${-16 * u}px)` }], { duration: 1300, delay: t + 150 });
    });
    // Their placard goes grey, gets a BANKRUPT stamp, and drops to the bottom of the list.
    const tStamp = 5900 + step.properties.length * each + 500;
    const card = qs(root, `[data-placard="${step.player}"]`);
    if (card) {
      const list = [...(card.parentElement?.children ?? [])];
      const boxes = list.map((e) => s.box(e)!);
      const i = list.indexOf(card);
      const inGame = ctx.view?.players.filter((p) => p.inGame).length ?? list.length;
      const last = Math.max(i, Math.min(list.length, inGame) - 1);
      const r = boxes[i]!;
      const stamp = makeText(fx, "bankrupt-stamp", "BANKRUPT");
      if (card.parentElement?.classList.contains("dense")) stamp.classList.add("small");
      place(stamp, r.left + r.width * 0.62, r.top + r.height / 2);
      held.push(play(card, [{ filter: "grayscale(0) brightness(1)" }, { filter: "grayscale(1) brightness(.85)" }], { duration: 500, delay: tStamp }));
      const st = "translate(-50%,-50%) rotate(-9deg)";
      run(stamp, [{ opacity: 0, transform: `${st} scale(3)` }, { opacity: 1, transform: `${st} scale(1)` }], { duration: 260, delay: tStamp + 200, easing: "cubic-bezier(.5,0,.8,.6)" });
      const slide = (el: Element, a: Box, b: Box) => play(el, [{ translate: "0px 0px" }, { translate: `${b.left - a.left}px ${b.top - a.top}px` }], { duration: 700, delay: tStamp + 900, easing: "ease-in-out" });
      held.push(slide(card, r, boxes[last]!));
      run(stamp, [{ translate: "0px 0px" }, { translate: `${boxes[last]!.left - r.left}px ${boxes[last]!.top - r.top}px` }], { duration: 700, delay: tStamp + 900, easing: "ease-in-out" });
      for (let k = i + 1; k <= last; k++) held.push(slide(list[k]!, boxes[k]!, boxes[k - 1]!));
      parts.push(
        wait(tStamp + 1650).then(() => {
          // The list is now really in this order, so the held positions can go.
          ctx.reveal({ out: true });
          for (const h of held) h.cancel();
          stamp.remove();
        }),
      );
    }
    await Promise.all(parts);
  } finally {
    for (const h of held) h.cancel();
    if (token) token.style.visibility = "";
    fx.remove();
  }
}

/** The list of trades has no flights: the badges of its places flip one by one. */
export async function tradeListEffect(root: HTMLElement, step: Extract<Step, { kind: "tradeList" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const moved = step.deals.flatMap((d) => [...d.aGave.properties, ...d.bGave.properties]);
  await Promise.all([wait(300).then(() => simpleFlips(root, moved, ctx)), wait(ms)]);
}

/** The places of what waiting players had planned change one by one. */
export async function movesEffect(root: HTMLElement, step: Extract<Step, { kind: "moves" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const squares = [...new Set(step.by.flatMap((x) => x.did.map((m) => m.square)))];
  const change = async () => {
    await wait(300);
    for (const sq of squares) {
      ctx.reveal({ squares: [sq] });
      await wait(Math.min(250, 1800 / squares.length));
      if (!ctx.calm) void play(qs(root, `[data-square="${sq}"] .house:last-child`), [{ transform: "scale(1.5)" }, { transform: "none" }], { duration: 300, fill: "none" });
    }
  };
  await Promise.all([change(), wait(ms)]);
}

export async function tradeEffect(root: HTMLElement, step: Extract<Step, { kind: "trade" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const moved = [...step.aGave.properties, ...step.bGave.properties];
  const s = space(root);
  if (ctx.simple || !s) return void (await Promise.all([wait(300).then(() => simpleFlips(root, moved, ctx)), wait(ms)]));
  const { u } = s;
  const b = s.box(s.board)!;
  // The middle of the board, inside the ring of squares.
  const edge = (b.width * CORNER) / TRACK;
  const inner = { l: b.left + edge, r: b.left + b.width - edge, t: b.top + edge, b: b.top + b.height - edge };
  const W = inner.r - inner.l;
  const yV = inner.t + (inner.b - inner.t) * 0.5;
  const xA = inner.l + W * 0.17;
  const xB = inner.r - W * 0.17;
  const fx = make(s.layer, "fx-moment");
  const parts: Promise<void>[] = [wait(ms)];
  const fly = (el: HTMLElement, x0: number, x1: number, y: number, delay: number, arc: number) => {
    const c = "translate(-50%,-50%)";
    parts.push(
      play(
        el,
        [
          { transform: `translate(${x0}px, ${y}px) ${c} scale(.3)`, opacity: 0 },
          { transform: `translate(${x0}px, ${y}px) ${c} scale(1)`, opacity: 1, offset: 0.15 },
          { transform: `translate(${(x0 + x1) / 2}px, ${y - arc}px) ${c} rotate(${x1 > x0 ? 6 : -6}deg) scale(1.08)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${x1}px, ${y}px) ${c} scale(1)`, opacity: 1 },
        ],
        { duration: 1200, delay, easing: "ease-in-out" },
      ).done,
    );
  };
  const leave = (el: HTMLElement, x0: number, y0: number, x1: number, y1: number, scale: number, o: KeyframeAnimationOptions) =>
    void parts.push(play(el, [{ transform: `translate(${x0}px, ${y0}px) translate(-50%,-50%) scale(1)`, opacity: 1 }, { transform: `translate(${x1}px, ${y1}px) translate(-50%,-50%) scale(${scale})`, opacity: 0 }], { fill: "forwards", ...o }).done);
  try {
    const each = Math.min(100, 500 / Math.max(1, moved.length));
    let k = 0;
    for (const side of [
      { gave: step.aGave, from: step.a, to: step.b, x0: xA + 40 * u, x1: xB - 40 * u, y: yV - 20 * u, start: 900, arc: 70 * u, noteX: xB },
      { gave: step.bGave, from: step.b, to: step.a, x0: xB - 40 * u, x1: xA + 40 * u, y: yV + 70 * u, start: 1050, arc: -60 * u, noteX: xA },
    ]) {
      const n = side.gave.properties.length;
      // Several cards from one side land as a fan, so each stays visible.
      const fan = Math.min(30, 120 / Math.max(1, n - 1)) * u;
      side.gave.properties.forEach((sq, i) => {
        const def = C.squares[sq]!;
        const card = make(fx, "trade-card", `<div class="tc-stripe"></div><div class="tc-name">${squareName(sq)}</div><div class="tc-price">${"price" in def ? money(def.price) : ""}</div>${ctx.view?.properties[sq]?.mortgaged ? '<span class="tc-mortgaged">Mortgaged</span>' : ""}`);
        qs(card, ".tc-stripe")!.style.background = setColor(sq) ?? (def.kind === "utility" ? "#16a085" : "#14378a");
        const dx = (i - (n - 1) / 2) * fan;
        fly(card, side.x0 + dx, side.x1 + dx, side.y, side.start + i * Math.min(100, 200 / n), side.arc);
        // Then each card flies to its square, and the owner badge there flips to the new owner.
        const delay = 2600 + k++ * each;
        const spot = badgeSpot(s, sq);
        if (spot) leave(card, side.x1 + dx, side.y, spot.x, spot.y, 0.15, { duration: 600, delay, easing: "ease-in" });
        parts.push(flipBadge(s, fx, sq, side.from, side.to, ctx, delay + 550));
      });
      const extras: HTMLElement[] = [];
      // A banknote with no amount on it: everyone may know cash was included, never how much.
      if (side.gave.cash) extras.push(make(fx, "trade-note", svg(banknote)));
      if (side.gave.releaseCards) extras.push(make(fx, "trade-card release", `${svg(releaseKey)}<div class="tc-name">${releaseCardText(side.gave.releaseCards)}</div>`));
      extras.forEach((el, i) => {
        const y = side.from === step.a ? yV + (150 + i * 55) * u : yV - (115 + i * 55) * u;
        fly(el, side.x0, side.x1, y, 1250 + i * 80, 40 * u);
        leave(el, side.x1, y, side.noteX, y, 0.5, { duration: 400, delay: 2700 });
      });
    }
    await Promise.all(parts);
  } finally {
    fx.remove();
  }
}

/**
 * Drawn coins stream from the payer's card to the payee's, the payer's card shows the amount leaving and
 * the payee's the amount arriving; rent also lights the square with the amount. The game goes on after
 * `ms` while the last coins land, so a payment never slows a turn down.
 */
export function coinsEffect(root: HTMLElement, step: Extract<Step, { kind: "coins" }>, ms: number, ctx: MomentCtx, pop: Promise<void>): Promise<void> {
  const s = space(root);
  const spot = (id: string) => qs(root, id === "bank" ? "[data-bank]" : `[data-placard="${id}"]`);
  const pc = spot(step.from);
  const oc = spot(step.to);
  // Cut short (the game ended, or the board is catching up from far behind): no effect.
  if (!s || !pc || !oc || ms < 100) return pop;
  const { u } = s;
  const f = Math.min(1, ms / DUR.coins);
  const t = (n: number) => Math.round(n * f);
  const pr = s.box(pc)!;
  const or = s.box(oc)!;
  const fx = make(s.layer, "fx-moment");
  const parts: Promise<void>[] = [];
  // 1. The square says why: it glows in the owner's colour with a RENT tag.
  const square = step.square !== undefined ? s.square(step.square) : null;
  if (square) {
    const c = colorOf(ctx.view, step.to);
    const on = `0 0 0 ${5 * u}px ${c}, 0 0 ${26 * u}px ${8 * u}px ${c}`;
    square.classList.add("rent-glow");
    parts.push(glowSquare(square, on, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: t(2200) }).then(() => square.classList.remove("rent-glow")));
    const r = s.box(square)!;
    const tag = makeText(fx, "rent-tag", `RENT ${money(step.amount)}`);
    place(tag, r.left + r.width / 2, Math.max(34 * u, r.top - 6 * u));
    parts.push(play(tag, [{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0", offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: t(2200) }).done);
  }
  const pill = (cls: string, text: string, r: Box) => {
    const el = makeText(fx, `amount-pill ${cls}`, text);
    place(el, r.left + r.width * 0.56, r.top + r.height / 2);
    return el;
  };
  const plus = () => {
    if (step.to === "bank") return;
    const el = pill("plus", `+${money(step.amount)}`, or);
    parts.push(play(el, [{ opacity: 0, scale: ".5" }, { opacity: 1, scale: "1.2", offset: 0.15 }, { opacity: 1, scale: "1", offset: 0.3 }, { opacity: 1, offset: 0.8 }, { opacity: 0, translate: `0 ${-24 * u}px` }], { duration: t(1800) }).done);
  };
  // 2. The payer's card dips and shows the amount leaving.
  if (step.from !== "bank") {
    if (!ctx.simple) {
      void play(pc, [{ translate: "0 0" }, { translate: `${-8 * u}px 0` }, { translate: `${6 * u}px 0` }, { translate: `${-3 * u}px 0` }, { translate: "0 0" }], { duration: t(400), delay: t(250), fill: "none" });
      // The card blushes: a tint laid over it fades in and out, so the card itself is not repainted every frame.
      const blush = make(pc, "card-blush");
      void play(blush, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: t(1200), delay: t(250), fill: "none" }).done.then(() => blush.remove());
    }
    const minus = pill("minus", `−${money(step.amount)}`, pr);
    parts.push(play(minus, [{ opacity: 0, translate: "0 0" }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, translate: `0 ${22 * u}px` }], { duration: t(1500), delay: t(250) }).done);
  }
  if (ctx.calm) plus();
  else {
    // 3. Coins stream from payer to owner; more rent, more coins (6 to 16). Simple has a few, without sparks.
    const n = ctx.simple ? SIMPLE_COINS : coinCount(step.amount);
    const end = (id: string, r: Box) => ({ x: r.left + r.width * (id === "bank" ? 0.5 : 0.1), y: r.top + r.height / 2 });
    const a = end(step.from, pr);
    const b = end(step.to, or);
    const bank = step.from === "bank" || step.to === "bank";
    const bulge = Math.max(230 * u, Math.abs(b.y - a.y) * 0.6);
    let landed = 0;
    for (let i = 0; i < n; i++) {
      const c = make(fx, "coin", svg(coin));
      const j = (Math.random() - 0.5) * 30 * u;
      // Between two cards the coins swing out to the left; to and from the bank they go over in an arc.
      const mx = (a.x + b.x) / 2 + (bank ? 0 : -bulge) + j;
      const my = (a.y + b.y) / 2 + (bank ? -120 * u : 0) + j;
      const spin = 360 * (2 + Math.floor(Math.random() * 2));
      parts.push(
        play(
          c,
          [
            { transform: `translate(${a.x}px,${a.y}px) scale(.3) rotateY(0deg)`, opacity: 0 },
            { transform: `translate(${a.x + j}px,${a.y - 30 * u}px) scale(1) rotateY(${spin * 0.2}deg)`, opacity: 1, offset: 0.15 },
            { transform: `translate(${mx}px,${my}px) scale(1.15) rotateY(${spin * 0.6}deg)`, opacity: 1, offset: 0.55 },
            { transform: `translate(${b.x}px,${b.y}px) scale(.7) rotateY(${spin}deg)`, opacity: 1 },
          ],
          { duration: t(900), delay: t(450 + i * 70), easing: "cubic-bezier(.45,0,.35,1)" },
        ).done.then(() => {
          c.remove();
          landed++;
          if (landed === 1) plus();
          if (step.to === "bank") return;
          void play(oc, [{ scale: "1" }, { scale: "1.025" }, { scale: "1" }], { duration: 160, fill: "none" });
          for (let k = 0; k < (ctx.simple ? 0 : 2); k++) {
            const sp = make(fx, "coin-spark");
            place(sp, b.x, b.y);
            const ang = Math.random() * Math.PI * 2;
            void play(sp, [{ transform: "rotate(45deg) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(ang) * 50 * u}px,${Math.sin(ang) * 50 * u}px) rotate(45deg) scale(.2)`, opacity: 0 }], { duration: 500 }).done.then(() => sp.remove());
          }
          if (landed === n && !ctx.simple) {
            // The owner's card glows gold: the glow is drawn once beside the card and only fades.
            const halo = make(fx, "card-halo");
            Object.assign(halo.style, { left: `${or.left}px`, top: `${or.top}px`, width: `${or.width}px`, height: `${or.height}px`, boxShadow: `0 0 0 ${6 * u}px #f2c230, 0 0 ${30 * u}px ${10 * u}px rgba(242,194,48,.7)` });
            parts.push(play(halo, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 900 }).done.then(() => halo.remove()));
          }
        }),
      );
    }
  }
  const settle = async () => {
    // Landing coins add parts of their own (the plus), so wait until none are left.
    for (let seen = -1; seen !== parts.length; ) {
      seen = parts.length;
      await Promise.all(parts);
    }
    fx.remove();
  };
  void settle();
  return Promise.all([pop, wait(ms)]).then(() => undefined);
}

/** At Simple every payment has this many coins. */
export const SIMPLE_COINS = 5;

const HONKS = ["BEEP BEEP!", "PEEP PEEP!", "BUSINA!", "TOOT TOOT!", "BEEP!", "PRRT!", "HONK!", "BEEP!"];

/** How long the winner stands still on a calm board before the way to a new game shows. */
const CALM_WINNER = 4000;

/** How long the parade drives, and when it sets off. */
const DRIVE = 9500;
const SET_OFF = 500;

/**
 * The winner leads every vehicle one lap of the real squares, under the big sign, then they park up the
 * left side and honk. They stay parked until the board is left. Simple has only the confetti.
 */
export async function celebrateEffect(root: HTMLElement, step: Extract<Step, { kind: "celebrate" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const s = space(root, "[data-parade]");
  if (ctx.calm) return wait(Math.min(ms, CALM_WINNER));
  if (!s || typeof requestAnimationFrame !== "function") return wait(ms);
  if (ctx.simple) {
    fiesta(qs(root, "[data-confetti]"), ms, s.u, "simple");
    return wait(ms);
  }
  const { u, layer } = s;
  s.board.classList.add("parading");
  const order = ctx.view?.order.length ? ctx.view.order : (ctx.view?.players.map((p) => p.id) ?? step.winners);
  const ids = [...step.winners, ...order.filter((id) => !step.winners.includes(id))];
  const pts = C.squares.map((q) => {
    const r = s.box(s.square(q.index)) ?? { left: 0, top: 0, width: 0, height: 0 };
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.62 };
  });
  const track = [...pts, ...pts];
  const seg = [0];
  for (let i = 1; i < track.length; i++) seg.push(seg[i - 1]! + Math.hypot(track[i]!.x - track[i - 1]!.x, track[i]!.y - track[i - 1]!.y));
  const lapLen = seg[pts.length]!;
  const at = (d0: number) => {
    const d = Math.max(0, Math.min(d0, seg[seg.length - 1]!));
    let i = 1;
    while (i < seg.length - 1 && seg[i]! < d) i++;
    const f = (d - seg[i - 1]!) / (seg[i]! - seg[i - 1]! || 1);
    const a = track[i - 1]!;
    const b = track[i]!;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: b.x - a.x, dy: b.y - a.y, sq: (i - 1) % pts.length };
  };
  // The winner stops at the second square from the top of the left side; the others stop behind.
  const leftX = Math.min(...pts.map((q) => q.x));
  const side = pts.map((q, k) => ({ q, k })).filter(({ q }) => Math.abs(q.x - leftX) < 5 * u).sort((a, b) => a.q.y - b.q.y);
  const endWin = lapLen + seg[(side[1] ?? side[0])!.k]!;
  const GAP = 185 * u;
  // Pull away, cruise at a steady speed, then brake smoothly to a stop.
  const A = 0.14;
  const D = 0.22;
  const vmax = 1 / (1 - A / 2 - D / 2);
  const ease = (t: number) => (t < A ? (vmax * t * t) / (2 * A) : t < 1 - D ? vmax * (t - A / 2) : 1 - (vmax * (1 - t) * (1 - t)) / (2 * D));
  const cars = ids.map((id, i) => {
    const win = step.winners.includes(id);
    const el = make(layer, `parade-car${win ? " winner" : ""}`, `${win ? `<div class="parade-crown">${svg(crown)}</div>` : ""}<div class="parade-beep">${HONKS[i % HONKS.length]}</div><div class="parade-body">${ctx.trimmed() ? "" : PUFFS}${vehicle(ctx.view, id)}</div>`);
    return { el, win, body: qs(el, ".parade-body")!, beep: qs(el, ".parade-beep")!, face: -1, start: -i * GAP, end: endWin - i * GAP };
  });
  const honk = (c: (typeof cars)[number] | undefined, at: number) => {
    if (!c) return;
    setTimeout(() => c.beep.classList.add("on"), at);
    setTimeout(() => c.beep.classList.remove("on"), at + 900);
  };
  /** Where a car is, `t` of the way through the drive. */
  const spot = (c: (typeof cars)[number], t: number) => {
    const d = c.start + (c.end - c.start) * ease(t);
    return { d, ...at(d < 0 ? d + lapLen : d) };
  };
  // The whole drive is worked out once and handed to the browser, which moves the cars by itself: they stay smooth on a busy TV.
  const samples = Math.round(DRIVE / 50);
  cars.forEach((c, i) => {
    const keep = (c.win ? 106 : 81) * u;
    let last = c.start;
    const frames = Array.from({ length: samples + 1 }, (_, k) => {
      const p = spot(c, k / samples);
      const bob = k < samples ? Math.sin((k * 50) / 70 + i) * Math.min(3 * u, Math.abs(p.d - last) * 0.13) : 0;
      last = p.d;
      return { transform: `translate(${Math.min(s.width - keep, Math.max(keep, p.x)).toFixed(1)}px, ${(p.y + bob).toFixed(1)}px)` };
    });
    c.el.style.transform = frames[0]!.transform;
    void play(c.el, frames, { duration: DRIVE, delay: SET_OFF });
  });
  // Which way each car faces is known beforehand too: the drawings face left, and turn round within a quarter of a second.
  cars.forEach((c) => {
    const look = (face: number) => `scaleX(${face === -1 ? 1 : -1})`;
    const turns: Keyframe[] = [{ offset: 0, transform: look(c.face) }];
    for (let k = 0; k <= samples; k++) {
      const p = spot(c, k / samples);
      const face = Math.abs(p.dx) > Math.abs(p.dy) * 1.5 ? (p.dx < 0 ? -1 : 1) : c.face;
      if (face === c.face) continue;
      turns.push({ offset: k / samples, transform: look(c.face) }, { offset: Math.min(1, k / samples + 250 / DRIVE), transform: look(face) });
      c.face = face;
    }
    void play(c.body, [...turns, { offset: 1, transform: look(c.face) }], { duration: DRIVE, delay: SET_OFF });
    void play(qs(c.body, ".parade-puffs"), [{ opacity: 0.6, transform: "scale(.4)" }, { opacity: 0, transform: "scale(1.5)" }], { duration: 960, delay: SET_OFF + 300, iterations: Math.floor((DRIVE * 0.9) / 960), easing: "ease-out", fill: "none" });
  });
  // The winner reaches a square at a time known beforehand. Squares of one size share a few glows, which hop ahead while they are dark.
  const light = `0 0 0 ${6 * u}px #f2c230, 0 0 ${28 * u}px ${8 * u}px rgba(242,194,48,.9), inset 0 0 0 ${200 * u}px rgba(255,255,255,.25)`;
  const glows: { size: string; w: number; h: number; hops: Hop[] }[] = [];
  for (let k = 0, seen = -1; k <= samples; k++) {
    const p = spot(cars[0]!, k / samples);
    if (p.d > lapLen) break;
    if (p.sq <= seen) continue;
    seen = p.sq;
    const r = s.box(s.square(p.sq)) ?? { left: 0, top: 0, width: 0, height: 0 };
    const at = SET_OFF + (k / samples) * DRIVE;
    const size = `${Math.round(r.width)}x${Math.round(r.height)}`;
    let glow = glows.find((g) => g.size === size && at - g.hops[g.hops.length - 1]!.at > GLOW + 20);
    if (!glow) glows.push((glow = { size, w: r.width, h: r.height, hops: [] }));
    glow.hops.push({ at, x: r.left, y: r.top });
  }
  for (const g of glows) {
    const el = make(layer, "parade-glow");
    Object.assign(el.style, { width: `${g.w}px`, height: `${g.h}px`, boxShadow: light });
    hop(el, g.hops, GLOW, ms, [[0, "", 0], [0.25, "", 1], [1, "", 0]]);
  }
  cars.forEach((c, i) =>
    setTimeout(() => {
      c.beep.classList.toggle("high", i % 2 === 1);
      honk(c, 250 + i * 330);
    }, SET_OFF + DRIVE),
  );
  // A honk now and then on the way round.
  [1300, 2600, 3900, 5200].forEach((at, k) => honk(cars[(k + 1) % cars.length], at));
  fiesta(qs(root, "[data-confetti]"), ms, u, ctx.trimmed() ? "trimmed" : "full");
  await wait(ms);
}

/** A small cloud behind a vehicle, riding along with it. */
const PUFFS = `<div class="parade-puffs"><i></i><i></i><i></i></div>`;
/** How long a square stays lit after the winner reaches it. */
const GLOW = 900;

type Hop = { at: number; x: number; y: number };
/** One element that appears at several places, one after the other. `look` is what it does each time: [part of the time, extra transform, opacity]. */
function hop(el: HTMLElement, hops: Hop[], life: number, total: number, look: [number, string, number][]): void {
  const frames: Keyframe[] = [];
  for (const h of hops) {
    const pose = ([, extra, opacity]: [number, string, number]) => ({ transform: `translate(${h.x.toFixed(1)}px, ${h.y.toFixed(1)}px) ${extra}`.trim(), opacity });
    // It jumps to its next place while nobody can see it.
    if (!frames.length) frames.push({ offset: 0, ...pose(look[0]!), opacity: 0 });
    frames.push({ offset: Math.min(1, Math.max(0, h.at - 1) / total), ...pose(look[0]!), opacity: 0 });
    for (const l of look) frames.push({ offset: Math.min(1, (h.at + l[0] * life) / total), ...pose(l) });
  }
  const end = frames[frames.length - 1]!;
  void play(el, [...frames, { ...end, offset: 1, opacity: 0 }], { duration: total });
}

/** Bunches of confetti and fireworks: all of them, fewer on a slow screen, or the one fall of confetti at Simple. */
export const BUNCHES = { full: 24, trimmed: 8, simple: 12 } as const;
export const FIREWORKS = { full: 4, trimmed: 2, simple: 0 } as const;
const PIECES = 22;
const SPARKS = 64;
const BURST = 1500;

const between = (a: number, b: number) => a + Math.random() * (b - a);
const anyColor = () => FIESTA[Math.floor(Math.random() * FIESTA.length)]!;

/**
 * Falling confetti and fireworks. Each bunch and each firework is drawn once, and the browser moves the finished
 * pictures by itself: nothing is drawn again while they play, which is what a TV is slow at.
 */
function fiesta(sky: HTMLElement | null, ms: number, u: number, much: keyof typeof BUNCHES): void {
  if (!sky) return;
  const W = sky.clientWidth || 1920;
  const H = sky.clientHeight || 1080;
  const size = 280 * u;
  const bunches = BUNCHES[much];
  for (let i = 0; i < bunches; i++) {
    let paper = "";
    for (let k = 0; k < PIECES; k++) {
      const [x, y, w, h] = [between(12, 268), between(12, 268), between(10, 20), between(2.5, 8)];
      paper += `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${anyColor()}" transform="rotate(${between(0, 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"></rect>`;
    }
    const el = make(sky, "confetti-bunch", `<svg viewBox="0 0 280 280" aria-hidden="true">${paper}</svg>`);
    // Side by side across the screen, each with its own speed, so no two bunches stay together.
    const x = ((i * 7) % bunches) * (W / bunches) - size / 2 + between(0, W / bunches);
    const fall = (H + size * 1.4) / (between(170, 290) * u) * 1000;
    // The last ones still reach the ground before the celebration ends.
    const delay = 500 + (i / bunches) * Math.max(0, Math.min(fall, ms - 500 - fall));
    const turn = between(25, 60) * (i % 2 ? 1 : -1);
    const drift = between(-60, 60) * u;
    void play(el, [{ transform: `translate(${x.toFixed(0)}px, ${(-size * 1.2).toFixed(0)}px) rotate(0deg)` }, { transform: `translate(${(x + drift).toFixed(0)}px, ${(H + size * 0.2).toFixed(0)}px) rotate(${turn.toFixed(0)}deg)` }], { duration: fall, delay, iterations: Math.max(1, Math.floor((ms - delay) / fall)) });
  }
  const rockets = FIREWORKS[much];
  const every = 1900 / rockets;
  for (let i = 0; i < rockets; i++) {
    const c = FIESTA[(i * 2 + 1) % FIESTA.length]!;
    let sparks = "";
    for (let k = 0; k < SPARKS; k++) {
      const [a, r] = [Math.random() * Math.PI * 2, between(60, 285)];
      sparks += `<circle cx="${(300 + Math.cos(a) * r).toFixed(1)}" cy="${(300 + Math.sin(a) * r).toFixed(1)}" r="${between(3, 5).toFixed(1)}"></circle>`;
    }
    const el = make(sky, "firework", `<svg viewBox="0 0 600 600" aria-hidden="true" fill="${c}">${sparks}</svg>`);
    const hops: Hop[] = [];
    for (let at = 2500 + i * every; at < ms - 2000; at += 1900) hops.push({ at, x: W * between(0.15, 0.85), y: H * between(0.12, 0.42) });
    const drop = (n: number) => `translateY(${(n * u).toFixed(0)}px)`;
    if (hops.length) hop(el, hops, BURST, ms, [[0, "scale(.05)", 1], [0.12, "scale(.45)", 1], [0.35, `${drop(6)} scale(.8)`, 0.9], [0.65, `${drop(26)} scale(.95)`, 0.5], [1, `${drop(70)} scale(1)`, 0]]);
  }
}
