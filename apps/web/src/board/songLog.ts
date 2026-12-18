import { useSyncExternalStore } from "react";

/** A song that was skipped or stopped early on this board, with the second it stopped and why, in plain words. */
export interface SkippedSong {
  title: string;
  /** Seconds into the song. */
  at: number;
  why: string;
}

/** Kept only on this board until it is reloaded. */
let songs: SkippedSong[] = [];
const listeners = new Set<() => void>();

export function logSkip(s: SkippedSong): void {
  songs = [...songs, s].slice(-20);
  for (const l of listeners) l();
}

export function clearSkips(): void {
  songs = [];
  for (const l of listeners) l();
}

/** YouTube's error codes, said for people. */
export function whyStopped(code: number): string {
  if (code === 5) return "YouTube could not keep playing it on this TV";
  if (code === 100) return "It was removed or made private";
  if (code === 101 || code === 150) return "Its owner lets it play only on YouTube";
  if (code === 2) return "The link to it is broken";
  return "YouTube stopped it";
}

export const EARLY_END = "It stopped early and YouTube went on to the next song";

export function useSkippedSongs(): SkippedSong[] {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => songs,
  );
}
