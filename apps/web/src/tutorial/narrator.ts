import { setDucked } from "../sound/duck";
import type { Lang } from "./script";

/** The parts of an HTMLAudioElement the narrator uses (a fake in tests). */
export interface VoiceEl {
  src: string;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  onplaying: (() => void) | null;
  play(): Promise<void>;
  pause(): void;
  currentTime: number;
}

/** How a line is being given: spoken, captions only because sound is off, or captions only after a problem. */
export type VoiceStatus = "voice" | "captions" | "failed" | "blocked";

export interface NarratorOpts {
  makeAudio?: () => VoiceEl;
  base?: string;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (t: unknown) => void;
  now?: () => number;
}

/** How long a caption stays up when there is no voice: about 60 ms a character, at least 2.5 seconds. */
export function captionMs(text: string): number {
  return Math.max(2500, text.length * 60);
}

/**
 * A breath between a spoken line and the next. A TV plays sound up to about half a second after the browser says
 * the line has ended, so going on at once would cut off the last words.
 */
export const LINE_GAP_MS = 700;

export const voiceUrl = (base: string, lang: Lang, id: string) => `${base}/${lang}/${id}.mp3`;

interface Current {
  lang: Lang;
  id: string;
  text: string;
  done: () => void;
  audio: VoiceEl | null;
  timer: unknown;
  /** Caption time left, for captions-only lines (kept across a pause). */
  left: number;
  startedAt: number;
  paused: boolean;
  finished: boolean;
  /** The voice has said the whole line; only the breath after it is left. */
  spoken: boolean;
}

/**
 * Plays one tutorial line at a time: the generated voice file if it loads, otherwise the caption alone for a
 * time based on its length. The music is quieter only while the voice is actually playing.
 */
export class Narrator {
  private cur: Current | null = null;
  private onStatus: (s: VoiceStatus) => void = () => {};
  private makeAudio: () => VoiceEl;
  private base: string;
  private setTimer: (fn: () => void, ms: number) => unknown;
  private clearTimer: (t: unknown) => void;
  private now: () => number;

  constructor(opts: NarratorOpts = {}) {
    this.makeAudio = opts.makeAudio ?? (() => new Audio() as unknown as VoiceEl);
    this.base = opts.base ?? "/tutorial";
    this.setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = opts.clearTimer ?? ((t) => clearTimeout(t as ReturnType<typeof setTimeout>));
    this.now = opts.now ?? (() => Date.now());
  }

  status(fn: (s: VoiceStatus) => void): void {
    this.onStatus = fn;
  }

  /** Starts a line; `done` is called once when it has been heard (or shown) in full. Replaces any line playing. */
  play(line: { lang: Lang; id: string; text: string }, sound: boolean, done: () => void): void {
    this.stop();
    const cur: Current = { ...line, done, audio: null, timer: null, left: captionMs(line.text), startedAt: this.now(), paused: false, finished: false, spoken: false };
    this.cur = cur;
    if (!sound) return this.captions(cur, "captions");
    const a = this.makeAudio();
    cur.audio = a;
    a.onplaying = () => {
      if (this.cur !== cur) return;
      setDucked(true);
      this.onStatus("voice");
    };
    a.onended = () => this.breathe(cur);
    a.onerror = () => this.fallBack(cur, "failed");
    a.src = voiceUrl(this.base, line.lang, line.id);
    a.play().catch((err: unknown) => {
      const blocked = (err as { name?: string } | null)?.name === "NotAllowedError";
      this.fallBack(cur, blocked ? "blocked" : "failed");
    });
  }

  /** After a tap unlocked sound: speak the current line again from the start, if it was held back. */
  unlock(): void {
    const c = this.cur;
    if (!c || c.finished || c.audio || c.spoken) return;
    this.play({ lang: c.lang, id: c.id, text: c.text }, true, c.done);
  }

  pause(): void {
    const c = this.cur;
    if (!c || c.paused || c.finished) return;
    c.paused = true;
    setDucked(false);
    if (c.audio) {
      c.audio.pause();
    } else if (c.timer !== null) {
      this.clearTimer(c.timer);
      c.timer = null;
      c.left = Math.max(0, c.left - (this.now() - c.startedAt));
    }
  }

  resume(): void {
    const c = this.cur;
    if (!c || !c.paused || c.finished) return;
    c.paused = false;
    if (c.audio) {
      c.audio.play().catch(() => this.fallBack(c, "failed"));
    } else {
      c.startedAt = this.now();
      c.timer = this.setTimer(() => this.finish(c), c.left);
    }
  }

  /** Stops whatever is playing without calling its `done`. */
  stop(): void {
    const c = this.cur;
    if (!c) return;
    c.finished = true;
    if (c.timer !== null) this.clearTimer(c.timer);
    if (c.audio) {
      c.audio.onended = c.audio.onerror = c.audio.onplaying = null;
      c.audio.pause();
    }
    this.cur = null;
    setDucked(false);
  }

  private fallBack(c: Current, why: VoiceStatus): void {
    if (this.cur !== c || c.finished) return;
    if (c.audio) {
      c.audio.onended = c.audio.onerror = c.audio.onplaying = null;
      c.audio.pause();
      c.audio = null;
    }
    setDucked(false);
    this.captions(c, why);
  }

  private captions(c: Current, why: VoiceStatus): void {
    this.onStatus(why);
    c.startedAt = this.now();
    if (!c.paused) c.timer = this.setTimer(() => this.finish(c), c.left);
  }

  private breathe(c: Current): void {
    if (this.cur !== c || c.finished || c.spoken) return;
    c.spoken = true;
    c.audio = null;
    c.left = LINE_GAP_MS;
    c.startedAt = this.now();
    if (!c.paused) c.timer = this.setTimer(() => this.finish(c), c.left);
  }

  private finish(c: Current): void {
    if (this.cur !== c || c.finished) return;
    c.finished = true;
    c.timer = null;
    this.cur = null;
    setDucked(false);
    c.done();
  }
}
