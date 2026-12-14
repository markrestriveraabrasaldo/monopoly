import type { PublicView } from "@mte/engine";
import { tokenArt, fallbackToken } from "../art/drawings";
import { coin, crown, siraSign, smokePuff, towTruck, banknote, type Drawing } from "../art/moments";
import { squareCentre } from "../board/geometry";
import { money, nameOf, setColor, squareName, tokenOf } from "../lib/format";
import { coinCount, type Step } from "./plan";

/**
 * The motion of the big moments. Each effect adds its own short-lived elements to the board and
 * removes them when it ends; the words and the final state are already drawn by React from what
 * the board shows. At Simple only state changes (badge flips, glows, tags) play; nothing travels.
 */

export interface MomentCtx {
  simple: boolean;
  view: PublicView | null;
  animate: (el: Element | null, frames: Keyframe[], ms: number, opts?: { easing?: string; delay?: number; fill?: FillMode }) => Promise<void>;
}

const svg = (d: Drawing) => `<svg viewBox="${d.vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${d.art}</svg>`;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const qs = (root: ParentNode, sel: string) => root.querySelector<HTMLElement>(sel);

function make(parent: HTMLElement, cls: string, html = ""): HTMLElement {
  const el = document.createElement("div");
  el.className = cls;
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = html;
  parent.appendChild(el);
  return el;
}

function vehicle(view: PublicView | null, id: string): string {
  const p = view?.players.find((q) => q.id === id);
  const t = p ? tokenOf(p.token) : undefined;
  const draw = p ? tokenArt[p.token] : undefined;
  const c = t?.color ?? "#888";
  return `<svg viewBox="0 0 140 90" aria-hidden="true" focusable="false">${draw ? draw(c) : fallbackToken(c)}</svg>`;
}

/** Square centre in pixels inside a board of width w. */
const at = (i: number, w: number) => {
  const c = squareCentre(i);
  return { x: (c.x / 100) * w, y: (c.y / 100) * w };
};

/** Pops the owner badge on each square over, one after another. Plays at Simple too. */
async function flipBadges(root: HTMLElement, squares: number[], label: string | null, ctx: MomentCtx, startMs: number, eachMs: number): Promise<void> {
  const layer = qs(root, "[data-fly]");
  const board = qs(root, "[data-board]");
  const w = board?.clientWidth ?? 0;
  await Promise.all(
    squares.map(async (sq, k) => {
      await wait(startMs + k * eachMs);
      await ctx.animate(qs(root, `[data-square="${sq}"] .owner`), [{ transform: "perspective(600px) rotateY(90deg)" }, { transform: "perspective(600px) rotateY(0deg)" }], 350);
      if (!label || !layer) return;
      const pop = make(layer, "plus-one", label);
      const p = at(sq, w);
      pop.style.left = `${p.x}px`;
      pop.style.top = `${p.y}px`;
      await ctx.animate(pop, [{ transform: "translate(-50%, 0) scale(0.6)", opacity: 0 }, { transform: "translate(-50%, -120%) scale(1)", opacity: 1, offset: 0.4 }, { transform: "translate(-50%, -160%) scale(1)", opacity: 0 }], 900);
      pop.remove();
    }),
  );
}

