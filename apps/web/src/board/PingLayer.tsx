import type { PointAt, PublicView, SeatId } from "@mte/engine";
import { useEffect, useState, type CSSProperties } from "react";
import { TokenArt } from "../art";
import { squareName, tokenOf } from "../lib/format";
import { cellOf, RING, squareBox } from "./geometry";

export interface Ping {
  seat: SeatId;
  at: PointAt;
  /** Goes up with every ping, so the same place twice starts again. */
  n: number;
}

/** How long a ping stays on the board. */
export const PING_MS = 3000;

type From = "top" | "bottom" | "left" | "right";

/** Which side of the square the sign stands on, and the point it touches, in percent: always towards the middle. */
function place(square: number): { from: From; x: number; y: number; along: number } {
  const b = squareBox(square);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const { row, col } = cellOf(square);
  if (row > 1 && row < RING) return col === 1 ? { from: "right", x: b.x + b.w, y: cy, along: 0 } : { from: "left", x: b.x, y: cy, along: 0 };
  // Along the top and bottom the sign slides inwards near the corners, and its pointer slides with it.
  const x = col === 1 ? b.x + b.w : col === RING ? b.x : cx;
  const along = Math.min(90, Math.max(10, ((x - 14) / 72) * 100));
  return row === RING ? { from: "top", x, y: b.y, along } : { from: "bottom", x, y: b.y + b.h, along };
}

/**
 * A player points at their token or a property from their phone: the rest of the board dims, the square is
 * outlined in their colour and a small sign with their vehicle points at it.
 * Shown once for a few seconds and then gone (the tutorial holds its example); it is never part of the game's state.
 */
export function PingLayer({ ping, pub, onPing, hold = false }: { ping: Ping | null; pub: PublicView; onPing?: () => void; hold?: boolean }) {
  const [over, setOver] = useState(0);
  const n = ping?.n ?? 0;
  useEffect(() => {
    if (!n || hold) return;
    onPing?.();
    const t = setTimeout(() => setOver(n), PING_MS);
    return () => clearTimeout(t);
  }, [n, onPing, hold]);

  const who = pub.players.find((p) => p.id === ping?.seat);
  if (!ping || over === n || !who) return null;
  if (ping.at === "token" && !who.inGame) return null;
  const square = ping.at === "token" ? who.position : ping.at;
  const color = tokenOf(who.token)?.color ?? "#555";
  const box = squareBox(square);
  const { from, x, y, along } = place(square);
  const gap = "1.4cqw";
  const [tx, ty] =
    from === "top" ? [`-${along}%`, `calc(-100% - ${gap})`] : from === "bottom" ? [`-${along}%`, gap] : from === "left" ? [`calc(-100% - ${gap})`, "-50%"] : [gap, "-50%"];
  return (
    <div key={n} className={`ping from-${from}`} data-ping={ping.at} style={{ "--who": color, "--tx": tx, "--ty": ty, "--at": `${along}%` } as CSSProperties}>
      <span className="ping-square" aria-hidden="true" style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }} />
      <div className="ping-sign" style={{ left: `${x}%`, top: `${y}%` }}>
        <div className="ping-plate">
          <span className="ping-point" aria-hidden="true" />
          <TokenArt id={who.token} color={color} />
          <span role="status">{ping.at === "token" ? `${who.nickname} is here` : `${who.nickname}: ${squareName(ping.at)}`}</span>
        </div>
      </div>
    </div>
  );
}
