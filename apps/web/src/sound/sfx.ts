import type { GameEvent } from "@mte/engine";
import type { Step } from "../anim/plan";
import { sharedAudio, type AudioLike } from "./audio";
import { effectsOut } from "./volume";

/**
 * Sound effects for the board screen, generated in the browser with the Web Audio API.
 * No audio files: nothing to license, nothing to download. Each effect is one function,
 * so a recorded sample can replace it later. A phone has its own three sounds (phoneSounds.ts).
 */

export type Effect =
  | "dice"
  | "hop"
  | "coins"
  | "stamp"
  | "build"
  | "mortgage"
  | "card"
  | "caught"
  | "turn"
  | "land"
  | "out"
  | "auction"
  | "bid"
  | "unsold"
  | "complete"
  | "freed"
  | "stayed"
  | "final"
  | "tick"
  | "join"
  | "start"
  | "win"
  | "tap";

export type { AudioLike } from "./audio";

export function effectFor(step: Step): Effect | null {
  switch (step.kind) {
    case "dice":
      return "dice";
    case "hop":
      return "hop";
    case "jump":
      return "hop";
    case "land":
      return "land";
    case "coins":
      return "coins";
    case "stamp":
      return "stamp";
    case "build":
    case "moves":
      return "build";
    case "mortgage":
      return "mortgage";
    case "card":
      return "card";
    case "caught":
      return "caught";
    case "turn":
      return "turn";
    case "out":
    case "bankrupt":
      return "out";
    case "trade":
    case "tradeList":
      return "stamp";
    case "auction":
      return "auction";
    case "bid":
      return "bid";
    case "sold":
      return step.player ? "stamp" : "unsold";
    case "notSold":
      return "unsold";
    case "fullColour":
      return "complete";
    case "freed":
      return "freed";
    case "stayed":
      return "stayed";
    case "finalTurn":
      return "final";
    default:
      return null;
  }
}

/** Events that have no motion on the board but still deserve a sound. */
export function effectForEvent(e: GameEvent): Effect | null {
  switch (e.type) {
    case "joined":
      return "join";
    case "started":
      return "start";
    case "openingRolled":
      return "dice";
    case "ended":
      return e.reason === "newGame" ? null : "win";
    default:
      return null;
  }
}

type Make = () => AudioLike | null;

export class Sfx {
  private ctx: AudioLike | null | undefined;
  /** The room's setting: when false nothing plays. */
  on = true;

  constructor(private make: Make = sharedAudio) {}
  /** Hops in quick succession climb a scale, so a token bounces up the board. */
  private hopRun = { n: 0, at: -1 };

  private audio(): AudioLike | null {
    if (this.ctx === undefined) {
      try {
        this.ctx = this.make();
      } catch {
        this.ctx = null;
      }
    }
    return this.ctx;
  }

  /** True when the browser is holding audio back until someone taps the page. */
  get blocked(): boolean {
    const a = this.audio();
    return a !== null && a.state === "suspended";
  }

  /** True when this browser has no audio at all. */
  get unavailable(): boolean {
    return this.audio() === null;
  }

  /** Call from a tap or click: lets the browser start audio. */
  async unlock(): Promise<boolean> {
    const a = this.audio();
    if (!a) return false;
    try {
      await a.resume();
    } catch {
      return false;
    }
    return a.state === "running";
  }

  forStep(step: Step): void {
    const e = effectFor(step);
    if (e) this.play(e);
  }

  forEvent(event: GameEvent): void {
    const e = effectForEvent(event);
    if (e) this.play(e);
  }

  /** Plays one effect. Never throws: a failing effect is silent and the rest still work. */
  play(effect: Effect): boolean {
    if (!this.on) return false;
    const a = this.audio();
    if (!a || a.state !== "running") return false;
    try {
      if (effect === "hop") {
        this.hopRun = a.currentTime - this.hopRun.at < 0.6 ? { n: this.hopRun.n + 1, at: a.currentTime } : { n: 0, at: a.currentTime };
        hop(a, a.currentTime, this.hopRun.n);
        return true;
      }
      EFFECTS[effect](a, a.currentTime);
      return true;
    } catch {
      return false;
    }
  }
}

/** Notes of a C major scale, a few octaves, so every effect stays in the same happy key as the music. */
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.51, G6 = 1567.98, C7 = 2093.0;

