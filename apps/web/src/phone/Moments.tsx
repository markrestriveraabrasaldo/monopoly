import { manilaContent as C, type Bundle, type GameEvent, type PublicView, type SeatId, type TradeOffer } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import { Drawn, TokenArt } from "../art";
import { bunting, crown, FIESTA, medal } from "../art/moments";
import { ReleaseLogo } from "../components/ReleaseCard";
import { boardTradeFee, endReasonText, gaveText, goingOutText, money, myResult, nameOf, place, receivedText, releaseCardText, setColor, squareName, standings, tokenOf, winnerLine } from "../lib/format";
import type { RoomSnapshot } from "../lib/net";

/**
 * The phone's side of the big moments: the result screen, the going-out screen, and the short cards
 * after a trade or after receiving a bankrupt player's things. Built from what this phone already
 * receives: trade amounts only from the offer this phone was a party to.
 */

export type PhoneMoment =
  | { kind: "traded"; gave: Bundle; got: Bundle; mortgaged: number[]; fee: { amount: number; squares: number[] } | null; other: string }
  | { kind: "tradeNote"; a: string; b: string; aGave: string; bGave: string; fees: string[]; /** Others that happened at the same time, after the turn. */ more?: string[] }
  | { kind: "received"; text: string; releaseCards: number }
  /** This player just drew a release card. */
  | { kind: "release" };

const RELEASE_IDS = new Set(Object.values(C.decks).flatMap((d) => d.cards.filter((c) => c.effect.type === "releaseCard").map((c) => c.id)));

/**
 * Works out which cards to show from one batch of events, in order. `offers` are the open offers and agreed
 * trades this phone last saw (only their two parties ever have them); the one between these two traders holds
 * the cash amounts. Trades between other players share one note.
 */
export function momentsFor(events: readonly GameEvent[], pub: PublicView, seat: SeatId, offers: readonly TradeOffer[], before: PublicView | null): PhoneMoment[] {
  const name = nameOf(pub);
  const out: PhoneMoment[] = [];
  const used = new Set<TradeOffer>();
  let note: Extract<PhoneMoment, { kind: "tradeNote" }> | null = null;
  for (const [at, e] of events.entries()) {
    if (e.type === "cardDrawn" && e.player === seat && RELEASE_IDS.has(e.card)) out.push({ kind: "release" });
    if (e.type === "traded") {
      // Several trades can happen as a turn ends. Each one's bank fees come right after it.
      const next = events.findIndex((x, i) => i > at && x.type === "traded");
      const fees = events.slice(at, next < 0 ? undefined : next).flatMap((x) => (x.type === "paidBank" && x.reason === "tradeFee" ? [x] : []));
      if (e.a !== seat && e.b !== seat) {
        const lines = fees.map((x) => boardTradeFee(name(x.player), x.amount, (x.player === e.a ? e.bGave : e.aGave).properties.filter((i) => before?.properties[i]?.mortgaged)));
        if (!note) out.push((note = { kind: "tradeNote", a: name(e.a), b: name(e.b), aGave: gaveText(e.aGave), bGave: gaveText(e.bGave), fees: lines }));
        else {
          note.more = [...(note.more ?? []), `${name(e.a)} gave ${gaveText(e.aGave)}. ${name(e.b)} gave ${gaveText(e.bGave)}.`];
          note.fees.push(...lines);
        }
        continue;
      }
      // The event names the offer's sender first.
      const deal = offers.find((o) => !used.has(o) && o.from === e.a && o.to === e.b && o.give.properties.join() === e.aGave.properties.join() && o.get.properties.join() === e.bGave.properties.join());
      if (deal) used.add(deal);
      const iAmFrom = e.a === seat;
      const [gave, got] = iAmFrom ? [e.aGave, e.bGave] : [e.bGave, e.aGave];
      const gaveB: Bundle = deal ? (iAmFrom ? deal.give : deal.get) : { properties: gave.properties, cash: 0, releaseCards: [] };
      const gotB: Bundle = deal ? (iAmFrom ? deal.get : deal.give) : { properties: got.properties, cash: 0, releaseCards: [] };
      const fee = fees.find((x) => x.player === seat);
      const mortgaged = (list: number[]) => list.filter((i) => before?.properties[i]?.mortgaged);
      out.push({
        kind: "traded",
        gave: gaveB,
        got: gotB,
        mortgaged: mortgaged([...gaveB.properties, ...gotB.properties]),
        fee: fee ? { amount: fee.amount, squares: mortgaged(gotB.properties) } : null,
        other: name(iAmFrom ? e.b : e.a),
      });
    }
    if (e.type === "out" && e.reason === "bankrupt" && e.creditor === seat) {
      const fee = events.find((x) => x.type === "paidBank" && x.player === seat && x.reason === "inheritFee");
      const owedFee = events.find((x) => x.type === "inDebt" && x.player === seat && x.for === "inheritFee");
      const feeAmount = fee && fee.type === "paidBank" ? fee.amount : 0;
      let text = receivedText(name(e.player), e.properties, feeAmount);
      if (owedFee && owedFee.type === "inDebt")
        text += ` You owe the bank ${money(owedFee.amount)} for the mortgaged properties you received: 10% of each one's mortgage value. Sell buildings or mortgage to raise it.`;
      out.push({ kind: "received", text, releaseCards: before?.players.find((p) => p.id === e.player)?.releaseCards.length ?? 0 });
    }
  }
  return out;
}

