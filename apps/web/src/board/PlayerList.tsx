import { manilaContent as C, type PublicView } from "@mte/engine";
import type { CSSProperties } from "react";
import { TokenArt } from "../art";
import { ReleaseLogo } from "../components/ReleaseCard";
import { decidingLine, doingShort, money, nameOf, releaseCardText, setColor, tokenOf } from "../lib/format";

const KIND_CHIP: Record<string, string> = { transit: "#14378a", utility: "#16a085" };

/** A longer line would be too small to read across a room, so it becomes a few words. The centre of the board says it in full. */
const LONG = 39;

/**
 * One placard per player: a stripe and token in their colour, their name, a chip for each sign
 * they own, the count, and their status. While the game is in progress a placard never shows cash;
 * final cash and net worth appear only once it has ended.
 */
export function PlayerList({ pub, latest = pub, moving = false }: { pub: PublicView; latest?: PublicView; moving?: boolean }) {
  const inOrder = pub.order.length ? pub.order.map((id) => pub.players.find((p) => p.id === id)!).filter(Boolean) : pub.players;
  // Players who went out move to the bottom, the most recent first.
  const ordered = [...inOrder.filter((p) => p.inGame), ...inOrder.filter((p) => !p.inGame).sort((a, b) => (b.outOrder ?? 0) - (a.outOrder ?? 0))];
  // What the current player is deciding comes from the state the board talks about, which waits for the token.
  // The player it calls about to roll is already rolling then.
  const deciding = latest.paused ? null : moving && latest.turn?.rollOwed ? `${nameOf(latest)(latest.turn.player)} is on the move` : decidingLine(latest);
  const brief = moving && latest.turn?.rollOwed ? "On the move" : doingShort(latest);
  const results = pub.phase === "ended" ? pub.results : null;
  const dense = ordered.length > 4;
  const doing = brief && (dense || (deciding ?? "").length > LONG) ? brief : deciding;
  return (
    <ul className={`player-list placards n${ordered.length}${dense ? " dense" : ""}`} aria-label="Players">
      {ordered.map((p, i) => {
        const owned = Object.entries(pub.properties)
          .filter(([, prop]) => prop.owner === p.id)
          .map(([k]) => Number(k))
          .sort((a, b) => a - b);
        const sets = C.sets.filter((s) => owned.some((k) => {
          const sq = C.squares[k];
          return sq?.kind === "district" && sq.set === s.id;
        }));
        const result = results?.find((r) => r.id === p.id);
        const t = tokenOf(p.token);
        // 5 to 8 players: the sign count sits under the name. Many signs: small colour squares, no labels.
        const compact = dense;
        const tiny = dense || owned.length > 6;
        const miniChips = owned.length > 0 && (
          <span className="chips mini" aria-label={sets.length ? `Owns in ${sets.map((s) => s.name).join(", ")}` : undefined}>
            {owned.map((k) => {
              const sq = C.squares[k]!;
              return <span key={k} className="set-dot" title={sq.name} style={{ background: setColor(k) ?? KIND_CHIP[sq.kind] ?? "#5b5346" }} />;
            })}
          </span>
        );
        // The room is small with 5 to 8 players: the logo alone, and the number for two.
        const held = p.releaseCards.length;
        const release = held > 0 && pub.phase !== "lobby" && (
          <span className="release-badge" role="img" aria-label={releaseCardText(held)} title={releaseCardText(held)}>
            <ReleaseLogo />
            {compact ? held > 1 && <span aria-hidden="true">{held}</span> : <span aria-hidden="true">{releaseCardText(held)}</span>}
          </span>
        );
        const ownsText = owned.length === 0 ? "No signs" : `${owned.length} ${owned.length === 1 ? "sign" : "signs"}`;
        const style = { "--who": t?.color ?? "#888", "--tilt": `${i % 2 ? 0.5 : -0.5}deg`, "--name-len": p.nickname.length } as CSSProperties;
        return (
          <li key={p.id} className={`placard${p.nickname.length > 10 ? " long-name" : ""}${pub.turn?.player === p.id && p.inGame ? " current" : ""}${p.inGame ? "" : " out"}`} data-placard={p.id} style={style}>
            <span className="placard-stripe" aria-hidden="true" />
            <TokenArt id={p.token} color={t?.color ?? "#888"} className="placard-token" />
            <div className="placard-text">
              <span className="name-row">
                <span className="pname">{p.nickname}</span>
                <span className="tags">
                  {pub.host === p.id && <span className="tag">host</span>}
                  {p.detained && <span className="tag warn">detained</span>}
                  {!p.connected && p.inGame && <span className="tag warn">offline</span>}
                  {!p.inGame && p.outReason && p.outReason !== "bankrupt" && <span className="tag">{p.outReason}</span>}
                </span>
              </span>
              {pub.phase !== "lobby" && compact && (
                <span className="dense-line">
                  <span className="owns">{ownsText}</span>
                  {miniChips}
                  {release}
                </span>
              )}
              {pub.phase !== "lobby" && !compact && (owned.length > 0 || release) && (
                <div className="own-line">
                  {tiny && miniChips}
                  {!tiny && owned.length > 0 && (
                    <span className="chips" aria-label={sets.length ? `Owns in ${sets.map((s) => s.name).join(", ")}` : undefined}>
                      {owned.map((k) => {
                        const sq = C.squares[k]!;
                        const color = setColor(k) ?? KIND_CHIP[sq.kind] ?? "#5b5346";
                        return sq.kind === "district" ? (
                          <span key={k} className="set-dot" style={{ background: color }} />
                        ) : (
                          <span key={k} className="kind-chip">
                            {sq.name.split(" ")[0]}
                          </span>
                        );
                      })}
                    </span>
                  )}
                  {release}
                </div>
              )}
              {deciding && p.inGame && latest.turn?.player === p.id && (
                <span className="deciding" style={{ "--len": (doing ?? "").length } as CSSProperties}>
                  {doing}
                </span>
              )}
              {result && (
                <span className="final">
                  Cash {money(result.cash)} · Worth {money(result.netWorth)}
                </span>
              )}
            </div>
            {pub.phase !== "lobby" && !compact && <span className="owns">{ownsText}</span>}
            {!p.inGame && p.outReason === "bankrupt" && (
              <span className="stamp-out">
                BANKRUPT
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
