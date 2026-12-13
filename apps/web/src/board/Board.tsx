import { manilaContent as C, type PublicView } from "@mte/engine";
import { money, setColor, tokenOf } from "../lib/format";
import { cellOf } from "./geometry";
import type { ReactNode } from "react";

/**
 * The flat game board. Everything it draws comes from the public view, so it can never show cash.
 * Kept as one component with this interface so a richer board can replace it later.
 */
export function Board({ pub, children }: { pub: PublicView; children?: ReactNode }) {
  return (
    <div className="board" role="grid" aria-label="Game board">
      {C.squares.map((sq) => {
        const { row, col, side } = cellOf(sq.index);
        const prop = pub.properties[sq.index];
        const owner = prop?.owner ? pub.players.find((p) => p.id === prop.owner) : undefined;
        const here = pub.players.filter((p) => p.inGame && p.position === sq.index);
        const color = setColor(sq.index);
        const price = "price" in sq ? sq.price : "amount" in sq ? sq.amount : null;
        return (
          <div
            key={sq.index}
            className={`square ${sq.kind} side-${side}${prop?.mortgaged ? " mortgaged" : ""}`}
            style={{ gridRow: row, gridColumn: col }}
            data-square={sq.index}
            aria-label={`${sq.name}${owner ? `, owned by ${owner.nickname}` : ""}${prop?.mortgaged ? ", mortgaged" : ""}`}
          >
            {color && <div className="band" style={{ background: color }} />}
            <div className="sq-name">{sq.name}</div>
            {price !== null && !owner && <div className="sq-price">{money(price)}</div>}
            {owner && (
              <div className="owner" style={{ background: tokenOf(owner.token)?.color }} title={`Owner: ${owner.nickname}`} data-owner={owner.id}>
                {owner.nickname.slice(0, 1).toUpperCase()}
              </div>
            )}
            {prop && prop.level > 0 && (
              <div className="buildings" aria-label={prop.level === 5 ? "tower" : `${prop.level} houses`}>
                {prop.level === 5 ? "▲" : "■".repeat(prop.level)}
              </div>
            )}
            {prop?.mortgaged && <div className="mortgage-mark">M</div>}
            {here.length > 0 && (
              <div className="tokens-here">
                {here.map((p) => (
                  <span
                    key={p.id}
                    className={`token${pub.turn?.player === p.id ? " current" : ""}${p.detained ? " detained" : ""}`}
                    style={{ background: tokenOf(p.token)?.color }}
                    title={`${p.nickname}${p.detained ? " (detained)" : ""}`}
                    data-token={p.id}
                    data-detained={p.detained || undefined}
                  >
                    {tokenOf(p.token)?.name.slice(0, 2)}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <div className="center">{children ?? <h1>{C.title}</h1>}</div>
    </div>
  );
}
