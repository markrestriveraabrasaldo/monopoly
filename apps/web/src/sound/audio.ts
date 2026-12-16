/** The parts of an AudioContext the sound modules use, so tests can pass a fake. */
export type AudioLike = Pick<
  AudioContext,
  "currentTime" | "state" | "resume" | "createOscillator" | "createGain" | "createBuffer" | "createBufferSource" | "createBiquadFilter" | "destination" | "sampleRate"
> &
  Partial<Pick<AudioContext, "decodeAudioData" | "createWaveShaper">>;

let ctx: AudioLike | null | undefined;

/**
 * One audio context per page, shared by the effects and the music, so a single tap lets the browser start both
 * and the music keeps playing when the start page turns into the board.
 */
export function sharedAudio(): AudioLike | null {
  if (ctx === undefined) {
    const g = globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctor = g.AudioContext ?? g.webkitAudioContext;
    try {
      ctx = Ctor ? new Ctor() : null;
    } catch {
      ctx = null;
    }
  }
  return ctx;
}
