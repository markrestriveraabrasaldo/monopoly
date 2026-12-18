import type { PublicView, SeatId } from "@mte/engine";
import type { CSSProperties, ReactNode } from "react";
import { Drawn, TokenArt } from "../art";
import { bunting, medal, rays } from "../art/moments";
import type { MomentStep, MotionLevel, Note, Shown } from "../anim/plan";
import { boardTradeFee, endReasonText, gaveText, money, nameOf, outStrip, place, setColor, squareName, standings, nameLength, tokenOf, winnerLine, type Standing } from "../lib/format";
import { noteText } from "../lib/explain";
import { movesText } from "../lib/plans";

/**
 * The words and signs of the big moments, as in the samples the owner approved. The motion (parade, tow
 * truck, flying cards and coins) is added by the stage; at Simple and Off these words and the state
 * changes are all there is, so nothing is ever told only by motion.
 */

/** Drawn over the middle of the board: a bankruptcy's strip or a trade's plate. */
export function MomentLayer({ shown, level }: { shown: Shown; level: MotionLevel }) {
  const m = shown.moment;
  return (
    <>
      {/* Under the vehicles, which stand half over the middle: the shade must not cut them in two. */}
      {(m?.kind === "trade" || m?.kind === "tradeList" || m?.kind === "moves") && <div className={`deal-shade level-${level}`} aria-hidden="true" />}
      <div className={`moment-layer level-${level}`} data-moments>
        {m?.kind === "bankrupt" && <OutStrip m={m} pub={shown.pub} />}
        {m?.kind === "trade" && <Deal m={m} pub={shown.pub} />}
        {m?.kind === "tradeList" && <DealList m={m} pub={shown.pub} />}
        {m?.kind === "moves" && <MoveList m={m} pub={shown.pub} />}
        {(shown.note?.kind === "fullColour" || shown.note?.kind === "finalTurn") && <NoteSign note={shown.note} pub={shown.pub} />}
      </div>
    </>
  );
}

/** A full colour, with its signs in a row, or the final turn. */
function NoteSign({ note, pub }: { note: Note; pub: PublicView }) {
  const t = noteText(note, pub);
  const full = note.kind === "fullColour" ? note : null;
  return (
    <div className={`note-sign ${full ? "full-colour" : "final-turn"}`} role="status" data-note={note.kind} style={full ? ({ "--band": setColor(full.squares[0]!) } as CSSProperties) : undefined}>
      {full && (
        <div className="note-places" aria-hidden="true">
          {full.squares.map((i) => (
            <span key={i}>{squareName(i)}</span>
          ))}
        </div>
      )}
      <div className="note-head">{t.head}</div>
      <p className="note-why">{t.why}</p>
    </div>
  );
}

function OutStrip({ m, pub }: { m: Extract<MomentStep, { kind: "bankrupt" }>; pub: PublicView }) {
  const name = nameOf(pub);
  const s = outStrip(name(m.player), "bankrupt", m.creditor, m.owed, m.properties.length, name, m.couldRaise, m.auctioned);
  return (
    <div className={`out-strip${m.short ? " short" : ""}`} role="status" data-moment="bankrupt">
      <div className="strip-head">{s.head}</div>
      <div className="strip-why">{s.why}</div>
      <div className="strip-where">{s.where}</div>
    </div>
  );
}

function Deal({ m, pub }: { m: Extract<MomentStep, { kind: "trade" }>; pub: PublicView }) {
  const name = nameOf(pub);
  return (
    <div className="deal" role="status" data-moment="trade">
      <div className="deal-plate">
        <div className="deal-route">{m.between ? "Between turns" : "Trade done"}</div>
        <div className="deal-title">KASUNDUAN!</div>
      </div>
      <DealSide pub={pub} id={m.a} side="a" />
      <DealSide pub={pub} id={m.b} side="b" />
      <p className="deal-summary">
        <b>{name(m.a)}</b> gave {gaveText(m.aGave)} · <b>{name(m.b)}</b> gave {gaveText(m.bGave)}
      </p>
      <div className="deal-fees">
        {m.fees.map((f) => {
          const got = f.player === m.a ? m.bGave.properties : m.aGave.properties;
          return <p key={f.player}>{boardTradeFee(name(f.player), f.amount, got.filter((i) => pub.properties[i]?.mortgaged))}</p>;
        })}
      </div>
    </div>
  );
}