interface ToneOpts {
  type?: OscillatorType;
  gain?: number;
  /** Glide to this frequency over the note. */
  to?: number;
  attack?: number;
}

export function tone(a: AudioLike, t: number, freq: number, dur: number, opts: ToneOpts = {}): void {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = opts.type ?? "triangle";
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.15, t + (opts.attack ?? 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(effectsOut(a));
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A bell-like ding: a sine with a quieter, higher partial. */
export function bell(a: AudioLike, t: number, freq: number, dur = 0.5, gain = 0.12): void {
  tone(a, t, freq, dur, { type: "sine", gain });
  tone(a, t, freq * 2.76, dur * 0.4, { type: "sine", gain: gain * 0.25 });
}

function noise(a: AudioLike, t: number, dur: number, opts: { gain?: number; filter?: BiquadFilterType; freq?: number } = {}): void {
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = opts.filter ?? "bandpass";
  f.frequency.setValueAtTime(opts.freq ?? 1800, t);
  const g = a.createGain();
  g.gain.setValueAtTime(opts.gain ?? 0.25, t);
  src.connect(f);
  f.connect(g);
  g.connect(effectsOut(a));
  src.start(t);
  src.stop(t + dur + 0.02);
}

/** A bouncy "boing": a quick upward glide; the n-th hop in a row sits higher up the scale. */
function hop(a: AudioLike, t: number, n: number): void {
  const f = SCALE[Math.min(5 + (n % 8), SCALE.length - 1)]!;
  tone(a, t, f * 0.75, 0.09, { type: "sine", gain: 0.12, to: f * 1.25 });
  tone(a, t + 0.01, f * 2, 0.05, { type: "triangle", gain: 0.03 });
}

const EFFECTS: Record<Exclude<Effect, "hop">, (a: AudioLike, t: number) => void> = {
  // Wooden dice clattering on the table, then a bright two-note "ta-da".
  dice: (a, t) => {
    for (let i = 0; i < 7; i++) noise(a, t + i * 0.055 + Math.random() * 0.02, 0.03, { freq: 1800 + Math.random() * 1600, gain: 0.32 });
    bell(a, t + 0.42, G5, 0.3, 0.09);
    bell(a, t + 0.52, C6, 0.45, 0.1);
  },
  land: (a, t) => {
    tone(a, t, E5, 0.12, { type: "triangle", gain: 0.1 });
    tone(a, t + 0.07, G5, 0.2, { type: "triangle", gain: 0.1 });
  },
  // A sparkly run of coins.
  coins: (a, t) => {
    [C6, E6, G6, C7, G6, C7].forEach((f, i) => bell(a, t + i * 0.055, f, 0.22, 0.07));
  },
  // A soft thump, then a happy ding for "it's yours".
  stamp: (a, t) => {
    noise(a, t, 0.06, { filter: "lowpass", freq: 500, gain: 0.45 });
    tone(a, t, 160, 0.12, { type: "sine", gain: 0.25, to: 90 });
    bell(a, t + 0.1, E6, 0.4, 0.1);
    bell(a, t + 0.18, G6, 0.5, 0.08);
  },
  // Hammer taps rising into a chord.
  build: (a, t) => {
    [C5, E5, G5, C6].forEach((f, i) => {
      noise(a, t + i * 0.09, 0.02, { freq: 3000, gain: 0.15 });
      tone(a, t + i * 0.09, f, 0.18, { type: "square", gain: 0.035 });
    });
    bell(a, t + 0.38, E6, 0.5, 0.08);
  },
  // A gentle "hmm" downward, not a sad one.
  mortgage: (a, t) => {
    tone(a, t, G5, 0.16, { type: "triangle", gain: 0.09 });
    tone(a, t + 0.12, E5, 0.24, { type: "triangle", gain: 0.09 });
  },
  // A card flip and a sparkle.
  card: (a, t) => {
    noise(a, t, 0.09, { filter: "highpass", freq: 2500, gain: 0.22 });
    [G5, C6, E6].forEach((f, i) => bell(a, t + 0.08 + i * 0.06, f, 0.3, 0.06));
  },
  // A playful police whistle: two trills.
  caught: (a, t) => {
    for (let i = 0; i < 6; i++) tone(a, t + i * 0.06, i % 2 ? 2350 : 2100, 0.06, { type: "sine", gain: 0.1 });
    tone(a, t + 0.42, 2100, 0.3, { type: "sine", gain: 0.1, to: 2500 });
  },
  // A jeepney's beep-beep, then a little chime.
  turn: (a, t) => {
    for (const at of [0, 0.2]) {
      tone(a, t + at, 440, 0.14, { type: "sawtooth", gain: 0.05 });
      tone(a, t + at, 554.37, 0.14, { type: "sawtooth", gain: 0.04 });
    }
    bell(a, t + 0.44, C6, 0.35, 0.07);
  },
  // A comic slide-whistle down: out, but with a smile.
  out: (a, t) => tone(a, t, 1200, 0.6, { type: "sine", gain: 0.1, to: 300 }),
  // Three knocks on the table and a chime: bidding is open.
  auction: (a, t) => {
    for (const at of [0, 0.16, 0.32]) {
      noise(a, t + at, 0.05, { filter: "lowpass", freq: 900, gain: 0.4 });
      tone(a, t + at, 220, 0.08, { type: "sine", gain: 0.2, to: 140 });
    }
    bell(a, t + 0.5, G5, 0.3, 0.08);
    bell(a, t + 0.6, E6, 0.45, 0.08);
  },
  // A raised hand: one quick step up.
  bid: (a, t) => {
    bell(a, t, C6, 0.16, 0.08);
    bell(a, t + 0.08, G6, 0.28, 0.08);
  },
  // Nobody wanted it: two soft steps down.
  unsold: (a, t) => {
    tone(a, t, E5, 0.18, { type: "triangle", gain: 0.08 });
    tone(a, t + 0.16, C5, 0.3, { type: "triangle", gain: 0.08 });
  },
  // The whole colour: one sparkle for each sign, then the chord.
  complete: (a, t) => {
    [C5, E5, G5].forEach((f, i) => bell(a, t + i * 0.22, f, 0.35, 0.09));
    [C6, E6, G6].forEach((f) => bell(a, t + 0.72, f, 0.8, 0.07));
  },
  // A bolt slides back, then two happy steps up.
  freed: (a, t) => {
    noise(a, t, 0.12, { freq: 1200, gain: 0.25 });
    bell(a, t + 0.14, G5, 0.2, 0.08);
    bell(a, t + 0.24, C6, 0.35, 0.08);
  },
  // The bars rattle and stay shut.
  stayed: (a, t) => {
    for (const at of [0, 0.09, 0.18]) noise(a, t + at, 0.04, { freq: 900, gain: 0.25 });
    tone(a, t + 0.26, E5, 0.25, { type: "triangle", gain: 0.07, to: C5 });
  },
  // A bell for the last round.
  final: (a, t) => {
    for (const at of [0, 0.35, 0.7]) bell(a, t + at, G5, 0.6, 0.11);
  },
  // One soft tick of the turn clock.
  tick: (a, t) => tone(a, t, 1000, 0.035, { type: "sine", gain: 0.05 }),
  // Someone joined: a quick rising "hello".
  join: (a, t) => {
    bell(a, t, G5, 0.25, 0.09);
    bell(a, t + 0.09, C6, 0.25, 0.09);
    bell(a, t + 0.18, E6, 0.4, 0.09);
  },
  // Let's go! A short fanfare.
  start: (a, t) => {
    const notes: [number, number, number][] = [
      [C5, 0, 0.12],
      [E5, 0.12, 0.12],
      [G5, 0.24, 0.12],
      [C6, 0.36, 0.5],
    ];
    for (const [f, at, d] of notes) {
      tone(a, t + at, f, d, { type: "square", gain: 0.05 });
      tone(a, t + at, f * 2, d, { type: "triangle", gain: 0.04 });
    }
    bell(a, t + 0.36, G6, 0.6, 0.06);
  },
  // The winner: a longer fanfare with a sparkle on top.
  win: (a, t) => {
    const run = [C5, E5, G5, C6, G5, C6, E6, G6, C7];
    run.forEach((f, i) => tone(a, t + i * 0.1, f, i === run.length - 1 ? 0.9 : 0.14, { type: "square", gain: 0.045 }));
    [C7, G6, C7].forEach((f, i) => bell(a, t + 0.95 + i * 0.12, f, 0.5, 0.06));
  },
  // A light tap for buttons on the start page.
  tap: (a, t) => tone(a, t, G5, 0.06, { type: "triangle", gain: 0.06 }),
};
