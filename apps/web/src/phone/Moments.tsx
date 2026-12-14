import type { Bundle, GameEvent, PublicView, SeatId, TradeOffer } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import { Drawn, TokenArt } from "../art";
import { crown, medal } from "../art/moments";
import { goingOutText, money, myResult, nameOf, place, receivedText, squareName, standings, tokenOf, tradeSummary } from "../lib/format";
import type { RoomSnapshot } from "../lib/net";

/**
 * The phone's side of the big moments: the result screen, the going-out screen, and the short cards
 * after a trade or after receiving a bankrupt player's things. Built from what this phone already
 * receives: trade amounts only from the offer this phone was a party to.
 */

function bundleText(b: Bundle): string {
  const parts = b.properties.map(squareName);
  if (b.cash > 0) parts.push(money(b.cash));
  if (b.releaseCards.length) parts.push(b.releaseCards.length === 1 ? "a release card" : `${b.releaseCards.length} release cards`);
  return parts.length ? parts.join(", ") : "nothing";
}

export type PhoneMoment =
  | { kind: "traded"; gave: string; got: string; fee: { amount: number; squares: number[] } | null; other: string }
  | { kind: "tradeNote"; text: string }
  | { kind: "received"; text: string };

/**
 * Works out which card to show from one batch of events. `offer` is the last open offer this phone
 * saw (only its two parties ever have it); it is how a trader knows the cash amounts.
 */
export function momentFor(events: readonly GameEvent[], pub: PublicView, seat: SeatId, offer: TradeOffer | null, before: PublicView | null): PhoneMoment | null {
  const name = nameOf(pub);
  for (const e of events) {
    if (e.type === "traded") {
      const mine = e.a === seat || e.b === seat;
      if (!mine) return { kind: "tradeNote", text: `${name(e.a)} and ${name(e.b)} traded: ${tradeSummary(e, name)}` };
      const sameDeal = offer && ((offer.from === e.a && offer.to === e.b) || (offer.from === e.b && offer.to === e.a));
      const iAmFrom = sameDeal ? offer!.from === seat : e.a === seat;
      const gaveB: Bundle = sameDeal ? (iAmFrom ? offer!.give : offer!.get) : { properties: e.a === seat ? e.aGave.properties : e.bGave.properties, cash: 0, releaseCards: [] };
      const gotB: Bundle = sameDeal ? (iAmFrom ? offer!.get : offer!.give) : { properties: e.a === seat ? e.bGave.properties : e.aGave.properties, cash: 0, releaseCards: [] };
      const feeEvent = events.find((x) => x.type === "paidBank" && x.player === seat && x.reason === "tradeFee");
      const mortgagedGot = gotB.properties.filter((i) => before?.properties[i]?.mortgaged);
      return {
        kind: "traded",
        gave: bundleText(gaveB),
        got: bundleText(gotB),
        fee: feeEvent && feeEvent.type === "paidBank" ? { amount: feeEvent.amount, squares: mortgagedGot } : null,
        other: name(e.a === seat ? e.b : e.a),
      };
    }
    if (e.type === "out" && e.reason === "bankrupt" && e.creditor === seat) {
      const fee = events.find((x) => x.type === "paidBank" && x.player === seat && x.reason === "inheritFee");
      const owedFee = events.find((x) => x.type === "inDebt" && x.player === seat && x.for === "inheritFee");
      const feeAmount = fee && fee.type === "paidBank" ? fee.amount : 0;
      let text = receivedText(name(e.player), e.properties, feeAmount);
      if (owedFee && owedFee.type === "inDebt")
        text += ` You owe the bank ${money(owedFee.amount)} for the mortgaged properties you received: 10% of each one's mortgage value. Sell buildings or mortgage to raise it.`;
      return { kind: "received", text };
    }
  }
  return null;
}

/** Keeps the latest card for this phone, and the last offer it saw, across states from the server. */
export function usePhoneMoment(snap: RoomSnapshot | null): [PhoneMoment | null, () => void] {
  const offer = useRef<TradeOffer | null>(null);
  const before = useRef<PublicView | null>(null);
  const [moment, setMoment] = useState<PhoneMoment | null>(null);
  useEffect(() => {
    if (!snap) return;
    const seat = snap.private?.seat;
    if (seat && !snap.fresh) {
      const m = momentFor(snap.events, snap.public, seat, offer.current, before.current);
      if (m) setMoment(m);
    }
    if (snap.private?.offer) offer.current = snap.private.offer;
    else if (snap.events.some((e) => e.type === "traded" || e.type === "offerClosed")) offer.current = null;
    before.current = snap.public;
  }, [snap]);
  // A note about someone else's trade goes away on its own.
  useEffect(() => {
    if (moment?.kind !== "tradeNote") return;
    const t = setTimeout(() => setMoment(null), 6000);
    return () => clearTimeout(t);
  }, [moment]);
  return [moment, () => setMoment(null)];
}