/** The first of them, or null. */
export const momentFor = (...args: Parameters<typeof momentsFor>): PhoneMoment | null => momentsFor(...args)[0] ?? null;

/** Keeps the cards this phone still has to show, one at a time, and the offers it last saw, across states from the server. */
export function usePhoneMoment(snap: RoomSnapshot | null): [PhoneMoment | null, () => void] {
  const offers = useRef<readonly TradeOffer[]>([]);
  const before = useRef<PublicView | null>(null);
  const [queue, setQueue] = useState<PhoneMoment[]>([]);
  const moment = queue[0] ?? null;
  useEffect(() => {
    if (!snap) return;
    const seat = snap.private?.seat;
    if (seat && !snap.fresh) {
      const all = momentsFor(snap.events, snap.public, seat, offers.current, before.current);
      const cards = all.filter((m) => m.kind !== "tradeNote");
      const note = all.find((m) => m.kind === "tradeNote");
      // A note about someone else's trade never takes away a card this player has not read yet.
      if (all.length)
        setQueue((cur) => {
          const unread = cur.filter((m) => m.kind !== "tradeNote");
          return cards.length ? [...unread, ...cards] : unread.length || !note ? unread : [note];
        });
    }
    offers.current = [...(snap.private?.agreed ?? []), ...(snap.private?.offers ?? [])];
    before.current = snap.public;
  }, [snap]);
  // A note about someone else's trade goes away on its own.
  useEffect(() => {
    if (moment?.kind !== "tradeNote") return;
    const t = setTimeout(() => setQueue([]), 8000);
    return () => clearTimeout(t);
  }, [moment]);
  return [moment, () => setQueue((q) => q.slice(1))];
}

/** One side of a deal: a small sign per property, then the cash (only the two traders ever see the amount). */
function DealItems({ b, mortgaged }: { b: Bundle; mortgaged: number[] }) {
  const empty = !b.properties.length && !b.cash && !b.releaseCards.length;
  return (
    <div className="deal-items">
      {b.properties.map((i) => {
        const sq = C.squares[i]!;
        return (
          <div key={i} className="pc">
            <div className="pc-stripe" style={{ background: setColor(i) ?? (sq.kind === "utility" ? "#16a085" : "#14378a") }} />
            <div className="pc-name">{sq.name}</div>
            {"price" in sq && <div className="pc-price">{money(sq.price)}</div>}
            {mortgaged.includes(i) && <span className="pc-mortgaged">Mortgaged</span>}
          </div>
        );
      })}
      {b.releaseCards.length > 0 && (
        <div className="pc release">
          <ReleaseLogo />
          <div className="pc-name">{releaseCardText(b.releaseCards.length)}</div>
        </div>
      )}
      {b.cash > 0 && (
        <span className="pc-cash">
          <span className="pc-coin" aria-hidden="true">
            ₱
          </span>
          <span className="sr-only">₱</span>
          {b.cash.toLocaleString("en-PH")}
        </span>
      )}
      {empty && <span>Nothing</span>}
    </div>
  );
}

/** What a release card that just arrived is for. */
function ReleaseGot({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <div className="deal-release">
      <ReleaseLogo />
      <p>
        <b>You got {count === 1 ? "a release card" : `${count} release cards`}!</b> Use {count === 1 ? "it" : "one"} to leave Presinto without paying {money(C.releaseFee)}. {count === 1 ? "It works" : "Each works"} once, and you can trade {count === 1 ? "it" : "them"}.
      </p>
    </div>
  );
}

