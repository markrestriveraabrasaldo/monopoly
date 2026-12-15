import type { PublicView } from "@mte/engine";
import { boardStore } from "./storage";

/** A room with no player action for this long is deleted by the server. */
const KEEP_MS = 24 * 3_600_000;
const GAME_KEY = "mte.lastGame";
const CHAMPION_KEY = "mte.champion";

export interface LastGame {
  roomId: string;
  names: string[];
  started: boolean;
  at: number;
}

export interface Champion {
  names: string[];
  /** What the winner was worth at the end; null for a shared win. */
  worth: number | null;
}

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};
const write = (key: string, v: unknown): void => {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Private mode or a full disk: the start page then simply offers less.
  }
};
const isNames = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every((n) => typeof n === "string");

/** The unfinished game this screen was showing, while its room can still exist. */
export function lastGame(now = Date.now()): LastGame | null {
  const g = read(GAME_KEY) as LastGame | null;
  if (!g || typeof g.roomId !== "string" || !isNames(g.names) || !(now - g.at < KEEP_MS)) return null;
  try {
    return boardStore.get(g.roomId) ? g : null;
  } catch {
    return null;
  }
}

/** Who won the last finished game on this screen. */
export function lastChampion(): Champion | null {
  const c = read(CHAMPION_KEY) as Champion | null;
  return c && isNames(c.names) && (c.worth === null || typeof c.worth === "number") ? c : null;
}

export function forgetGame(roomId: string): void {
  if ((read(GAME_KEY) as LastGame | null)?.roomId === roomId) write(GAME_KEY, null);
}

/** Called by the board on every change, so the start page knows what to offer. Kept on this screen only. */
export function rememberGame(roomId: string, pub: PublicView, now = Date.now()): void {
  if (pub.phase === "ended") {
    forgetGame(roomId);
    if (pub.endReason === "newGame" || !pub.winners.length) return;
    const names = pub.winners.map((id) => pub.players.find((p) => p.id === id)?.nickname ?? "").filter(Boolean);
    const worth = names.length === 1 ? (pub.results?.find((r) => r.id === pub.winners[0])?.netWorth ?? null) : null;
    if (names.length) write(CHAMPION_KEY, { names, worth } satisfies Champion);
    return;
  }
  if (!pub.players.length) return;
  write(GAME_KEY, { roomId, names: pub.players.map((p) => p.nickname), started: pub.phase !== "lobby", at: now } satisfies LastGame);
}
