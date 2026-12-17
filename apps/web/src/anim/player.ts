import type { GameEvent, PublicView } from "@mte/engine";
import { applySteps, behindMs, DUR, duringMoment, fromPublic, isBetween, isMoment, isNote, onlyScenes, planTimeline, prioritize, totalMs, type MotionLevel, type Shown, type Step } from "./plan";

/** Where the motion happens. The real one drives the page; tests use a fake. */
export interface Stage {
  /**
   * Plays one step's motion at the given speed (1 = normal) and resolves when it is done. `reveal` draws
   * part of a big moment's result early, as the motion reaches it; the rest is drawn when the step ends.
   */
  play(step: Step, rate: number, reveal?: Reveal): Promise<void>;
}

export type Reveal = (part: { squares?: number[]; out?: boolean }) => void;

/** Up to this much queued motion plays at normal speed. */
export const NORMAL_SPEED_MS = 4000;
/** The fastest that ordinary motion plays. */
export const MAX_RATE = 6;
/** Further behind than this, each walk still waiting becomes one move, so even a very slow screen catches up. */
export const FAR_BEHIND_MS = 12_000;
/** A hidden board plays what happened in this long when it is shown again. Of anything older it shows only the result. */
export const AWAY_MS = 90_000;

/** With motion off nothing plays, so a sign over the board or an auction's result stays up this long and then goes. */
export const STILL_MS = 3500;

/** How fast the first of these steps plays. Big moments keep their own pace; only ordinary motion speeds up to catch up. */
export function rateFor(steps: readonly Step[]): number {
  const remaining = behindMs(steps);
  return !steps.length || isMoment(steps[0]!) || remaining <= NORMAL_SPEED_MS ? 1 : Math.min(MAX_RATE, Math.max(2, remaining / 2000));
}

/** The same steps with every walk as a single move from its start to its end. Nothing else is left out. */
export function condense(steps: readonly Step[]): Step[] {
  const out: Step[] = [];
  for (const st of steps) {
    const last = out.at(-1);
    if (st.kind === "jump" && st.steps) out.push({ kind: "jump", player: st.player, from: st.from, to: st.to, ms: DUR.jump });
    else if (st.kind !== "hop") out.push(st);
    else if (last?.kind === "jump" && last.player === st.player && last.to === st.from) out[out.length - 1] = { ...last, to: st.to };
    else out.push({ kind: "jump", player: st.player, from: st.from, to: st.to, ms: DUR.jump });
  }
  return out;
}

export interface AnimatorOptions {
  level?: MotionLevel;
  /** Called for every step that actually plays, so sound follows motion and skipped steps stay silent. */
  onStep?: (step: Step) => void;
}

/**
 * Keeps three things: the latest public state from the server, what the board shows, and the steps
 * in between. The board draws only what this shows, and when the queue is empty that is exactly the
 * latest public state (plus what the centre stage last displayed).
 */
export class Animator {
  latest: PublicView | null = null;
  shown: Shown | null = null;
  private queue: Step[] = [];
  /** What the board will show once the queue has played. */
  private projected: Shown | null = null;
  private running = false;
  private generation = 0;
  private idle: (() => void)[] = [];
  level: MotionLevel;
  hidden = false;
  /** The step that is playing, and what the board showed before it. */
  private current: { before: Shown; step: Step } | null = null;
  /** While hidden: the steps nobody saw, batch by batch, with what the board showed before each. */
  private away: { at: number; from: Shown; steps: Step[] }[] = [];

  constructor(
    private stage: Stage,
    private emit: (s: Shown) => void,
    private opts: AnimatorOptions = {},
  ) {
    this.level = opts.level ?? "full";
  }

  get pending(): number {
    return this.queue.length;
  }

  /** Calls `fn` once no motion is playing: at once when there is none. */
  whenIdle(fn: () => void): void {
    if (this.running) this.idle.push(fn);
    else fn();
  }

  private nowIdle(): void {
    for (const fn of this.idle.splice(0)) fn();
  }

  get queuedMs(): number {
    return totalMs(this.queue);
  }

  /**
   * A new public state and the events that produced it. `snapshot` marks the first state after a
   * connection opens: it is shown as it is, and nothing from before the connection is replayed.
   */
  receive(pub: PublicView, events: readonly GameEvent[], snapshot = false): void {
    this.latest = pub;
    if (snapshot || !this.shown) {
      this.away = [];
      return this.snapTo(pub);
    }
    if (this.hidden && !this.running) this.missed(events);
    const off = this.level === "off";
    const base = this.projected ?? this.shown;
    const plan = planTimeline(events, base, off ? "simple" : this.level);
    const scenes = plan.steps.some(isBetween);
    if (!this.running && (this.hidden || (off && !scenes))) return this.instant(pub, events);
    if (off) plan.steps = onlyScenes(plan.steps);
    if (plan.resync) return this.snapTo(pub);
    if (plan.steps.length === 0) {
      if (!this.running) this.settle();
      return;
    }
    this.queue.push(...plan.steps);
    // The celebration plays first: anything still queued before it is cut short.
    if (plan.steps.some((st) => st.kind === "celebrate")) this.queue = prioritize(this.queue);
    this.projected = applySteps(base, plan.steps);
    if (behindMs(this.queue) > FAR_BEHIND_MS) this.queue = condense(this.queue);
    if (!this.running) void this.run();
  }

