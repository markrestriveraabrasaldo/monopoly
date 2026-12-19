import { sharedAudio, type AudioLike } from "./audio";
import { loudness } from "./volume";
import { DUCK_SHARE, isDucked, onDuck } from "./duck";

/**
 * The game's own background music: a cheerful, original 8-bar loop made in the browser (no recordings, nothing
 * to license). Strummed chords, a bouncy bass, a whistled tune and a shaker, in C major at an easy island pace.
 * It plays well under the sound effects and fades in and out.
 */

const BPM = 112;
const EIGHTH = 60 / BPM / 2;
const LOOK_AHEAD_S = 0.35;
/**
 * In a background tab the browser runs the scheduler's timer at most once a second, so the notes are queued this far
 * ahead instead, and the tune plays on without gaps. Turning the music off still fades at once (the notes go through the fading bus).
 */
const HIDDEN_LOOK_AHEAD_S = 2.5;
const hidden = () => globalThis.document?.visibilityState === "hidden";
const TICK_MS = 100;
/** Music level, well under the effects (which peak around 0.1 to 0.3). */
export const MUSIC_LEVEL = 0.32;

// Frequencies (Hz).
const N: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

/** One chord a bar: I V vi IV I V IV V. */
const CHORDS: { notes: string[]; bass: [string, string] }[] = [
  { notes: ["C4", "E4", "G4"], bass: ["C3", "G3"] },
  { notes: ["B3", "D4", "G4"], bass: ["G3", "D3"] },
  { notes: ["C4", "E4", "A4"], bass: ["A3", "E3"] },
  { notes: ["C4", "F4", "A4"], bass: ["F3", "C3"] },
  { notes: ["C4", "E4", "G4"], bass: ["C3", "G3"] },
  { notes: ["B3", "D4", "G4"], bass: ["G3", "D3"] },
  { notes: ["C4", "F4", "A4"], bass: ["F3", "C3"] },
  { notes: ["B3", "D4", "G4"], bass: ["G3", "B3"] },
];

/** The tune, eight eighth-notes a bar ("-" holds, "." rests). Written for this game. */
const TUNE: string[][] = [
  ["E5", "-", "G5", "E5", "D5", "C5", "D5", "-"],
  ["D5", "-", "B4", "D5", "G5", "-", ".", "."],
  ["C5", "-", "E5", "A5", "G5", "E5", "C5", "-"],
  ["A4", "C5", "F5", "-", "E5", "D5", "C5", "."],
  ["E5", "-", "G5", "E5", "A5", "G5", "E5", "D5"],
  ["D5", "-", "G5", "-", "B4", "D5", ".", "."],
  ["C5", "-", "A4", "C5", "F5", "E5", "D5", "C5"],
  ["D5", "-", "-", ".", "G4", "B4", "D5", "."],
];

/** Island strum: down, down-up, up-down-up (eighths that get a strum, and which way). */
const STRUM: (null | "d" | "u")[] = ["d", null, "d", "u", null, "u", "d", "u"];

type Make = () => AudioLike | null;

export class Music {
  private ctx: AudioLike | null | undefined;
  private bus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextAt = 0;
  private wanted = false;

  constructor(
    private make: Make = sharedAudio,
    // Wrapped: browsers refuse setInterval called on another object ("Illegal invocation").
    private clock: { set: typeof setInterval; clear: typeof clearInterval } = {
      set: ((fn: () => void, ms: number) => setInterval(fn, ms)) as typeof setInterval,
      clear: ((id: ReturnType<typeof setInterval>) => clearInterval(id)) as typeof clearInterval,
    },
  ) {}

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

  /** True while the music should be heard (it may still wait for a tap before the browser lets it start). */
  get playing(): boolean {
    return this.wanted;
  }

  /** Turns the music on or off, fading. Safe to call repeatedly with the same value. */
  set(on: boolean): void {
    if (on === this.wanted) return;
    this.wanted = on;
    const a = this.audio();
    if (!a) return;
    if (on) {
      if (!this.bus) {
        this.bus = a.createGain();
        this.bus.connect(a.destination);
      }
      this.fade(a, this.level(), 1.2);
      this.step = 0;
      this.nextAt = 0;
      if (!this.timer) this.timer = this.clock.set(() => this.schedule(), TICK_MS);
      globalThis.document?.addEventListener("visibilitychange", this.onVisible);
      this.schedule();
    } else {
      if (this.bus) this.fade(a, 0.0001, 0.6);
      if (this.timer) {
        this.clock.clear(this.timer);
        this.timer = null;
      }
      globalThis.document?.removeEventListener("visibilitychange", this.onVisible);
    }
  }