/** The card after a trade or an inheritance, over the phone until tapped; or a note that drops in and leaves on its own. */
export function PhoneMomentCard({ moment, onClose }: { moment: PhoneMoment; onClose: () => void }) {
  if (moment.kind === "tradeNote")
    return (
      <div className="trade-toast" role="status" aria-label="A trade just happened">
        <div className="toast-title">Kasunduan! {moment.more ? `${moment.more.length + 1} trades` : "A trade"} just happened</div>
        <p>
          <strong>{moment.a}</strong> gave {moment.aGave}. <strong>{moment.b}</strong> gave {moment.bGave}.
        </p>
        {moment.more?.map((m, i) => (
          <p key={i}>{m}</p>
        ))}
        {moment.fees.map((f) => (
          <p key={f} className="toast-fee">
            {f}
          </p>
        ))}
      </div>
    );
  if (moment.kind === "release")
    return (
      <div className="deal-over">
        <section className="deal-box release-pop" role="dialog" aria-label="You got a release card">
          <div className="release-hd">
            <ReleaseLogo />
          </div>
          <h2>You got a release card!</h2>
          <p>Keep it. If you land in Presinto, use it to get out free instead of paying {money(C.releaseFee)}.</p>
          <p>It works once. You can also trade it to another player.</p>
          <button type="button" className="primary" onClick={onClose}>
            Got it
          </button>
        </section>
      </div>
    );
  if (moment.kind === "received")
    return (
      <div className="deal-over">
        <section className="deal-box" role="dialog" aria-label="What you received">
          <div className="deal-hd">
            <div className="deal-hd-small">From a bankrupt player</div>
            <div className="deal-hd-big received">You received</div>
          </div>
          <p className="deal-text">{moment.text}</p>
          <ReleaseGot count={moment.releaseCards} />
          <button type="button" className="primary big" onClick={onClose}>
            Got it
          </button>
        </section>
      </div>
    );
  const fee = moment.fee;
  const many = !!fee && fee.squares.length > 1;
  const what = fee?.squares.length ? fee.squares.map(squareName).join(" and ") : "A property you got";
  return (
    <div className="deal-over">
      <section className="deal-box" role="dialog" aria-label="Trade done">
        <div className="deal-hd">
          <div className="deal-hd-small">Trade done</div>
          <div className="deal-hd-big">KASUNDUAN!</div>
        </div>
        <p className="deal-with">
          You and <strong>{moment.other}</strong> made a deal.
        </p>
        <div className="deal-sec gave" aria-label="You gave" role="group">
          <b>You gave</b>
          <DealItems b={moment.gave} mortgaged={moment.mortgaged} />
        </div>
        <div className="deal-sec got" aria-label="You got" role="group">
          <b>You got</b>
          <DealItems b={moment.got} mortgaged={moment.mortgaged} />
        </div>
        <ReleaseGot count={moment.got.releaseCards.length} />
        {fee && (
          <div className="deal-fee">
            <strong>Why you paid {money(fee.amount)} more</strong>
            {what} {many ? "are" : "is"} mortgaged, so the bank takes a 10% fee ({money(fee.amount)}) when {many ? "they change" : "it changes"} hands. {many ? "They stay" : "It stays"} mortgaged: {many ? "they earn" : "it earns"} no rent until you pay {many ? "them" : "it"} off from Properties.
          </div>
        )}
        <button type="button" className="primary big" onClick={onClose}>
          Got it
        </button>
      </section>
    </div>
  );
}

const OUT_TAG: Record<string, string> = { bankrupt: "Bankrupt", left: "Left", removed: "Removed" };

function Medal({ n }: { n: number }) {
  return n <= 3 ? <Drawn d={medal(n as 1 | 2 | 3)} className="medal-art" label /> : <span className="th">{place(n)}</span>;
}

/** The way from the results to the rematch: the host's offer, or the invitation. */
export interface ResultNext {
  title: string;
  text: string;
  button: string;
  onOpen: () => void;
}

/**
 * The phone's result screen once the game has ended: the winner's is a celebration, everyone else's says
 * who won and how they did. It plays in only when this phone saw the end live.
 */
