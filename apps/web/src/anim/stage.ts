import { squareCentre } from "../board/geometry";
import { FrameMonitor } from "./motion";
import type { Step } from "./plan";
import type { Stage } from "./player";

/**
 * Keyframe sets used on the board. Only transform and opacity are animated. None of them
 * blinks: opacity only ever moves in one direction within a set (checked by a test).
 */
export const KEYFRAMES = {
  diceTumble: [
    { transform: "translateY(-40%) rotate(-200deg) scale(0.8)", opacity: 0.4 },
    { transform: "translateY(10%) rotate(-60deg) scale(1.05)", opacity: 1, offset: 0.6 },
    { transform: "translateY(0) rotate(0deg) scale(1)", opacity: 1 },
  ],
  signPop: [
    { transform: "scale(0.6) rotate(-4deg)", opacity: 0 },
    { transform: "scale(1.06) rotate(1deg)", opacity: 1, offset: 0.7 },
    { transform: "scale(1) rotate(0deg)", opacity: 1 },
  ],
  stamp: [
    { transform: "scale(2.6) rotate(-14deg)", opacity: 0 },
    { transform: "scale(0.9) rotate(2deg)", opacity: 1, offset: 0.7 },
    { transform: "scale(1) rotate(0deg)", opacity: 1 },
  ],
  buildPop: [
    { transform: "translateY(-60%) scale(0.2)", opacity: 0 },
    { transform: "translateY(5%) scale(1.2)", opacity: 1, offset: 0.7 },
    { transform: "translateY(0) scale(1)", opacity: 1 },
  ],
  flip: [{ transform: "perspective(600px) rotateY(90deg)" }, { transform: "perspective(600px) rotateY(0deg)" }],
  cardTurn: [
    { transform: "perspective(900px) rotateY(180deg) scale(0.7)", opacity: 0.6 },
    { transform: "perspective(900px) rotateY(0deg) scale(1)", opacity: 1 },
  ],
  caughtShake: [
    { transform: "translateX(0)" },
    { transform: "translateX(-8%) rotate(-6deg)" },
    { transform: "translateX(8%) rotate(6deg)" },
    { transform: "translateX(-5%) rotate(-3deg)" },
    { transform: "translateX(0) rotate(0deg)" },
  ],
  bannerIn: [
    { transform: "translateY(-30%)", opacity: 0 },
    { transform: "translateY(0)", opacity: 1 },
  ],
  amountPop: [
    { transform: "scale(0.5)", opacity: 0 },
    { transform: "scale(1.1)", opacity: 1, offset: 0.6 },
    { transform: "scale(1)", opacity: 1 },
  ],
  fadeIn: [{ opacity: 0.35 }, { opacity: 1 }],
} satisfies Record<string, Keyframe[]>;

/** Looping effects and their period in milliseconds (the current player's glow). */
export const LOOPS = { turnGlow: 1600 } as const;

const qs = (root: ParentNode, sel: string) => root.querySelector<HTMLElement>(sel);

/** Drives the real page. Each step animates the element that the board has already redrawn. */
export class DomStage implements Stage {
  private monitor: FrameMonitor;
  private active = 0;
  private lastFrame = 0;

  constructor(
    private root: () => HTMLElement | null,
    private opts: { simple: () => boolean; onSlow: () => void },
  ) {
    this.monitor = new FrameMonitor(opts.onSlow);
  }

  async play(step: Step, rate: number): Promise<void> {
    const root = this.root();
    if (!root) return;
    const ms = Math.max(30, step.ms / rate);
    this.watchFrames(true);
    try {
      await this.run(root, step, ms);
    } finally {
      this.watchFrames(false);
    }
  }