  /** The moment the tab goes into the background, queue the longer stretch of notes. */
  private onVisible = () => this.schedule();

  private ducked = isDucked();
  private offDuck = onDuck((on) => this.duck(on));

  private level(): number {
    return MUSIC_LEVEL * this.share * (this.ducked ? DUCK_SHARE : 1);
  }

  private share = 1;
  /** The room's music level, 1 to 10. */
  setLevel(level: number): void {
    if (this.share === loudness(level)) return;
    this.share = loudness(level);
    const a = this.wanted ? this.audio() : null;
    if (a && this.bus) this.fade(a, this.level(), 0.2);
  }

  /** Quieter while the narrator speaks; back to normal after. Does nothing while the music is off. */
  duck(on: boolean): void {
    this.ducked = on;
    const a = this.wanted ? this.audio() : null;
    if (a && this.bus) this.fade(a, this.level(), 0.3);
  }

  private fade(a: AudioLike, to: number, s: number): void {
    const g = this.bus!.gain;
    const t = a.currentTime;
    g.cancelScheduledValues?.(t);
    g.setValueAtTime(Math.max(0.0001, g.value || 0.0001), t);
    g.exponentialRampToValueAtTime(to, t + s);
  }

  /** Schedules the notes that fall within the look-ahead window. Waits silently while the browser holds audio back. */
  schedule(): void {
    const a = this.audio();
    if (!a || !this.bus || !this.wanted || a.state !== "running") return;
    if (this.nextAt < a.currentTime) this.nextAt = a.currentTime + 0.05;
    const ahead = hidden() ? HIDDEN_LOOK_AHEAD_S : LOOK_AHEAD_S;
    while (this.nextAt < a.currentTime + ahead) {
      try {
        this.play(a, this.step, this.nextAt);
      } catch {
        // A note that fails is skipped; the loop carries on.
      }
      this.step = (this.step + 1) % (CHORDS.length * 8);
      this.nextAt += EIGHTH;
    }
  }

  private play(a: AudioLike, step: number, t: number): void {
    const bar = Math.floor(step / 8);
    const e = step % 8;
    const chord = CHORDS[bar]!;
    const out = this.bus!;
    // Strummed chord, a few milliseconds between strings; up-strums are lighter and start from the top.
    const dir = STRUM[e];
    if (dir) {
      const strings = dir === "d" ? chord.notes : [...chord.notes].reverse();
      strings.forEach((n, i) => pluck(a, out, t + i * 0.012, N[n]!, dir === "d" ? 0.07 : 0.045));
    }
    // Bass on beats 1 and 3, a pickup before the next bar.
    if (e === 0) note(a, out, t, N[chord.bass[0]]!, EIGHTH * 1.8, "triangle", 0.16);
    if (e === 4) note(a, out, t, N[chord.bass[1]]!, EIGHTH * 1.8, "triangle", 0.14);
    if (e === 7) note(a, out, t, N[chord.bass[0]]! * 1.5, EIGHTH * 0.9, "triangle", 0.1);
    // The tune; "-" holds the previous note, "." rests.
    const m = TUNE[bar]![e]!;
    if (m !== "-" && m !== ".") {
      let len = 1;
      while (e + len < 8 && TUNE[bar]![e + len] === "-") len++;
      note(a, out, t, N[m]!, EIGHTH * len * 0.95, "sine", 0.09, true);
    }
    // Shaker on every eighth, accented off the beat.
    shaker(a, out, t, e % 2 ? 0.05 : 0.025);
  }
}

function pluck(a: AudioLike, out: AudioNode, t: number, f: number, gain: number): void {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + 0.4);
}

function note(a: AudioLike, out: AudioNode, t: number, f: number, dur: number, type: OscillatorType, gain: number, vibrato = false): void {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  // A whistled tune slides up into the note.
  if (vibrato) {
    o.frequency.setValueAtTime(f * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(gain * 0.6, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function shaker(a: AudioLike, out: AudioNode, t: number, gain: number): void {
  const len = Math.max(1, Math.floor(a.sampleRate * 0.04));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "highpass";
  f.frequency.setValueAtTime(6000, t);
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  src.connect(f);
  f.connect(g);
  g.connect(out);
  src.start(t);
  src.stop(t + 0.05);
}

let shared: Music | null = null;
/** One music player per page, shared by the start page and the board. */
export function sharedMusic(): Music {
  shared ??= new Music();
  return shared;
}
