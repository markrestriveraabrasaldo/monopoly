import { NORMAL_LEVEL } from "@mte/engine";
import type { AudioLike } from "./audio";

/** How loud a level is, as a share of the normal one. Ears hear steps like these as even. */
export const loudness = (level: number): number => (level / NORMAL_LEVEL) ** 1.5;

/** The voice files are as loud as they can be without distortion, so the voice only gets quieter. */
const VOICE_MAX = 1;

type Out = { effects: GainNode; voice: GainNode };
const outs = new Map<AudioLike, Out>();
let level = NORMAL_LEVEL;

function out(a: AudioLike): Out {
  let o = outs.get(a);
  if (!o) {
    const node = (gain: number) => {
      const g = a.createGain();
      g.gain.setValueAtTime(gain, a.currentTime);
      g.connect(a.destination);
      return g;
    };
    o = { effects: node(loudness(level)), voice: node(Math.min(VOICE_MAX, loudness(level))) };
    outs.set(a, o);
  }
  return o;
}

/** Where the game's effects and its voice go on their way to the speakers. */
export const effectsOut = (a: AudioLike): AudioNode => out(a).effects;
export const voiceOut = (a: AudioLike): AudioNode => out(a).voice;

/** The room's level for effects and voice, also for what plays now. */
export function setEffectsLevel(to: number): void {
  level = to;
  for (const [a, o] of outs) {
    o.effects.gain.setValueAtTime(loudness(level), a.currentTime);
    o.voice.gain.setValueAtTime(Math.min(VOICE_MAX, loudness(level)), a.currentTime);
  }
}