/** As many as fit on the board. */
const LIST_MAX = 5;

/** What waiting players built, sold or mortgaged, one line for each player. */
function MoveList({ m, pub }: { m: Extract<MomentStep, { kind: "moves" }>; pub: PublicView }) {
  const name = nameOf(pub);
  return (
    <div className="deal" role="status" data-moment="moves">
      <div className="deal-plate">
        <div className="deal-route">Between turns</div>
        <div className="deal-title">MGA NAGANAP!</div>
      </div>
      <ul className={`deal-list move-list${m.by.length > 4 ? " many" : ""}`}>
        {m.by.map((x) => (
          <li key={x.player}>
            <Vehicle pub={pub} id={x.player} />
            <span>
              <b>{name(x.player)}</b> {movesText(x.did)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Three or more trades at once, one line each. */
function DealList({ m, pub }: { m: Extract<MomentStep, { kind: "tradeList" }>; pub: PublicView }) {
  const name = nameOf(pub);
  return (
    <div className="deal" role="status" data-moment="tradeList">
      <div className="deal-plate">
        <div className="deal-route">Between turns</div>
        <div className="deal-title">{m.deals.length} more trades</div>
      </div>
      <ul className={`deal-list${m.deals.length > 3 ? " many" : ""}`}>
        {m.deals.slice(0, LIST_MAX).map((d, i) => (
          <li key={i}>
            <b>{name(d.a)}</b> gave {gaveText(d.aGave)} · <b>{name(d.b)}</b> gave {gaveText(d.bGave)}
            {d.fees.map((f) => (
              <small key={f.player}>{boardTradeFee(name(f.player), f.amount, (f.player === d.a ? d.bGave : d.aGave).properties.filter((sq) => pub.properties[sq]?.mortgaged))}</small>
            ))}
          </li>
        ))}
        {m.deals.length > LIST_MAX && <li>and {m.deals.length - LIST_MAX} more. The history has them all.</li>}
      </ul>
    </div>
  );
}

function DealSide({ pub, id, side }: { pub: PublicView; id: SeatId; side: "a" | "b" }) {
  return (
    <div className={`deal-side side-${side}`} data-trade-side={id}>
      <Vehicle pub={pub} id={id} />
      <div className="deal-name">{nameOf(pub)(id)}</div>
    </div>
  );
}

function Vehicle({ pub, id }: { pub: PublicView; id: SeatId }) {
  const p = pub.players.find((q) => q.id === id);
  return p ? <TokenArt id={p.token} color={tokenOf(p.token)?.color ?? "#888"} /> : null;
}

const RAYS = rays(24, 0.38, 0.283, 0.96, 0.467);

/** Fits a line on the sign: long names get smaller letters. */
const fit = (text: string, size: number, room: number): CSSProperties => ({ fontSize: `calc(${Math.min(size, Math.round(room / Math.max(1, text.length)))} * var(--u))` });

/** The big jeepney plate: who won, and why on the yellow pill under it. */
export function WinnerSign({ pub }: { pub: PublicView }) {
  const line = winnerLine(pub);
  return (
    <div className="winner-sign" data-plate>
      <div className="winner-plate">
        <div className="winner-route">Kampeon ng Maynila</div>
        <div className="winner-panalo">PANALO!</div>
        {pub.winners.length > 1 && <div className="winner-tie">It's a tie!</div>}
        <div className="winner-who" style={fit(line, 64, 1150)}>
          {line}
        </div>
      </div>
      <div className="winner-why">{endReasonText(pub)}</div>
    </div>
  );
}

const OUT_TAG: Record<string, string> = { bankrupt: "Bankrupt", left: "Left", removed: "Removed" };

/** How long the longest line of a name is when it may take two: its longest word, or half of it all. */
const lineLength = (n: string) => Math.max(nameLength(n) / 2, ...n.split(" ").map(nameLength));

/** Everyone's place, like route boards lined up at the terminal: the winner in yellow, raised, with 2nd on the left. */
export function StandingCards({ pub }: { pub: PublicView }) {
  const rows = standings(pub);
  const name = nameOf(pub);
  const inLine: Standing[] = rows.length > 1 ? [rows[1]!, rows[0]!, ...rows.slice(2)] : rows;
  return (
    <ol className={`winner-stand n${rows.length}`} style={{ "--n": rows.length } as CSSProperties} aria-label="Final standings">
      {inLine.map((r) => (
        <li key={r.id} className={`stand-card${r.place === 1 ? " first" : ""}${r.netWorth === null ? " out" : ""}`} data-place={r.place} title={r.why}>
          <Vehicle pub={pub} id={r.id} />
          <div className="stand-place">{r.place <= 3 ? <Drawn d={medal(r.place as 1 | 2 | 3)} label /> : place(r.place)}</div>
          <div className="stand-name" style={{ "--len": Math.max(1, lineLength(name(r.id))).toFixed(1) } as CSSProperties}>{name(r.id)}</div>
          {r.netWorth !== null ? <div className="stand-worth">{money(r.netWorth)}</div> : <div className="stand-out">{OUT_TAG[pub.players.find((p) => p.id === r.id)?.outReason ?? "bankrupt"]}</div>}
        </li>
      ))}
    </ol>
  );
}

/**
 * The winner celebration, over the whole screen. When the game has just ended it plays in (flags, parade,
 * fireworks, sign, standings); afterwards, and on a board opened later, its last picture stays as the results.
 */
export function Celebration({ shown, pub, level, children }: { shown: Shown; pub: PublicView; level: MotionLevel; children?: ReactNode }) {
  const live = shown.moment?.kind === "celebrate";
  if (!live && shown.pub.phase !== "ended") return null;
  const play = live ? ` play-${level}` : "";
  return (
    <section className={`celebration${play}`} aria-label={live ? "Winner" : "Results"} data-moment={live ? "celebrate" : undefined}>
      <div className="fiesta-dim" aria-hidden="true" />
      <div className="fiesta-rays" aria-hidden="true">
        <Drawn d={RAYS} />
      </div>
      {live && level !== "off" && <div className="confetti" data-confetti aria-hidden="true" />}
      <div className="fiesta-flags first" aria-hidden="true">
        <Drawn d={bunting({ n: 26, sag: 40 })} stretch />
      </div>
      <div className="fiesta-flags second" aria-hidden="true">
        <Drawn d={bunting({ n: 22, sag: 55 })} stretch />
      </div>
      <div className="parade" data-parade aria-hidden="true" />
      <WinnerSign pub={pub} />
      <StandingCards pub={pub} />
      {!live && children && <div className="celebration-actions">{children}</div>}
    </section>
  );
}

/** Fiesta flags swaying along the top of the screen during the game, in a strip of their own. Full motion only. */
export function TopFlags() {
  return (
    <div className="top-flags" aria-hidden="true">
      <Drawn d={bunting({ w: 1920, h: 42, n: 52, sag: 0, top: 4, half: 16, drop: 32, colors: 5 })} stretch />
    </div>
  );
}

/** The same flags, hanging still, over the screen where players join. */
export function LobbyFlags() {
  return (
    <div className="lobby-flags" aria-hidden="true">
      <Drawn d={bunting({ w: 1920, h: 42, n: 52, sag: 0, top: 4, half: 16, drop: 32, colors: 5 })} stretch />
    </div>
  );
}

/** The friendly reminder after 20 seconds, with the player's name in red. */
export function Nudge({ text, name }: { text: string; name: string }) {
  const named = name && text.startsWith(name);
  return (
    <p className="nudge" role="status" data-nudge>
      {named ? (
        <>
          <b>{name}</b>
          {text.slice(name.length)}
        </>
      ) : (
        text
      )}
    </p>
  );
}
