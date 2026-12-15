/**
 * "Ducking": while the tutorial narrator or a tip speaks, the board's music plays quieter. One flag that the
 * narrator sets and the music players listen to.
 */
type Listener = (ducked: boolean) => void;

const listeners = new Set<Listener>();
let ducked = false;

/** How loud the music plays while ducked, as a share of its normal level. */
export const DUCK_SHARE = 0.3;

export function setDucked(on: boolean): void {
  if (on === ducked) return;
  ducked = on;
  for (const l of listeners) l(on);
}

export function isDucked(): boolean {
  return ducked;
}

export function onDuck(l: Listener): () => void {
  listeners.add(l);
  return () => void listeners.delete(l);
}