export function ResultScreen({ pub, seat, celebrate, reduce, next }: { pub: PublicView; seat: SeatId; celebrate: boolean; reduce: boolean; next?: ResultNext }) {
  const mine = myResult(pub, seat);
  const rows = standings(pub);
  const won = pub.winners.includes(seat);
  const name = nameOf(pub);
  const myPlace = rows.find((r) => r.id === seat)?.place ?? 0;
  const vehicle = (id: SeatId | undefined) => {
    const p = pub.players.find((q) => q.id === id);
    return p && <TokenArt id={p.token} color={tokenOf(p.token)?.color ?? "#888"} />;
  };
  return (
    <section className={`result-screen${won ? " won" : ""}${celebrate && !reduce ? " live" : ""}`} aria-label="Results">
      {won && celebrate && !reduce && <Confetti />}
      <div className="result-flags" aria-hidden="true">
        <Drawn d={bunting({ w: 400, h: 70, n: 12, sag: 22, top: 6, half: 13, drop: 34 })} stretch />
      </div>
      <div className="result-plate">
        <div className="result-route">Kampeon ng Maynila</div>
        <h2 className="result-big">{mine?.title ?? "PANALO!"}</h2>
        <div className="result-sub">{mine?.sub ?? winnerLine(pub)}</div>
      </div>
      {next && (
        <div className="result-card result-again">
          <div>
            <b>{next.title}</b>
            <span>{next.text}</span>
          </div>
          <button type="button" className="primary" onClick={next.onOpen}>
            {next.button}
          </button>
        </div>
      )}
      <span className="result-why">{endReasonText(pub)}</span>
      <div className="result-hero" aria-hidden="true">
        {won && <Drawn d={crown} className="result-crown" />}
        {won ? vehicle(seat) : pub.winners.map((w) => <span key={w}>{vehicle(w)}</span>)}
      </div>
      {mine && (
        <div className="result-card you">
          <div className="result-medal">
            <Medal n={myPlace} />
          </div>
          <div>
            <b>{mine.place}</b>
            {mine.worth !== null && <div className="result-worth">{money(mine.worth)}</div>}
            <div className="result-msg">{mine.why}</div>
          </div>
        </div>
      )}
      <div className="result-card">
        <h3>Final standings</h3>
        <ol aria-label="Final standings">
          {rows.map((r) => (
            <li key={r.id} className={r.id === seat ? "me" : undefined} aria-current={r.id === seat ? "true" : undefined}>
              <Medal n={r.place} />
              {vehicle(r.id)}
              <span className="nm">
                {name(r.id)}
                {r.id === seat ? " (you)" : ""}
              </span>
              {r.netWorth !== null ? <span className="v">{money(r.netWorth)}</span> : <span className="out">{OUT_TAG[pub.players.find((p) => p.id === r.id)?.outReason ?? "bankrupt"]}</span>}
            </li>
          ))}
        </ol>
      </div>
      {!next && (
        <p className="result-next">
          {pub.host && pub.host !== seat ? `${name(pub.host)} can call everyone to a rematch from their phone.` : "The host can call everyone to a rematch from their phone."} You'll be asked here if you want to join, so stay on this page. No need to scan again.
        </p>
      )}
    </section>
  );
}

/** Falling confetti over the winner's phone, for as long as the result screen is open and in view. */
function Confetti() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext?.("2d");
    if (!cv || !g) return;
    const W = (cv.width = cv.clientWidth || innerWidth);
    const H = (cv.height = cv.clientHeight || innerHeight);
    let bits: { x: number; y: number; vx: number; vy: number; r: number; w: number; c: string }[] = [];
    let raf = 0;
    let last = performance.now();
    const began = last;
    let owed = 0;
    const TICK = 1000 / 60;
    const frame = (now: number) => {
      owed = Math.min(owed + now - last, 100);
      last = now;
      // It stops after 20 seconds, so a phone left on this screen does not run down its battery.
      const falling = now - began < 20_000;
      for (; owed >= TICK; owed -= TICK) {
        if (falling) for (let k = 0; k < 2; k++) bits.push({ x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 2.5, r: Math.random() * 6, w: 7 + Math.random() * 7, c: FIESTA[Math.floor(Math.random() * FIESTA.length)]! });
        for (const p of bits) {
          p.x += p.vx;
          p.y += p.vy;
          p.r += 0.1;
        }
        bits = bits.filter((p) => p.y <= H + 20);
      }
      g.clearRect(0, 0, W, H);
      for (const p of bits) {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        g.fillRect(-p.w / 2, -3, p.w, 6 * Math.abs(Math.cos(p.r)));
        g.restore();
      }
      if (falling || bits.length) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="phone-confetti" aria-hidden="true" />;
}

/** Shown on the phone of a player who went out, until the game ends. */
export function GoingOut({ pub, seat }: { pub: PublicView; seat: SeatId }) {
  const t = goingOutText(pub, seat);
  const me = pub.players.find((p) => p.id === seat);
  if (!t || !me) return null;
  return (
    <div className="going-out">
      <section className="going-card" aria-label="You're out">
        {me.outReason === "bankrupt" && <div className="sira">Sira na!</div>}
        <TokenArt id={me.token} color={tokenOf(me.token)?.color ?? "#888"} className="going-token" />
        <h2>{t.title}</h2>
        <p>{t.line}</p>
        <div className="going-why">
          <b>Why</b>
          {t.why}
        </div>
        <div className="going-why">
          <b>Where your properties went</b>
          {t.where}
        </div>
        <p className="going-next">{t.next}</p>
      </section>
    </div>
  );
}
