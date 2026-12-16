import type { PublicView } from "@mte/engine";

export function turnTimerRunning(p: PublicView): boolean {
  if (p.phase !== "playing" || p.paused || !p.turn || p.auction || p.clocks.turnRemainingMs === null) return false;
  return p.players.find((x) => x.id === p.turn!.player)?.connected === true;
}

export function gameClockRunning(p: PublicView): boolean {
  return p.phase === "playing" && !p.paused && p.clocks.gameRemainingMs !== null;
}
