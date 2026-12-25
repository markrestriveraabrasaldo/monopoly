import { RULE_SWITCHES, type PublicView } from "@mte/engine";

export function turnTimerRunning(p: PublicView): boolean {
  if (p.phase !== "playing" || p.paused || !p.turn || p.auction || p.clocks.turnRemainingMs === null) return false;
  if (debtHoldsTurnTimer(p)) return false;
  return p.players.find((x) => x.id === p.turn!.player)?.connected === true;
}

export function gameClockRunning(p: PublicView): boolean {
  return p.phase === "playing" && !p.paused && p.clocks.gameRemainingMs !== null;
}

/** True while the turn clock waits because a player who is here is raising money (see RULE_SWITCHES). */
export function debtHoldsTurnTimer(p: PublicView): boolean {
  return RULE_SWITCHES.debtStopsTurnTimer && p.phase === "playing" && p.players.some((x) => x.inGame && x.debt && x.connected);
}
