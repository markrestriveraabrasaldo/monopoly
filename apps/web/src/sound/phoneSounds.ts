import { sharedAudio, type AudioLike } from "./audio";
import { bell, tone } from "./sfx";

/** The only sounds a phone makes, each under a second, made in the browser for this game. */
export type PhoneSound = "turn" | "offer" | "rent";

/** Sounds this close together are one moment, so only the first is heard. */
export const ONE_AT_A_TIME_MS = 1000;

const SOUNDS: Record<PhoneSound, (a: AudioLike, t: number) => void> = {
  // The jeepney's beep-beep and a chime, like the board's turn sound.
  turn: (a, t) => {
    for (const at of [0, 0.17]) {
      tone(a, t + at, 587.33, 0.12, { type: "square", gain: 0.08 });
      tone(a, t + at, 739.99, 0.12, { type: "square", gain: 0.06 });
    }
    bell(a, t + 0.38, 1174.66, 0.45, 0.25);
  },
  // A knock on the door: "uy!"
  offer: (a, t) => {
    tone(a, t, 523.25, 0.1, { type: "triangle", gain: 0.3 });
    tone(a, t + 0.13, 523.25, 0.1, { type: "triangle", gain: 0.3 });
    bell(a, t + 0.28, 880, 0.45, 0.22);
  },
  // Coins dropping into a hand.
  rent: (a, t) => [1318.51, 1567.98, 2093].forEach((f, i) => bell(a, t + i * 0.08, f, 0.4, 0.2)),
};

export class PhoneSounds {
  on = true;
  private last = -Infinity;
  private ctx: AudioLike | null | undefined;
  constructor(private make: () => AudioLike | null = sharedAudio) {}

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

  /** Call from a tap: only then may a browser start sound. An iPhone also needs it again after a call. */
  unlock(): void {
    const a = this.on ? this.audio() : null;
    if (a && a.state !== "running") void a.resume().catch(() => {});
  }

  /** Never throws. False when nothing was heard: switched off, held back by the browser, or just after another sound. */
  play(sound: PhoneSound, now = Date.now()): boolean {
    if (!this.on || now - this.last < ONE_AT_A_TIME_MS) return false;
    const a = this.audio();
    if (!a || a.state !== "running") return false;
    try {
      SOUNDS[sound](a, a.currentTime);
      this.last = now;
      return true;
    } catch {
      return false;
    }
  }
}
