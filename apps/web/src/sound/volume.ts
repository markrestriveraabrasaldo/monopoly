import { NORMAL_LEVEL } from "@mte/engine";
import type { AudioLike } from "./audio";

/** How loud a level is, as a share of the normal one. Ears hear steps like these as even. */
export const loudness = (level: number): number => (level / NORMAL_LEVEL) ** 1.5;

/** The voice files are as loud as they can be without distortion, so the voice only gets quieter. */
const VOICE_MAX = 1;

/** A YouTube song is much fuller than the effects, so they play this much stronger while one is heard. */
export const OVER_YOUTUBE = 3;

/** Up to here an effect passes as it is; above, it bends softly and never goes past the speakers' limit. */
const SOFT_FROM = 0.7;
/** The strongest signal the soft limit takes in. */
const ROOM = 10;
export function softLimit(x: number): number {
  const a = Math.abs(x);
  return a <= SOFT_FROM ? x : Math.sign(x) * (SOFT_FROM + (1 - SOFT_FROM) * Math.tanh((a - SOFT_FROM) / (1 - SOFT_FROM)));
}

function limiter(a: AudioLike): AudioNode {
  if (!a.createWaveShaper) return a.destination;
  const points = 4001;
  const shaper = a.createWaveShaper();
  shaper.curve = Float32Array.from({ length: points }, (_, i) => softLimit(((2 * i) / (points - 1) - 1) * ROOM));
  shaper.connect(a.destination);
  const into = a.createGain();
  into.gain.setValueAtTime(1 / ROOM, a.currentTime);
  into.connect(shaper);
  return into;
}

type Out = { effects: GainNode; voice: GainNode };
const outs = new Map<AudioLike, Out>();
let level = NORMAL_LEVEL;
let overYouTube = false;
const effectsGain = (): number => loudness(level) * (overYouTube ? OVER_YOUTUBE : 1);

function out(a: AudioLike): Out {
  let o = outs.get(a);
  if (!o) {
    const node = (gain: number, to: AudioNode) => {
      const g = a.createGain();
      g.gain.setValueAtTime(gain, a.currentTime);
      g.connect(to);
      return g;
    };
    o = { effects: node(effectsGain(), limiter(a)), voice: node(Math.min(VOICE_MAX, loudness(level)), a.destination) };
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
  apply();
}

/** While a YouTube song is heard the effects are stronger. The voice is not: the song gets quieter for it. */
export function setOverYouTube(on: boolean): void {
  overYouTube = on;
  apply();
}

function apply(): void {
  for (const [a, o] of outs) {
    o.effects.gain.setValueAtTime(effectsGain(), a.currentTime);
    o.voice.gain.setValueAtTime(Math.min(VOICE_MAX, loudness(level)), a.currentTime);
  }
}
