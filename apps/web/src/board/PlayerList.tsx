import type { PublicView } from "@mte/engine";
import { tokenOf } from "../lib/format";

/** Players with connection, host and turn markers. No cash is shown here. */
export function PlayerList({ pub }: { pub: PublicView }) {
  const ordered = pub.order.length ? pub.order.map((id) => pub.players.find((p) => p.id === id)!).filter(Boolean) : pub.players;
  return (
    <ul className="player-list" aria-label="Players">
      {ordered.map((p) => (
        <li key={p.id} className={`${pub.turn?.player === p.id ? "current" : ""}${p.inGame ? "" : " out"}`}>
          <span className="dot" style={{ background: tokenOf(p.token)?.color }} />
          <span className="pname">{p.nickname}</span>
          {pub.host === p.id && <span className="tag">host</span>}
          {p.detained && <span className="tag">detained</span>}
          {!p.connected && p.inGame && <span className="tag warn">offline</span>}
          {!p.inGame && p.outReason && <span className="tag">{p.outReason}</span>}
        </li>
      ))}
    </ul>
  );
}