export async function bankruptEffect(root: HTMLElement, step: Extract<Step, { kind: "bankrupt" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const name = ctx.view ? nameOf(ctx.view) : () => "";
  const label = step.creditor !== "bank" ? `+1 ${name(step.creditor)}` : null;
  if (step.short) return wait(ms);
  if (ctx.simple) {
    await Promise.all([flipBadges(root, step.properties, label, ctx, 300, 120), wait(ms)]);
    return;
  }
  const layer = qs(root, "[data-parade]");
  const board = qs(root, "[data-board]");
  if (!layer || !board) return wait(ms);
  const w = board.clientWidth;
  const pos = ctx.view?.players.find((p) => p.id === step.player)?.position ?? 0;
  const spot = at(pos, w);
  const size = w * 0.13;
  const car = make(layer, "broke-car", vehicle(ctx.view, step.player));
  car.style.cssText = `left:${spot.x - size / 2}px;top:${spot.y - size * 0.45}px;width:${size}px`;
  const sign = make(car, "sira-sign", svg(siraSign));
  const shake: Keyframe[] = [];
  for (let k = 0; k <= 12; k++) shake.push({ transform: `translate(${k % 2 ? 3 : -3}px, ${k % 3 ? -2 : 1}px) rotate(${k % 2 ? 1.5 : -1.5}deg)` });
  shake.push({ transform: "translate(0, 4px)" });
  const t = (f: number) => Math.round(ms * f);
  const parts: Promise<void>[] = [];
  parts.push(ctx.animate(car, shake, t(0.17), { delay: t(0.08) }));
  parts.push(ctx.animate(sign, [{ transform: "translateX(-50%) rotate(-7deg) scale(0)" }, { transform: "translateX(-50%) rotate(-7deg) scale(1.15)", offset: 0.7 }, { transform: "translateX(-50%) rotate(-7deg) scale(1)" }], 400, { delay: t(0.23), fill: "backwards" }));
  for (let k = 0; k < 8; k++) {
    const puff = make(layer, "smoke-puff", svg(smokePuff));
    puff.style.cssText = `left:${spot.x + size * 0.3}px;top:${spot.y}px;width:${size * 0.35}px`;
    parts.push(
      ctx
        .animate(puff, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 0.85, transform: "scale(.7)", offset: 0.15 }, { opacity: 0, transform: `translate(${20 + k * 6}px, ${-90 - k * 8}px) scale(2.4)` }], t(0.23), { delay: t(0.09) + k * t(0.026), easing: "ease-out", fill: "backwards" })
        .then(() => puff.remove()),
    );
  }
  // A tow truck drives in, hooks up and hauls the vehicle away.
  const tw = size * 1.25;
  const truck = make(layer, "tow-truck", svg(towTruck));
  const stopX = spot.x - size / 2 - tw - 4;
  truck.style.cssText = `left:0;top:${spot.y - tw * 0.4}px;width:${tw}px`;
  const away = -tw - w * 0.4;
  parts.push(ctx.animate(truck, [{ transform: `translateX(${-tw - 40}px)` }, { transform: `translateX(${stopX}px)` }], t(0.2), { delay: t(0.32), easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" }));
  const haul = { delay: t(0.6), easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" as FillMode };
  parts.push(ctx.animate(truck, [{ transform: `translateX(${stopX}px)` }, { transform: `translateX(${away}px)` }], t(0.29), haul));
  parts.push(ctx.animate(car, [{ transform: "translate(0, 4px) rotate(0deg)" }, { transform: "translate(0, -6px) rotate(9deg)", offset: 0.12 }, { transform: `translate(${away - stopX}px, -6px) rotate(9deg)` }], t(0.29), haul));
  parts.push(flipBadges(root, step.properties, label, ctx, t(0.86) - step.properties.length * 0, Math.min(150, t(0.12) / Math.max(1, step.properties.length))));
  await Promise.all([Promise.all(parts), wait(ms)]);
  car.remove();
  truck.remove();
}

export async function tradeEffect(root: HTMLElement, step: Extract<Step, { kind: "trade" }>, ms: number, ctx: MomentCtx): Promise<void> {
  const moved = [...step.aGave.properties, ...step.bGave.properties];
  const flips = flipBadges(root, moved, null, ctx, ctx.simple ? 300 : Math.round(ms * 0.6), 120);
  if (ctx.simple) return void (await Promise.all([flips, wait(ms)]));
  // Above the plate, so the cards and the banknote can be seen landing on the vehicles.
  const layer = qs(root, "[data-fly]");
  const board = qs(root, "[data-board]");
  if (!layer || !board) return void (await Promise.all([flips, wait(ms)]));
  const base = layer.getBoundingClientRect();
  const sideAt = (id: string) => {
    const r = qs(root, `[data-trade-side="${id}"]`)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top } : { x: base.width / 2, y: base.height / 2 };
  };
  const w = board.clientWidth;
  const flights: Promise<void>[] = [];
  const fly = (el: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }, delay: number) => {
    el.style.left = `${from.x}px`;
    el.style.top = `${from.y}px`;
    flights.push(
      ctx
        .animate(el, [{ transform: "translate(-50%, -50%) scale(0.5)", opacity: 0 }, { transform: `translate(calc(-50% + ${(to.x - from.x) / 2}px), calc(-50% + ${(to.y - from.y) / 2 - w * 0.08}px)) scale(1.1)`, opacity: 1, offset: 0.5 }, { transform: `translate(calc(-50% + ${to.x - from.x}px), calc(-50% + ${to.y - from.y}px)) scale(0.9)`, opacity: 1 }], Math.round(ms * 0.35), { delay, easing: "ease-in-out", fill: "backwards" })
        .then(() => el.remove()),
    );
  };
  let k = 0;
  for (const [list, to] of [
    [step.aGave.properties, step.b],
    [step.bGave.properties, step.a],
  ] as const) {
    for (const sq of list) {
      const card = make(layer, "trade-card", `<span class="tc-band"></span><span class="tc-name">${squareName(sq)}</span>`);
      card.style.setProperty("--band", setColor(sq) ?? "#5b5346");
      fly(card, at(sq, w), sideAt(to), Math.round(ms * 0.15) + k++ * 120);
    }
  }
  for (const [g, from, to] of [
    [step.aGave, step.a, step.b],
    [step.bGave, step.b, step.a],
  ] as const) {
    if (!g.cash) continue;
    // A banknote with no amount on it: everyone may know cash was included, never how much.
    fly(make(layer, "trade-note", svg(banknote)), sideAt(from), sideAt(to), Math.round(ms * 0.2) + k++ * 120);
  }
  await Promise.all([flips, Promise.all(flights), wait(ms)]);
}

/** Drawn coins from payer to payee; rent also lights the square with the amount and marks both placards. */
export async function coinsEffect(root: HTMLElement, step: Extract<Step, { kind: "coins" }>, ms: number, ctx: MomentCtx, pop: Promise<void>): Promise<void> {
  const layer = qs(root, "[data-fx]");
  const spot = (id: string) => qs(root, id === "bank" ? "[data-bank]" : `[data-placard="${id}"]`)?.getBoundingClientRect();
  const a = spot(step.from);
  const b = spot(step.to);
  if (!layer || !a || !b) return pop;
  const base = layer.getBoundingClientRect();
  const extra: HTMLElement[] = [];
  const parts: Promise<void>[] = [pop];
  // The square glows in the owner's colour with the rent on it.
  const square = step.square !== undefined ? qs(root, `[data-square="${step.square}"]`) : null;
  if (square) {
    const owner = ctx.view?.players.find((p) => p.id === step.to);
    square.style.setProperty("--glow", (owner && tokenOf(owner.token)?.color) || "#f2c230");
    square.classList.add("rent-glow");
    const r = square.getBoundingClientRect();
    const tag = make(layer, "rent-tag", `RENT ${money(step.amount)}`);
    tag.style.left = `${r.left + r.width / 2 - base.left}px`;
    tag.style.top = `${r.top - base.top}px`;
    extra.push(tag);
    parts.push(ctx.animate(tag, [{ transform: "translate(-50%, -30%) scale(0.6)", opacity: 0 }, { transform: "translate(-50%, -80%) scale(1)", opacity: 1 }], Math.min(300, ms)));
  }
  // The amount on each placard: minus on the payer, plus on the payee. Never a balance.
  for (const [r, sign, cls] of [
    [step.from === "bank" ? null : a, "−", "minus"],
    [step.to === "bank" ? null : b, "+", "plus"],
  ] as const) {
    if (!r) continue;
    const pill = make(layer, `amount-pill ${cls}`, `${sign}${money(step.amount)}`);
    pill.style.left = `${r.right - base.left}px`;
    pill.style.top = `${r.top + r.height / 2 - base.top}px`;
    extra.push(pill);
    parts.push(ctx.animate(pill, [{ transform: "translate(-100%, -50%) scale(0.6)", opacity: 0 }, { transform: "translate(-100%, -50%) scale(1)", opacity: 1 }], Math.min(300, ms)));
  }
  if (!ctx.simple) {
    const n = coinCount(step.amount);
    const x0 = (square ? square.getBoundingClientRect() : a).left + (square ? square.getBoundingClientRect().width : a.width) / 2 - base.left;
    const y0 = (square ? square.getBoundingClientRect() : a).top + (square ? square.getBoundingClientRect().height : a.height) / 2 - base.top;
    const x1 = b.left + b.width / 2 - base.left;
    const y1 = b.top + b.height / 2 - base.top;
    const arc = -Math.min(220, Math.abs(x1 - x0) * 0.35 + 60);
    for (let i = 0; i < n; i++) {
      const c = make(layer, "coin", svg(coin));
      c.style.left = `${x0}px`;
      c.style.top = `${y0}px`;
      const jitter = ((i * 37) % 11) - 5;
      parts.push(
        ctx
          .animate(c, [{ transform: "translate(0, 0) scale(0.6)", opacity: 0 }, { transform: `translate(${(x1 - x0) / 2 + jitter * 3}px, ${(y1 - y0) / 2 + arc}px) scale(1.15)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(0.8)`, opacity: 1 }], Math.round(ms * 0.6), { delay: Math.round((i * ms * 0.35) / n), easing: "ease-in-out", fill: "backwards" })
          .then(() => c.remove()),
      );
    }
  }
  await Promise.all([Promise.all(parts), wait(ms)]);
  for (const el of extra) el.remove();
  square?.classList.remove("rent-glow");
}

/** The winner leads every vehicle one lap of the board, then they park and honk. Full only. */
export async function celebrateEffect(root: HTMLElement, step: Extract<Step, { kind: "celebrate" }>, ms: number, ctx: MomentCtx): Promise<void> {
  if (ctx.simple) return wait(ms);
  const layer = qs(root, "[data-parade]");
  const board = qs(root, "[data-board]");
  if (!layer || !board) return wait(ms);
  const w = board.clientWidth;
  board.classList.add("parading");
  const order = ctx.view?.order ?? step.winners;
  const cars = [...step.winners, ...order.filter((id) => !step.winners.includes(id))];
  const size = w * 0.1;
  const lap = Math.round(ms * 0.45);
  const parts: Promise<void>[] = [];
  const els: HTMLElement[] = [];
  cars.forEach((id, k) => {
    const winner = step.winners.includes(id);
    const car = make(layer, `parade-car${winner ? " winner" : ""}`, `${winner ? `<span class="parade-crown">${svg(crown)}</span>` : ""}${vehicle(ctx.view, id)}`);
    car.style.cssText = `left:0;top:0;width:${size}px`;
    els.push(car);
    const frames: Keyframe[] = [];
    for (let s = 0; s <= 36; s++) {
      const p = at((36 - k * 2 + s) % 36, w);
      frames.push({ transform: `translate(${p.x - size / 2}px, ${p.y - size * 0.45}px)` });
    }
    // Park along the left side, clear of the plate in the middle.
    const park = { x: w * 0.19, y: w * (0.24 + k * 0.075) };
    frames.push({ transform: `translate(${park.x - size / 2}px, ${park.y}px)` });
    parts.push(ctx.animate(car, frames, lap + Math.round(ms * 0.08), { delay: k * 180, easing: "linear", fill: "both" }));
    // Honk: a little hop once parked.
    parts.push(ctx.animate(car, [{ transform: `translate(${park.x - size / 2}px, ${park.y}px)` }, { transform: `translate(${park.x - size / 2}px, ${park.y - w * 0.015}px)`, offset: 0.5 }, { transform: `translate(${park.x - size / 2}px, ${park.y}px)` }], 400, { delay: lap + Math.round(ms * 0.12) + k * 180, fill: "forwards" }));
  });
  const confetti = runConfetti(qs(root, "[data-confetti]") as HTMLCanvasElement | null, Math.round(ms * 0.75));
  await Promise.all([Promise.all(parts), confetti, wait(ms)]);
  for (const el of els) el.remove();
  board.classList.remove("parading");
}

const CONFETTI = ["#c81e1e", "#f2c230", "#14378a", "#2f7d46", "#fbf6e6", "#e8518d"];

/** Confetti and a few firework bursts on one canvas that exists only during the celebration. Bursts are at most ~1 a second. */
function runConfetti(canvas: HTMLCanvasElement | null, ms: number): Promise<void> {
  const g = canvas?.getContext?.("2d");
  if (!canvas || !g || typeof requestAnimationFrame !== "function") return Promise.resolve();
  const W = (canvas.width = canvas.clientWidth || 800);
  const H = (canvas.height = canvas.clientHeight || 800);
  type Bit = { x: number; y: number; vx: number; vy: number; r: number; c: string; spin: number; life: number };
  const bits: Bit[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 140; i++) bits.push({ x: rnd() * W, y: -rnd() * H, vx: (rnd() - 0.5) * 1.2, vy: 1.5 + rnd() * 2.5, r: 4 + rnd() * 5, c: CONFETTI[i % CONFETTI.length]!, spin: rnd() * 6, life: Infinity });
  const start = performance.now();
  let lastBurst = -1000;
  return new Promise((resolve) => {
    const frame = (now: number) => {
      const t = now - start;
      if (t > ms) {
        g.clearRect(0, 0, W, H);
        return resolve();
      }
      if (t - lastBurst > 900 && t < ms * 0.6) {
        lastBurst = t;
        const cx = W * (0.2 + rnd() * 0.6);
        const cy = H * (0.15 + rnd() * 0.3);
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          bits.push({ x: cx, y: cy, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, r: 3, c: CONFETTI[i % CONFETTI.length]!, spin: 0, life: 50 });
        }
      }
      g.clearRect(0, 0, W, H);
      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        if (b.life !== Infinity) {
          b.life--;
          b.vy += 0.08;
          if (b.life <= 0) continue;
        } else if (b.y > H) b.y = -10;
        b.spin += 0.1;
        g.fillStyle = b.c;
        g.fillRect(b.x, b.y, b.r, b.r * (0.5 + Math.abs(Math.sin(b.spin)) * 0.5));
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