  setLevel(level: MotionLevel): void {
    this.level = level;
    if (level !== "off") return;
    this.away = [];
    if (this.latest) this.snapTo(this.latest);
  }

  /**
   * A hidden tab is throttled by the browser, so it stops animating and follows the game without motion. Shown again,
   * the board goes back to where it was and plays what nobody saw.
   */
  setHidden(hidden: boolean): void {
    if (hidden === this.hidden) return;
    this.hidden = hidden;
    if (!hidden) return this.playMissed();
    this.away = [];
    if (!this.latest || (!this.running && !this.queue.length)) return;
    // The step that was cut short plays again from its start.
    if (this.level !== "off") this.away = [{ at: Date.now(), from: this.current?.before ?? this.shown!, steps: [...(this.current ? [this.current.step] : []), ...this.queue] }];
    this.snapTo(this.latest);
  }

  private missed(events: readonly GameEvent[]): void {
    if (this.level === "off") return;
    const before = this.away.at(-1);
    const from = before ? applySteps(before.from, before.steps) : this.shown!;
    const plan = planTimeline(events, from, this.level);
    if (plan.resync) this.away = [];
    else if (plan.steps.length) this.away.push({ at: Date.now(), from, steps: plan.steps });
  }

  private playMissed(): void {
    const since = Date.now() - AWAY_MS;
    const batches = this.away.filter((b) => b.at >= since);
    this.away = [];
    const steps = prioritize(batches.flatMap((b) => b.steps));
    if (!steps.length || this.running || this.level === "off") return;
    this.shown = batches[0]!.from;
    this.projected = applySteps(this.shown, steps);
    this.queue = behindMs(steps) > FAR_BEHIND_MS ? condense(steps) : steps;
    this.emit(this.shown);
    void this.run();
  }

  /** No motion: the centre stage still shows what happened, and the board jumps to the latest state. */
  private instant(pub: PublicView, events: readonly GameEvent[]): void {
    const plan = planTimeline(events, this.shown!, "simple");
    if (plan.resync) return this.snapTo(pub);
    const end = applySteps(this.shown!, plan.steps);
    const settled = fromPublic(pub, end);
    // The last of them that would be gone at once. An auction that is already running leaves no time for one.
    const sign = [...plan.steps].reverse().find((st) => st.kind === "fullColour" || st.kind === "finalTurn");
    const still: Shown = pub.auction || pub.phase !== "playing" || this.hidden ? settled : { ...settled, sold: end.sold, note: sign && isNote(sign) ? sign : settled.note };
    this.shown = still;
    this.emit(still);
    if (still.sold !== settled.sold || still.note !== settled.note)
      setTimeout(() => {
        if (this.shown !== still) return;
        this.shown = settled;
        this.emit(settled);
      }, STILL_MS);
  }

  /** Drops the queue and shows exactly the latest public state. */
  snapTo(pub: PublicView): void {
    this.generation++;
    this.queue = [];
    this.current = null;
    this.projected = null;
    this.running = false;
    this.shown = fromPublic(pub, this.shown ?? undefined);
    this.emit(this.shown);
    this.nowIdle();
  }

  private settle(): void {
    if (!this.latest) return;
    this.projected = null;
    this.shown = fromPublic(this.latest, this.shown ?? undefined);
    this.emit(this.shown);
  }

  private async run(): Promise<void> {
    this.running = true;
    const gen = this.generation;
    while (this.queue.length) {
      const step = this.queue.shift()!;
      const rate = rateFor([step, ...this.queue]);
      const before = this.shown!;
      this.current = { before, step };
      const after = applySteps(before, [step]);
      const done = { squares: new Set<number>(), out: false };
      this.shown = duringMoment(before, step, done);
      // The celebration is the last thing: from here the board shows the final state (standings included).
      if (step.kind === "celebrate" && this.latest?.phase === "ended") this.shown = { ...this.shown, pub: this.latest };
      this.emit(this.shown);
      if (step.ms > 0 || this.level !== "off") this.opts.onStep?.(step);
      try {
        await this.stage.play(step, rate, (part) => {
          if (gen !== this.generation || this.shown === after) return;
          for (const i of part.squares ?? []) done.squares.add(i);
          if (part.out) done.out = true;
          this.shown = duringMoment(before, step, done);
          this.emit(this.shown);
        });
      } catch {
        // A failed effect never holds up the game.
      }
      if (gen !== this.generation) return;
      if (step.kind === "bankrupt" || step.kind === "trade" || step.kind === "tradeList" || step.kind === "moves") this.shown = after;
    }
    this.running = false;
    this.current = null;
    this.settle();
    this.nowIdle();
  }
}
