import type { Step } from "../anim/plan";

/**
 * Sound effects for the board screen, generated in the browser with the Web Audio API.
 * No audio files: nothing to license, nothing to download. Each effect is one function,
 * so a recorded sample can replace it later. Phones never use this module.
 */

export type Effect = "dice" | "hop" | "coins" | "stamp" | "build" | "mortgage" | "card" | "caught" | "turn" | "land" | "out";

/** The parts of an AudioContext this module uses, so tests can pass a fake. */
export type AudioLike = Pick<AudioContext, "currentTime" | "state" | "resume" | "createOscillator" | "createGain" | "createBuffer" | "createBufferSource" | "createBiquadFilter" | "destination" | "sampleRate">;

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
      return "out";
    default:
      return null;
  }
}

type Make = () => AudioLike | null;

const defaultMake: Make = () => {
  const Ctor = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ??
    (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Ctor ? new Ctor() : null;
};

export class Sfx {
  private ctx: AudioLike | null | undefined;
  /** The room's setting: when false nothing plays. */
  on = true;

  constructor(private make: Make = defaultMake) {}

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

  /** Plays one effect. Never throws: a failing effect is silent and the rest still work. */
  play(effect: Effect): boolean {
    if (!this.on) return false;
    const a = this.audio();
    if (!a || a.state !== "running") return false;
    try {
      EFFECTS[effect](a, a.currentTime);
      return true;
    } catch {
      return false;
    }
  }
}

function tone(a: AudioLike, t: number, freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; to?: number } = {}): void {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = opts.type ?? "triangle";
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.15, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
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
  g.connect(a.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
}

const EFFECTS: Record<Effect, (a: AudioLike, t: number) => void> = {
  dice: (a, t) => {
    for (let i = 0; i < 6; i++) noise(a, t + i * 0.07 + Math.random() * 0.02, 0.035, { freq: 2500 + i * 200, gain: 0.3 });
  },
  hop: (a, t) => tone(a, t, 620, 0.05, { type: "square", gain: 0.04 }),
  land: (a, t) => tone(a, t, 880, 0.12, { gain: 0.12 }),
  coins: (a, t) => {
    [1318, 1760, 1568, 2093].forEach((f, i) => tone(a, t + i * 0.08, f, 0.12, { type: "triangle", gain: 0.1 }));
  },
  stamp: (a, t) => {
    noise(a, t, 0.08, { filter: "lowpass", freq: 400, gain: 0.5 });
    tone(a, t, 140, 0.14, { type: "sine", gain: 0.3, to: 70 });
  },
  build: (a, t) => tone(a, t, 520, 0.14, { type: "square", gain: 0.06, to: 880 }),
  mortgage: (a, t) => tone(a, t, 330, 0.25, { type: "triangle", gain: 0.12, to: 196 }),
  card: (a, t) => noise(a, t, 0.14, { filter: "highpass", freq: 3000, gain: 0.25 }),
  caught: (a, t) => {
    for (let i = 0; i < 4; i++) tone(a, t + i * 0.09, i % 2 ? 2400 : 2100, 0.08, { type: "sine", gain: 0.12 });
  },
  // Two short horn notes, like a jeepney's beep-beep.
  turn: (a, t) => {
    tone(a, t, 392, 0.16, { type: "sawtooth", gain: 0.07 });
    tone(a, t, 494, 0.16, { type: "sawtooth", gain: 0.05 });
    tone(a, t + 0.22, 392, 0.2, { type: "sawtooth", gain: 0.07 });
    tone(a, t + 0.22, 494, 0.2, { type: "sawtooth", gain: 0.05 });
  },
  out: (a, t) => tone(a, t, 400, 0.45, { type: "triangle", gain: 0.12, to: 130 }),
};
