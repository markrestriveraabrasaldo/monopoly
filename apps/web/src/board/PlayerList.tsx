import { manilaContent as C, type PublicView } from "@mte/engine";
import { TokenArt } from "../art";
import { money, tokenOf } from "../lib/format";

/**
 * One placard per player: token, name, what they own and their status. While the game is in
 * progress a placard never shows cash; final cash and net worth appear only once it has ended.
 */
export function PlayerList({ pub }: { pub: PublicView }) {
  const ordered = pub.order.length ? pub.order.map((id) => pub.players.find((p) => p.id === id)!).filter(Boolean) : pub.players;
  const results = pub.phase === "ended" ? pub.results : null;
  return (
    <ul className={`player-list placards n${ordered.length}`} aria-label="Players">
      {ordered.map((p) => {
        const owned = Object.entries(pub.properties).filter(([, prop]) => prop.owner === p.id);
        const sets = C.sets.filter((s) => owned.some(([i]) => {
          const sq = C.squares[Number(i)];
          return sq?.kind === "district" && sq.set === s.id;
        }));
        const result = results?.find((r) => r.id === p.id);
        const t = tokenOf(p.token);
        return (
          <li key={p.id} className={`placard${pub.turn?.player === p.id ? " current" : ""}${p.inGame ? "" : " out"}`} data-placard={p.id}>
            <TokenArt id={p.token} color={t?.color ?? "#888"} className="placard-token" />
            <div className="placard-text">
              <span className="pname">{p.nickname}</span>
              {pub.phase !== "lobby" && (
                <span className="owns">
                  {owned.length === 0 ? "No properties" : `${owned.length} ${owned.length === 1 ? "property" : "properties"}`}
                  {sets.length > 0 && (
                    <span className="set-dots" aria-label={`Owns in ${sets.map((s) => s.name).join(", ")}`}>
                      {sets.map((s) => (
                        <span key={s.id} className="set-dot" style={{ background: s.color }} />
                      ))}
                    </span>
                  )}
                </span>
              )}
              {result && (
                <span className="final">
                  Cash {money(result.cash)} · Worth {money(result.netWorth)}
                </span>
              )}
              <span className="tags">
                {pub.host === p.id && <span className="tag">host</span>}
                {p.detained && <span className="tag">detained</span>}
                {!p.connected && p.inGame && <span className="tag warn">offline</span>}
                {!p.inGame && p.outReason && <span className="tag">{p.outReason}</span>}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
