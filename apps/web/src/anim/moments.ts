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
 * words are drawn by React. At Simple only state changes (badges, tags) play; nothing travels.
 */

export interface MomentCtx {
  simple: boolean;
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
const NO_GLOW = "0 0 0 0 transparent";

/** Lights a square up: the glow is drawn once as a layer of its own and fades in and out, so the square is not repainted. */
function glowSquare(square: HTMLElement | null, shadow: string, fade: Keyframe[], o: KeyframeAnimationOptions): Promise<void> {
  if (!square) return Promise.resolve();
  const el = make(square, "square-glow");
  el.style.boxShadow = shadow;
  return play(el, fade, o).done.then(() => el.remove());
}

/** The big owner badge on a square's corner turns from one player to the other, and the square glows. */
function flipBadge(s: Space, fx: HTMLElement, sq: number, from: string, to: string, ctx: MomentCtx, at: number): Promise<void> {
  const r = s.box(s.square(sq));
  if (!r) return wait(at).then(() => ctx.reveal({ squares: [sq] }));
  const { u } = s;
  const x = r.left + r.width - 22 * u;
  const y = r.top + 22 * u;
  const name = ctx.view ? nameOf(ctx.view) : () => "";
  const badge = (id: string) => {
    const c = colorOf(ctx.view, id);
    const b = makeText(fx, "flip-badge", name(id).slice(0, 1).toUpperCase());
    b.style.background = c;
    b.style.color = textOn(c);
    place(b, x, y);
    return b;
  };
  const parts: Promise<void>[] = [];
  parts.push(play(badge(from), [{ transform: "rotateY(0)" }, { transform: "rotateY(90deg)" }], { duration: 200, delay: at, easing: "ease-in" }).done);
  if (to !== "bank") {
    parts.push(play(badge(to), [{ transform: "rotateY(-90deg)" }, { transform: "rotateY(-90deg)", offset: 0.5 }, { transform: "rotateY(0)" }], { duration: 400, delay: at, easing: "ease-out" }).done);
    const c = colorOf(ctx.view, to);
    void glowSquare(s.square(sq), glow(c, u), [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 900, delay: at });
  }
  parts.push(wait(at + 200).then(() => ctx.reveal({ squares: [sq] })));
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
        const r = s.box(s.square(sq));
        if (r) leave(card, side.x1 + dx, side.y, r.left + r.width - 22 * u, r.top + 22 * u, 0.15, { duration: 600, delay, easing: "ease-in" });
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
      const bg = getComputedStyle(pc).backgroundColor || "#fbf6e6";
      void play(pc, [{ backgroundColor: bg }, { backgroundColor: "#f6d6d0", offset: 0.3 }, { backgroundColor: bg }], { duration: t(1200), delay: t(250), fill: "none" });
    }
    const minus = pill("minus", `−${money(step.amount)}`, pr);
    parts.push(play(minus, [{ opacity: 0, translate: "0 0" }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, translate: `0 ${22 * u}px` }], { duration: t(1500), delay: t(250) }).done);
  }
  if (ctx.simple) plus();
  else {
    // 3. Coins stream from payer to owner; more rent, more coins (6 to 16).
    const n = coinCount(step.amount);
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
          for (let k = 0; k < 2; k++) {
            const sp = make(fx, "coin-spark");
            place(sp, b.x, b.y);
            const ang = Math.random() * Math.PI * 2;
            void play(sp, [{ transform: "rotate(45deg) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(ang) * 50 * u}px,${Math.sin(ang) * 50 * u}px) rotate(45deg) scale(.2)`, opacity: 0 }], { duration: 500 }).done.then(() => sp.remove());
          }
          if (landed === n) void play(oc, [{ boxShadow: NO_GLOW }, { boxShadow: `0 0 0 ${6 * u}px #f2c230, 0 0 ${30 * u}px ${10 * u}px rgba(242,194,48,.7)`, offset: 0.3 }, { boxShadow: NO_GLOW }], { duration: 900, fill: "none" });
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

const HONKS = ["BEEP BEEP!", "PEEP PEEP!", "BUSINA!", "TOOT TOOT!", "BEEP!", "PRRT!", "HONK!", "BEEP!"];

/** How long the parade drives, and when it sets off. */
const DRIVE = 9500;
const SET_OFF = 500;

/**
 * The winner leads every vehicle one lap of the real squares, under the big sign, then they park up the
 * left side and honk. They stay parked until the board is left. Full only.
 */
export async function celebrateEffect(root: HTMLElement, step: Extract<Step, { kind: "celebrate" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const s = space(root, "[data-parade]");
  if (ctx.simple || !s || typeof requestAnimationFrame !== "function") return wait(ms);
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
    const el = make(layer, `parade-car${win ? " winner" : ""}`, `${win ? `<div class="parade-crown">${svg(crown)}</div>` : ""}<div class="parade-beep">${HONKS[i % HONKS.length]}</div><div class="parade-body">${vehicle(ctx.view, id)}</div>`);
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
  // Everything the parade needs is on the page before it starts. Adding one puff to the page makes the browser
  // work out the whole board again, which is what a TV could not keep up with.
  const light = `0 0 0 ${6 * u}px #f2c230, 0 0 ${28 * u}px ${8 * u}px rgba(242,194,48,.9), inset 0 0 0 ${200 * u}px rgba(255,255,255,.25)`;
  const glows = pts.map((_, k) => {
    const r = s.box(s.square(k)) ?? { left: 0, top: 0, width: 0, height: 0 };
    const el = make(layer, "parade-glow");
    Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, boxShadow: light });
    return el;
  });
  // The winner reaches a square at a time known beforehand, so every glow is handed over now as well.
  for (let k = 0, seen = -1; k <= samples; k++) {
    const p = spot(cars[0]!, k / samples);
    if (p.d > lapLen) break;
    if (p.sq <= seen) continue;
    seen = p.sq;
    void play(glows[p.sq]!, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 900, delay: SET_OFF + (k / samples) * DRIVE });
  }
  const puffs = ctx.trimmed() ? [] : cars.map(() => [0, 1, 2].map(() => make(layer, "parade-puff")));
  const t0 = performance.now() + SET_OFF;
  let beat = 0;
  // Only what changes on the way, a few times a second: which way a car faces, the square the winner lights up, and puffs.
  const step10 = () => {
    if (!layer.isConnected) return clearInterval(timer);
    const t = Math.min(1, Math.max(0, (performance.now() - t0) / DRIVE));
    beat++;
    cars.forEach((c, i) => {
      const p = spot(c, t);
      const face = Math.abs(p.dx) > Math.abs(p.dy) * 1.5 ? (p.dx < 0 ? -1 : 1) : c.face;
      if (face !== c.face) {
        c.face = face;
        c.body.style.transform = `scaleX(${face === -1 ? 1 : -1})`; // the drawings face left
      }
      if (t > 0.03 && t < 0.9 && (beat + i) % 4 === 0 && puffs[i] && !ctx.trimmed()) {
        const puff = puffs[i]![Math.floor((beat + i) / 4) % 3]!;
        const x = p.x - c.face * (c.win ? 120 : 85) * u;
        const y = p.y + 22 * u;
        void play(puff, [{ opacity: 0.55, transform: `translate(${x}px,${y}px) scale(.4)` }, { opacity: 0, transform: `translate(${x - c.face * 30 * u}px,${y - 18 * u}px) scale(1.6)` }], { duration: 900, easing: "ease-out", fill: "none" });
      }
    });
    if (t < 1) return;
    clearInterval(timer);
    cars.forEach((c, i) => {
      c.beep.classList.toggle("high", i % 2 === 1);
      honk(c, 250 + i * 330);
    });
  };
  const timer = setInterval(step10, 80);
  // A honk now and then on the way round.
  [1300, 2600, 3900, 5200].forEach((at, k) => honk(cars[(k + 1) % cars.length], at));
  fireworks(qs(root, "[data-confetti]") as HTMLCanvasElement | null, ms, u, ctx.trimmed);
  await wait(ms);
}

/** Fireworks (about two bursts a second, never more than 3) and falling confetti, on one canvas that exists only during the celebration. */
/** Sparks in one firework, and pieces of confetti let go per tick: all of them, or fewer on a slow screen. */
export const SPARKS = { full: 70, trimmed: 35 } as const;
export const CONFETTI = { full: 3, trimmed: 1 } as const;
/** The canvas is drawn smaller than the screen and at half the screen's pace: from the sofa it looks the same, for a TV it is an eighth of the work. */
const CANVAS_SCALE = 0.5;
const DRAW_EVERY_MS = 20;

function fireworks(canvas: HTMLCanvasElement | null, ms: number, u: number, trimmed: () => boolean): void {
  const g = canvas?.getContext?.("2d");
  if (!canvas || !g) return;
  const W = canvas.clientWidth || 1920;
  const H = canvas.clientHeight || 1080;
  canvas.width = Math.round(W * CANVAS_SCALE);
  canvas.height = Math.round(H * CANVAS_SCALE);
  type Bit = { x: number; y: number; vx: number; vy: number; life: number; c: string; paper: boolean; r: number; w: number };
  let bits: Bit[] = [];
  const pick = () => FIESTA[Math.floor(Math.random() * FIESTA.length)]!;
  const burst = (x: number, y: number) => {
    const c = pick();
    const sparks = trimmed() ? SPARKS.trimmed : SPARKS.full;
    for (let k = 0; k < sparks; k++) {
      const a = Math.random() * Math.PI * 2;
      const v = (2 + Math.random() * 7) * u;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 70 + Math.random() * 30, c, paper: false, r: 0, w: 0 });
    }
  };
  // One tick is a 60th of a second whatever the screen's refresh rate.
  const TICK = 1000 / 60;
  const lastTick = ms / TICK;
  let t = 0;
  const tick = () => {
    t++;
    const falling = t < lastTick - 120;
    if (falling && t > 150 && t % 28 === 0) burst(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.3));
    const pieces = trimmed() ? CONFETTI.trimmed : CONFETTI.full;
    if (falling && t > 30) for (let k = 0; k < pieces; k++) bits.push({ x: Math.random() * W, y: -20, vx: (Math.random() - 0.5) * 2 * u, vy: (2 + Math.random() * 3) * u, life: 600, c: pick(), paper: true, r: Math.random() * 6, w: (10 + Math.random() * 10) * u });
    for (const p of bits) {
      p.life--;
      p.x += p.vx;
      p.y += p.vy;
      if (p.paper) p.r += 0.1;
      else {
        p.vy += 0.08 * u;
        p.vx *= 0.98;
      }
    }
    bits = bits.filter((p) => p.life > 0 && p.y <= H + 30);
  };
  let last = performance.now();
  let owed = 0;
  const frame = (now: number) => {
    if (!canvas.isConnected) return;
    owed = Math.min(owed + now - last, 100);
    last = now;
    for (; owed >= TICK; owed -= TICK) tick();
    g.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
    g.clearRect(0, 0, W, H);
    const fade = Math.max(0, Math.min(1, (lastTick - t) / 60));
    for (const p of bits) {
      g.fillStyle = p.c;
      if (p.paper) {
        g.globalAlpha = fade;
        const c = Math.cos(p.r) * CANVAS_SCALE;
        const n = Math.sin(p.r) * CANVAS_SCALE;
        g.setTransform(c, n, -n, c, p.x * CANVAS_SCALE, p.y * CANVAS_SCALE);
        g.fillRect(-p.w / 2, -4 * u, p.w, 8 * u * Math.abs(Math.cos(p.r)));
      } else {
        g.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
        g.globalAlpha = Math.max(0, p.life / 90) * fade;
        g.beginPath();
        g.arc(p.x, p.y, 3.2 * u, 0, 7);
        g.fill();
      }
    }
    if (t < lastTick) setTimeout(() => requestAnimationFrame(frame), DRAW_EVERY_MS);
  };
  requestAnimationFrame(frame);
}
