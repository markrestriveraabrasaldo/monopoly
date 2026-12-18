import { tokenSpot, TRACK } from "../board/geometry";
import { FrameMonitor, SETTLE_MS, SLOW_FRAME_MS, TRIM_FRAME_MS, type Smoothness } from "./motion";
import type { PublicView } from "@mte/engine";
import { bankruptEffect, celebrateEffect, coinsEffect, movesEffect, tradeEffect, tradeListEffect, type MomentCtx } from "./moments";
import { BOARD_SIZE, type Step } from "./plan";
import type { Reveal, Stage } from "./player";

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

/** Pulls away and brakes gently. */
const DRIVE_EASE = "cubic-bezier(.4,0,.3,1)";

const qs = (root: ParentNode, sel: string) => root.querySelector<HTMLElement>(sel);

/** Drives the real page. Each step animates the element that the board has already redrawn. */
export class DomStage implements Stage {
  readonly monitor: FrameMonitor;
  private active = 0;
  private lastFrame = 0;
  private loop = 0;

  constructor(
    private root: () => HTMLElement | null,
    private opts: {
      /** The light version of the big scenes, and no repeating motion. */
      simple: () => boolean;
      /** Plain fades only: motion is off, or the device asks for less of it. */
      calm?: () => boolean;
      onSlow: (seen: Smoothness) => void;
      view?: () => PublicView | null;
      /** Still Full, but with the small extras left out. */
      trimmed?: () => boolean;
      /** True while frames should not be judged, for example during the Screen check's own test. */
      ignoreFrames?: () => boolean;
    },
  ) {
    // A little slow is enough to trim the extras; Simple needs the screen to be clearly slow.
    this.monitor = new FrameMonitor(opts.onSlow, () => (opts.trimmed?.() ? SLOW_FRAME_MS : TRIM_FRAME_MS));
  }

  /** True while a step's motion is playing. */
  get busy(): boolean {
    return this.active > 0;
  }

  private judging(now: number): boolean {
    return now >= SETTLE_MS && document.visibilityState !== "hidden" && !this.opts.view?.()?.paused && !this.opts.ignoreFrames?.();
  }

  async play(step: Step, rate: number, reveal: Reveal = () => {}): Promise<void> {
    const root = this.root();
    if (!root) return;
    const ms = Math.max(30, step.ms / rate);
    this.watchFrames(true);
    try {
      await this.run(root, step, ms, reveal);
    } finally {
      this.watchFrames(false);
    }
  }

