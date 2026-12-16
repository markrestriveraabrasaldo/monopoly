import type { PublicView } from "@mte/engine";

/** The preview site and this machine. Tools for trying things out never show on the live site. */
export const isTestSite = (host: string): boolean => /-preview\./.test(host) || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);

/** A made-up end of this game, to look at the winner screen. The amounts are invented, so nobody's cash is shown. */
export function madeUpEnd(pub: PublicView): PublicView {
  const ids = pub.players.map((p) => p.id);
  return { ...pub, phase: "ended", endReason: "timeLimit", winners: ids.slice(0, 1), results: ids.map((id, i) => ({ id, cash: 0, netWorth: 18_000 - i * 1_500 })) };
}
