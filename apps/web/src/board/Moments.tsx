import type { PublicView, SeatId } from "@mte/engine";
import type { CSSProperties } from "react";
import { Drawn, TokenArt } from "../art";
import { banknote, bunting, crown, medal } from "../art/moments";
import type { MomentStep, MotionLevel, Shown } from "../anim/plan";
import { endReasonText, money, nameOf, outStrip, place, standings, tradeFeeLine, tradeSummary, tokenOf, winnerHeadline, type Standing } from "../lib/format";

/**
 * The words and pictures of the big moments, drawn over the board from what it shows. The motion
 * (parade, tow truck, flying cards and coins) is added by the stage; at Simple and Off these words
 * and the state changes are all there is, so nothing is ever told only by motion.
 */
export function MomentLayer({ shown, level }: { shown: Shown; level: MotionLevel }) {
  const m = shown.moment;
  return (
    <div className={`moment-layer level-${level}`} data-moments>
      <div className="parade" data-parade aria-hidden="true" />
      {m && level === "full" && m.kind === "celebrate" && <canvas className="confetti" data-confetti aria-hidden="true" />}
      {m && <Moment m={m} pub={shown.pub} level={level} />}
      <div className="fly" data-fly aria-hidden="true" />
    </div>
  );
}

function Moment({ m, pub, level }: { m: MomentStep; pub: PublicView; level: MotionLevel }) {
  const name = nameOf(pub);
  switch (m.kind) {
    case "bankrupt": {
      const who = name(m.player);
      const s = outStrip(who, "bankrupt", m.creditor, m.owed, m.properties.length, name);
      return (
        <div className={`out-strip${m.short ? " short" : ""}`} role="status" data-moment="bankrupt" style={{ "--strip-ms": `${m.ms}ms` } as CSSProperties}>
          <div className="strip-head">{s.head}</div>
          <div className="strip-why">{s.why}</div>
          {!m.short && <div className="strip-where">{s.where}</div>}
        </div>
      );
    }
    case "trade": {
      const fees = m.fees.map((f) => tradeFeeLine(name(f.player), f.amount));
      return (
        <div className="trade-plate" role="status" data-moment="trade">
          <div className="plate-title">KASUNDUAN!</div>
          <div className="trade-sides">
            <TradeSide pub={pub} id={m.a} gave={m.aGave} side="a" />
            <TradeSide pub={pub} id={m.b} gave={m.bGave} side="b" />
          </div>
          <p className="trade-summary">{tradeSummary(m, name)}</p>
          {fees.map((f) => (
            <p key={f} className="trade-fee">
              {f}
            </p>
          ))}
        </div>
      );
    }
    case "celebrate":
      return <Celebration pub={pub} winners={m.winners} reason={m.reason} level={level} />;
    default:
      return null;
  }
}

function TradeSide({ pub, id, gave, side }: { pub: PublicView; id: SeatId; gave: { cash: boolean }; side: "a" | "b" }) {
  const p = pub.players.find((q) => q.id === id);
  const t = p ? tokenOf(p.token) : undefined;
  return (
    <div className={`trade-side side-${side}`} data-trade-side={id}>
      {p && <TokenArt id={p.token} color={t?.color ?? "#888"} className="trade-vehicle" />}
      <span className="trade-name">{nameOf(pub)(id)}</span>
      {gave.cash && <Drawn d={banknote} className="trade-cash" label />}
    </div>
  );
}

/** The plate: crown, who won and why. Shown during the celebration and on the results after it. */
export function WinnerPlate({ pub, winners = pub.winners, reason }: { pub: PublicView; winners?: SeatId[]; reason?: "lastStanding" | "timeLimit" }) {
  const view = { ...pub, winners, endReason: reason ?? pub.endReason };
  const name = nameOf(pub);
  return (
    <div className="winner-plate" data-plate>
      <div className="plate-crowns" aria-hidden="true">
        {winners.map((w) => (
          <Drawn key={w} d={crown} className="plate-crown" />
        ))}
      </div>
      <div className="plate-headline">{winnerHeadline(view)}</div>
      {winners.length > 1 && <div className="plate-names">{winners.map((w) => name(w)).join(" and ")}</div>}
      <div className="plate-reason">{endReasonText(view)}</div>
    </div>
  );
}

function Celebration({ pub, winners, reason, level }: { pub: PublicView; winners: SeatId[]; reason: "lastStanding" | "timeLimit"; level: MotionLevel }) {
  return (
    <div className={`celebration level-${level}`} data-moment="celebrate" role="status">
      <Drawn d={bunting()} className="bunting" />
      <WinnerPlate pub={pub} winners={winners} reason={reason} />
      {pub.phase === "ended" && <Podium pub={pub} />}
    </div>
  );
}

/** Medals for the top three places (two in a two-player game; tied winners both get gold). */
export function Podium({ pub }: { pub: PublicView }) {
  const rows = standings(pub).filter((r) => r.place <= 3);
  const name = nameOf(pub);
  return (
    <ol className="podium" aria-label="Podium">
      {rows.map((r) => (
        <li key={r.id} className={`podium-card place-${r.place}`} data-place={r.place}>
          <Drawn d={medal(r.place as 1 | 2 | 3)} className="podium-medal" label />
          <span className="podium-name">{name(r.id)}</span>
          <span className="podium-why">{r.why}</span>
          {r.netWorth !== null && <span className="podium-worth">{money(r.netWorth)}</span>}
        </li>
      ))}
    </ol>
  );
}

/** The board after the game: plate, podium and every player's place. Shown at once, with no replay. */
export function ResultsBoard({ pub }: { pub: PublicView }) {
  const rows: Standing[] = standings(pub);
  const name = nameOf(pub);
  return (
    <section className="results-board" aria-label="Results">
      <WinnerPlate pub={pub} />
      <Podium pub={pub} />
      <table className="standings">
        <thead>
          <tr>
            <th>Place</th>
            <th>Player</th>
            <th>Why</th>
            <th>Net worth</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.winner ? "winner" : undefined}>
              <td>{place(r.place)}</td>
              <td>{name(r.id)}</td>
              <td>{r.why}</td>
              <td>{r.netWorth !== null ? money(r.netWorth) : "Out"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="results-note">Net worth is cash plus the value of everything owned.</p>
    </section>
  );
}