/** The card itself. It sits above the turn controls, never over them, so no action is lost. */
export function PhoneMomentCard({ moment, onClose }: { moment: PhoneMoment; onClose: () => void }) {
  if (moment.kind === "tradeNote")
    return (
      <p className="trade-note-phone" role="status">
        {moment.text}
      </p>
    );
  if (moment.kind === "received")
    return (
      <section className="panel phone-moment" role="status" aria-label="What you received">
        <h2>You received</h2>
        <p>{moment.text}</p>
        <button type="button" className="primary" onClick={onClose}>
          Got it
        </button>
      </section>
    );
  return (
    <section className="panel phone-moment kasunduan" role="status" aria-label="Trade done">
      <h2 className="kasunduan-title">KASUNDUAN!</h2>
      <p>Your trade with {moment.other} is done.</p>
      <dl className="kasunduan-list">
        <dt>You gave</dt>
        <dd>{moment.gave}</dd>
        <dt>You got</dt>
        <dd>{moment.got}</dd>
      </dl>
      {moment.fee && (
        <p className="kasunduan-fee">
          You paid the bank a {money(moment.fee.amount)} fee: 10% of the mortgage value
          {moment.fee.squares.length ? ` of ${moment.fee.squares.map(squareName).join(", ")}` : ""}, because {moment.fee.squares.length > 1 ? "they are" : "it is"} mortgaged.{" "}
          {moment.fee.squares.length > 1 ? "They earn" : "It earns"} no rent until you lift the mortgage.
        </p>
      )}
      <button type="button" className="primary" onClick={onClose}>
        Got it
      </button>
    </section>
  );
}

/** The phone's result screen once the game has ended. Confetti only when the end was seen live. */
export function ResultScreen({ pub, seat, celebrate, reduce }: { pub: PublicView; seat: SeatId; celebrate: boolean; reduce: boolean }) {
  const mine = myResult(pub, seat);
  const rows = standings(pub);
  const me = pub.players.find((p) => p.id === seat);
  const won = pub.winners.includes(seat);
  const tok = me ? tokenOf(me.token) : undefined;
  const name = nameOf(pub);
  const myPlace = rows.find((r) => r.id === seat)?.place ?? 0;
  return (
    <section className={`panel result-screen${won ? " won" : ""}`} aria-label="Results">
      {won && celebrate && !reduce && <Confetti />}
      {won && me && (
        <div className="result-vehicle" aria-hidden="true">
          <Drawn d={crown} className="result-crown" />
          <TokenArt id={me.token} color={tok?.color ?? "#888"} />
        </div>
      )}
      {mine && (
        <>
          <h2 className="result-title">{mine.title}</h2>
          <p className="result-place">
            {mine.place}
            {myPlace >= 1 && myPlace <= 3 && <Drawn d={medal(myPlace as 1 | 2 | 3)} className="result-medal" label />}
          </p>
          <p className="result-why">{mine.why}</p>
        </>
      )}
      <ol className="result-standings" aria-label="Final standings">
        {rows.map((r) => (
          <li key={r.id} className={r.id === seat ? "mine" : undefined} aria-current={r.id === seat ? "true" : undefined}>
            <span className="rs-place">{place(r.place)}</span>
            <span className="rs-name">{name(r.id)}</span>
            <span className="rs-why">{r.netWorth !== null ? money(r.netWorth) : r.why}</span>
          </li>
        ))}
      </ol>
      {!won && <p className="muted">The host can start a new game from the board or their phone.</p>}
    </section>
  );
}

function Confetti() {
  const colors = ["#c81e1e", "#f2c230", "#14378a", "#2f7d46", "#e8518d"];
  return (
    <div className="phone-confetti" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 8) * 120}ms` }} />
      ))}
    </div>
  );
}

/** Shown on the phone of a player who went out, until the game ends. */
export function GoingOut({ pub, seat }: { pub: PublicView; seat: SeatId }) {
  const t = goingOutText(pub, seat);
  if (!t) return null;
  return (
    <section className="panel going-out" aria-label="You're out">
      <h2>{t.title}</h2>
      <p>{t.why}</p>
      <p>{t.where}</p>
      <p className="muted">{t.next}</p>
    </section>
  );
}