  private watchFrames(on: boolean): void {
    if (typeof requestAnimationFrame !== "function") return;
    this.active += on ? 1 : -1;
    if (on && this.active === 1) {
      this.lastFrame = 0;
      // One loop at a time: a loop left over from the step before stops at its next frame.
      const mine = ++this.loop;
      const tick = (t: number) => {
        if (this.active <= 0 || mine !== this.loop) return;
        const judging = this.judging(t);
        if (judging && this.lastFrame) this.monitor.frame(t - this.lastFrame);
        if (!judging) this.monitor.skip();
        this.lastFrame = judging ? t : 0;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  private calm(): boolean {
    return this.opts.calm?.() ?? false;
  }

  private ctx(reveal: Reveal): MomentCtx {
    return { simple: this.opts.simple(), calm: this.calm(), trimmed: () => this.opts.trimmed?.() ?? false, view: this.opts.view?.() ?? null, reveal };
  }

  private animate(el: Element | null, frames: Keyframe[], ms: number, easing = "cubic-bezier(.2,.8,.3,1)"): Promise<void> {
    if (!el || typeof (el as HTMLElement).animate !== "function") return Promise.resolve();
    const calm = this.calm();
    const a = (el as HTMLElement).animate(calm ? KEYFRAMES.fadeIn : frames, { duration: calm ? Math.min(ms, 250) : ms, easing });
    return a.finished.then(
      () => undefined,
      () => undefined,
    );
  }

  private run(root: HTMLElement, step: Step, ms: number, reveal: Reveal): Promise<void> {
    switch (step.kind) {
      case "dice":
        return Promise.all([...root.querySelectorAll("[data-dice] .die")].map((d, i) => this.animate(d, KEYFRAMES.diceTumble, ms - i * 60))).then(() => undefined);
      case "hop":
      case "jump":
        if (step.kind === "jump" && step.steps) return this.drive(root, step.player, step.to, step.steps, ms);
        return this.travel(root, step.player, step.from, step.to, ms, step.kind === "hop" ? 0.35 : 1.2);
      case "land":
        return this.animate(qs(root, "[data-landed]"), KEYFRAMES.signPop, ms);
      case "coins":
        return this.coins(root, step, ms, reveal);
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
      case "bankrupt":
        return bankruptEffect(root, step, ms, this.ctx(reveal));
      case "trade":
        return tradeEffect(root, step, ms, this.ctx(reveal));
      case "tradeList":
        return tradeListEffect(root, step, ms, this.ctx(reveal));
      case "moves":
        return movesEffect(root, step, ms, this.ctx(reveal));
      case "auction":
        return this.animate(qs(root, "[data-auction]"), KEYFRAMES.signPop, ms);
      case "bid":
        return this.animate(qs(root, "[data-bid]"), KEYFRAMES.amountPop, ms);
      case "sold":
        // The result stays up for the rest of the step.
        void this.animate(qs(root, "[data-sold]"), KEYFRAMES.stamp, Math.min(ms, 450), "ease-out");
        return new Promise((r) => setTimeout(r, ms));
      case "fullColour":
        return this.fullColour(root, step, ms);
      case "freed":
      case "stayed": {
        // The bars slide apart, or rattle and stay shut.
        const bars = [...root.querySelectorAll("[data-cell-bars] > *")];
        if (!this.calm())
          for (const [i, b] of bars.entries())
            void this.animate(b, step.kind === "freed" ? [{ transform: "translateX(0)" }, { transform: `translateX(${i ? 88 : -88}%)` }] : KEYFRAMES.caughtShake, Math.min(ms, 600), "ease-out");
        return new Promise((r) => setTimeout(r, ms));
      }
      case "notSold":
        void this.animate(qs(root, "[data-not-sold]"), KEYFRAMES.amountPop, Math.min(ms, 350));
        return new Promise((r) => setTimeout(r, ms));
      case "finalTurn":
        void this.animate(qs(root, "[data-note]"), KEYFRAMES.signPop, Math.min(ms, 450));
        return new Promise((r) => setTimeout(r, ms));
      case "celebrate":
        return celebrateEffect(root, step, ms, this.ctx(reveal));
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
    const a = tokenSpot(from, 0, 1);
    const b = tokenSpot(to, 0, 1);
    const dx = ((a.x - b.x) / 100) * w;
    const dy = ((a.y - b.y) / 100) * w;
    const up = (w / TRACK) * lift;
    // The turn ring slides along under the vehicle.
    const ring = qs(root, ".turn-ring");
    if (ring && el.classList.contains("current") && !this.calm())
      void ring.animate?.([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }], { duration: Math.min(160, ms), easing: "ease" });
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

  /** The whole walk as one motion past every square on the way. The token is already drawn on its new square. */
  private drive(root: HTMLElement, player: string, to: number, steps: number, ms: number): Promise<void> {
    const el = qs(root, `[data-token="${player}"]`);
    const board = qs(root, "[data-board]");
    if (!el || !board) return Promise.resolve();
    const w = board.clientWidth;
    const end = tokenSpot(to, 0, 1);
    const n = Math.abs(steps);
    const way = Array.from({ length: n + 1 }, (_, k) => {
      const at = tokenSpot((((to - Math.sign(steps) * (n - k)) % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE, 0, 1);
      return { x: ((at.x - end.x) / 100) * w, y: ((at.y - end.y) / 100) * w };
    });
    // Corners are bigger squares, so the time goes by distance: the speed stays even.
    const gone = [0];
    for (let k = 1; k <= n; k++) gone.push(gone[k - 1]! + Math.hypot(way[k]!.x - way[k - 1]!.x, way[k]!.y - way[k - 1]!.y));
    const offset = (k: number) => (gone[n] ? gone[k]! / gone[n]! : k / n);
    const ring = qs(root, ".turn-ring");
    if (ring && el.classList.contains("current") && !this.calm())
      void ring.animate?.(way.map((p, k) => ({ translate: `${p.x}px ${p.y}px`, offset: offset(k) })), { duration: ms, easing: DRIVE_EASE });
    return this.animate(el, way.map((p, k) => ({ transform: `translate(${p.x}px, ${p.y}px)`, offset: offset(k) })), ms, DRIVE_EASE);
  }

  /** The signs of the colour light up one after the other, then the words are there to read. */
  private async fullColour(root: HTMLElement, step: Extract<Step, { kind: "fullColour" }>, ms: number): Promise<void> {
    void this.animate(qs(root, "[data-note]"), KEYFRAMES.signPop, Math.min(ms, 400));
    if (!this.calm())
      step.squares.forEach((i, n) =>
        setTimeout(
          () => void this.animate(qs(root, `[data-square="${i}"] .sign-face`), [{ transform: "scale(1)" }, { transform: "scale(1.16)", offset: 0.3 }, { transform: "scale(1)" }], Math.min(700, ms / 2)),
          (n * ms) / 8,
        ),
      );
    await new Promise((r) => setTimeout(r, ms));
  }

  private coins(root: HTMLElement, step: Extract<Step, { kind: "coins" }>, ms: number, reveal: Reveal): Promise<void> {
    const pop = this.animate(qs(root, "[data-payment]"), KEYFRAMES.amountPop, Math.min(ms, 400));
    const { each, ...one } = step;
    if (!each) return coinsEffect(root, one, ms, this.ctx(reveal), pop);
    return Promise.all(each.ids.map((id) => coinsEffect(root, { ...one, [each.side]: id }, ms, this.ctx(reveal), pop))).then(() => {});
  }
}