  private watchFrames(on: boolean): void {
    if (typeof requestAnimationFrame !== "function") return;
    this.active += on ? 1 : -1;
    if (on && this.active === 1) {
      this.lastFrame = 0;
      const tick = (t: number) => {
        if (this.active <= 0) return;
        if (this.lastFrame) this.monitor.frame(t - this.lastFrame);
        this.lastFrame = t;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  private animate(el: Element | null, frames: Keyframe[], ms: number, easing = "cubic-bezier(.2,.8,.3,1)"): Promise<void> {
    if (!el || typeof (el as HTMLElement).animate !== "function") return Promise.resolve();
    const simple = this.opts.simple();
    const a = (el as HTMLElement).animate(simple ? KEYFRAMES.fadeIn : frames, { duration: simple ? Math.min(ms, 250) : ms, easing });
    return a.finished.then(
      () => undefined,
      () => undefined,
    );
  }

  private run(root: HTMLElement, step: Step, ms: number): Promise<void> {
    switch (step.kind) {
      case "dice":
        return Promise.all([...root.querySelectorAll("[data-dice] .die")].map((d, i) => this.animate(d, KEYFRAMES.diceTumble, ms - i * 60))).then(() => undefined);
      case "hop":
      case "jump":
        return this.travel(root, step.player, step.from, step.to, ms, step.kind === "hop" ? 0.35 : 1.2);
      case "land":
        return this.animate(qs(root, "[data-landed]"), KEYFRAMES.signPop, ms);
      case "coins":
        return this.coins(root, step.from, step.to, ms);
      case "stamp":
        return this.animate(qs(root, `[data-square="${step.square}"] .owner`), KEYFRAMES.stamp, ms, "ease-out");
      case "build":
        return this.animate(qs(root, `[data-square="${step.square}"] .house:last-child`), KEYFRAMES.buildPop, ms);
      case "mortgage":
        return this.animate(qs(root, `[data-square="${step.square}"] .sign-face`), KEYFRAMES.flip, ms);
      case "card":
        return this.animate(qs(root, "[data-card]"), KEYFRAMES.cardTurn, ms);
      case "caught":
        return this.animate(qs(root, `[data-token="${step.player}"]`), KEYFRAMES.caughtShake, ms, "ease-in-out");
      case "turn":
        return this.animate(qs(root, "[data-turn-banner]"), KEYFRAMES.bannerIn, ms);
      case "out":
        return new Promise((r) => setTimeout(r, ms));
      default:
        return Promise.resolve();
    }
  }

  /** The token is already drawn on its new square; it starts at the old one and travels over. */
  private travel(root: HTMLElement, player: string, from: number, to: number, ms: number, lift: number): Promise<void> {
    const el = qs(root, `[data-token="${player}"]`);
    const board = qs(root, "[data-board]");
    if (!el || !board) return Promise.resolve();
    const w = board.clientWidth;
    const a = squareCentre(from);
    const b = squareCentre(to);
    const dx = ((a.x - b.x) / 100) * w;
    const dy = ((a.y - b.y) / 100) * w;
    const up = (w / 10.8) * lift;
    return this.animate(
      el,
      [
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: `translate(${dx / 2}px, ${dy / 2 - up}px) scale(1.08)`, offset: 0.5 },
        { transform: "translate(0, 0)" },
      ],
      ms,
      "ease-in-out",
    );
  }

  private async coins(root: HTMLElement, from: string, to: string, ms: number): Promise<void> {
    const amount = qs(root, "[data-payment]");
    const pop = this.animate(amount, KEYFRAMES.amountPop, Math.min(ms, 400));
    const layer = qs(root, "[data-fx]");
    const spot = (id: string) => qs(root, id === "bank" ? "[data-bank]" : `[data-placard="${id}"]`)?.getBoundingClientRect();
    const a = spot(from);
    const b = spot(to);
    if (!layer || !a || !b || this.opts.simple()) return pop;
    const base = layer.getBoundingClientRect();
    const flights: Promise<void>[] = [];
    for (let i = 0; i < 5; i++) {
      const coin = document.createElement("div");
      coin.className = "coin";
      coin.setAttribute("aria-hidden", "true");
      layer.appendChild(coin);
      const x0 = a.left + a.width / 2 - base.left;
      const y0 = a.top + a.height / 2 - base.top;
      const x1 = b.left + b.width / 2 - base.left;
      const y1 = b.top + b.height / 2 - base.top;
      coin.style.left = `${x0}px`;
      coin.style.top = `${y0}px`;
      const arc = -Math.min(160, Math.abs(x1 - x0) * 0.3 + 40);
      const anim = coin.animate(
        [
          { transform: "translate(0, 0) scale(0.6)", opacity: 0 },
          { transform: `translate(${(x1 - x0) / 2}px, ${(y1 - y0) / 2 + arc}px) scale(1.1)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(0.8)`, opacity: 1 },
        ],
        { duration: ms * 0.75, delay: i * ms * 0.05, easing: "ease-in-out", fill: "backwards" },
      );
      flights.push(
        anim.finished.then(
          () => coin.remove(),
          () => coin.remove(),
        ),
      );
    }
    await Promise.all([pop, ...flights]);
  }
}
