import type { PointAt, PublicView, SeatId } from "@mte/engine";
import { useEffect, useState, type CSSProperties } from "react";
import { textOn } from "../art/palette";
import { squareName, tokenOf } from "../lib/format";
import { squareCentre, tokenSpot } from "./geometry";

export interface Ping {
  seat: SeatId;
  at: PointAt;
  /** Goes up with every ping, so the same place twice starts again. */
  n: number;
}

/** How long a ping stays on the board. */
export const PING_MS = 3000;

/** Where a player's token stands on the board now, in percent: the same spot the board draws it in. */
function tokenPlace(pub: PublicView, seat: SeatId): { x: number; y: number } | null {
  const me = pub.players.find((p) => p.id === seat);
  if (!me?.inGame) return null;
  const here = pub.players.filter((p) => p.inGame && p.position === me.position);
  return tokenSpot(me.position, here.indexOf(me), here.length);
}

/**
 * A player points at their token or a property from their phone: rings in their colour and their name.
 * Shown once for a few seconds and then gone; it is never part of the game's state.
 */
export function PingLayer({ ping, pub, onPing }: { ping: Ping | null; pub: PublicView; onPing?: () => void }) {
  const [over, setOver] = useState(0);
  const n = ping?.n ?? 0;
  useEffect(() => {
    if (!n) return;
    onPing?.();
    const t = setTimeout(() => setOver(n), PING_MS);
    return () => clearTimeout(t);
  }, [n, onPing]);

  const who = pub.players.find((p) => p.id === ping?.seat);
  if (!ping || over === n || !who) return null;
  const spot = ping.at === "token" ? tokenPlace(pub, ping.seat) : squareCentre(ping.at);
  if (!spot) return null;
  const color = tokenOf(who.token)?.color ?? "#555";
  const text = ping.at === "token" ? `${who.nickname} is here` : `${who.nickname}: ${squareName(ping.at)}`;
  // The label sits on the side facing the middle of the board, and never runs off its edges.
  const below = spot.y < 50;
  const edge = spot.x < 20 ? " at-left" : spot.x > 80 ? " at-right" : "";
  return (
    <div key={n} className="ping" data-ping={ping.at} style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--who": color } as CSSProperties}>
      <span className="ping-ring" aria-hidden="true" />
      <span className="ping-ring" aria-hidden="true" />
      <span className="ping-ring" aria-hidden="true" />
      <span className={`ping-label${below ? " below" : ""}${edge}`} role="status" style={{ background: color, color: textOn(color) }}>
        {text}
      </span>
    </div>
  );
}
