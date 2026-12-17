import { HelpLink } from "../help/HelpDesk";
import { useEffect, useState } from "react";
import { manilaContent as C, transferFee, type Bundle, type ClosedOffer, type SeatId, type TradeOffer } from "@mte/engine";
import { TokenArt } from "../art";
import { useConfirm } from "../components/ConfirmDialog";
import { ReleaseLogo } from "../components/ReleaseCard";
import { listNames, money, nameOf, setColor, squareName, tokenOf } from "../lib/format";
import { promisedIn, tradeFacts } from "../lib/property";
import { useReducedMotion } from "../lib/useReducedMotion";
import { describeBundle, emptyBundle, TradeForm, type Draft, type SetDraft } from "./TradeForm";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

/** How long the envelope flies after an offer is sent. */
const SENT_MS = 1000;

/** An offer on its way: an envelope with a red seal, drawn for this game. */
function Envelope() {
  return (
    <svg viewBox="0 0 64 44">
      <path d="M3 3h58v38H3z" fill="#fbf6e6" stroke="#1b1b1b" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M3 5 32 26 61 5" fill="none" stroke="#1b1b1b" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="32" cy="25" r="6.5" fill="#c81e1e" stroke="#1b1b1b" strokeWidth="3" />
    </svg>
  );
}

/** Trade screen: this player's open offers, the ones that just closed and why, and a form to make one. `start` opens the form already filled in (the tutorial's example). */
export function Trade({ pub, priv, act, start, draft: kept, setDraft: keep }: PhoneProps & { start?: Draft; /** An offer being written, kept by the page so it survives another tab or a lost connection. */ draft?: Draft | null; setDraft?: SetDraft }) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const reduce = useReducedMotion();
  const name = nameOf(pub);
  const [own, setOwn] = useState<Draft | null>(start ?? null);
  const draft = keep ? (kept ?? null) : own;
  const setDraft: SetDraft = keep ?? setOwn;
  const others = pub.players.filter((p) => p.inGame && p.id !== priv.seat);
  const disabled = busy || pub.paused || !!pub.auction || pub.phase !== "playing";

  const [sent, setSent] = useState(0);
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(0), SENT_MS);
    return () => clearTimeout(t);
  }, [sent]);

  if (draft) {
    const send = async ({ give, get, counter }: { give: Bundle; get: Bundle; counter: boolean }) => {
      const ok = counter ? await run({ type: "counterOffer", offer: draft.counters!, give, get }) : await run({ type: "offer", to: draft.to, give, get });
      if (!ok) return;
      setDraft(null);
      setSent((n) => n + 1);
    };
    return <TradeForm pub={pub} priv={priv} draft={draft} setDraft={setDraft} disabled={disabled} error={error} send={(d) => void send(d)} />;
  }

  const incoming = priv.offers.filter((o) => o.to === priv.seat);
  const mine = priv.offers.filter((o) => o.from === priv.seat);
  const onTurn = pub.turn?.player ?? null;
  const myTurn = onTurn === priv.seat;
  const withMe = (id: SeatId) => priv.offers.some((o) => o.from === id || o.to === id);
  const agreedWith = (id: SeatId) => priv.agreed.some((o) => o.from === id || o.to === id);
  const free = others.filter((p) => !withMe(p.id) && !agreedWith(p.id));
  const promised = promisedIn(pub, priv).cash;

  return (
    <section className="panel trades" aria-label="Trades">
      <div className="title-help">
        <h2>Trades</h2>
        <HelpLink topic="trade" />
      </div>
      {pub.auction && <p className="notice">The auction comes first. You can trade again when it is over.</p>}
      {sent > 0 && !reduce && (
        <div key={sent} className="offer-flies" aria-hidden="true">
          <Envelope />
        </div>
      )}
      {priv.agreed.length > 0 && <h3 className="settings-card-title">Agreed</h3>}
      {priv.agreed.map(agreedCard)}
      {incoming.length > 0 && <h3 className="settings-card-title">Offers for you</h3>}
      {incoming.map(incomingCard)}
      {mine.length > 0 && <h3 className="settings-card-title">{mine.length > 1 ? "Offers" : "Offer"} you sent</h3>}
      {mine.map(sentCard)}
      {priv.closedOffers.length > 0 && <h3 className="settings-card-title">Closed</h3>}
      {priv.closedOffers.map((o) => (
        <div key={o.id} className="offer-card closed">
          <p>{closedText(o)}</p>
        </div>
      ))}
      {free.length > 0 && (
        <div className="stack">
          {free.map((p) => (
            <button key={p.id} type="button" className="trade-with" disabled={disabled} onClick={() => setDraft({ to: p.id, give: emptyBundle(), get: emptyBundle(), counters: null })}>
              <TokenArt id={p.token} color={tokenOf(p.token)?.color ?? "#888"} />
              <span>Trade with {p.nickname}</span>
            </button>
          ))}
        </div>
      )}
      {onTurn && !myTurn && !pub.auction && <p className="muted trade-who">You can trade with anyone while you wait.</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );

  // Plain functions, not components: a component made inside this one would be rebuilt on every update and could lose a tap.
  function bundle(b: Bundle) {
    return (
      <>
        {b.properties.length > 0 && (
          <span className="mini-places" aria-hidden="true">
            {b.properties.map((i) => (
              <i key={i} style={{ background: setColor(i) ?? (C.squares[i]!.kind === "utility" ? "#16a085" : "#14378a") }} />
            ))}
          </span>
        )}
        {b.releaseCards.length > 0 && <ReleaseLogo className="inline" />}
        {describeBundle(b)}
      </>
    );
  }

  /** What a swap completes and what the bank asks, as plain facts. */
  function factLines(other: SeatId, give: Bundle, get: Bundle) {
    return tradeFacts(pub, priv.seat, other, give, get).map((f) => (
      <p key={f} className="offer-fact">
        {f}
      </p>
    ));
  }

  function who(seat: SeatId, text: string) {
    const token = pub.players.find((p) => p.id === seat)?.token;
    return (
      <p className="offer-who">
        <i style={{ background: (token && tokenOf(token)?.color) || "#888" }} aria-hidden="true" />
        {text}
      </p>
    );
  }

  /** How many turns an offer still has, this one included. */
  function openFor({ turnsLeft }: TradeOffer) {
    return <p className="muted">{turnsLeft > 1 ? `Open for ${turnsLeft} more turns.` : "Open until this turn ends."}</p>;
  }

  /** Both said yes, and it happens as the turn ends. Nobody can take it back. */
  function agreedCard(offer: TradeOffer) {
    const [other, give, get] = offer.from === priv.seat ? [offer.to, offer.give, offer.get] : [offer.from, offer.get, offer.give];
    return (
      <div key={offer.id} className="offer-card" role="group" aria-label={`Agreed with ${name(other)}`}>
        {who(other, `Agreed with ${name(other)}`)}
        <dl>
          <dt>You give</dt>
          <dd>{bundle(give)}</dd>
          <dt>You get</dt>
          <dd>{bundle(get)}</dd>
        </dl>
        {factLines(other, give, get)}
        {onTurn && <p className="agreed-when">This happens when {name(onTurn)}'s turn ends. Watch the TV!</p>}
      </div>
    );
  }

  function incomingCard(offer: TradeOffer) {
    // What accepting would cost beyond this phone's own cash, with the 10% for mortgaged places it would receive.
    const mortgaged = offer.give.properties.filter((i) => pub.properties[i]?.mortgaged);
    const fee = mortgaged.reduce((t, i) => t + transferFee(i), 0);
    const short = offer.get.cash + fee - offer.give.cash - (priv.cash - promised);
    return (
      <div key={offer.id} className="offer-card" role="group" aria-label={`Offer from ${name(offer.from)}`}>
        {who(offer.from, `${name(offer.from)} offers`)}
        <dl>
          <dt>You get</dt>
          <dd>{bundle(offer.give)}</dd>
          <dt>You give</dt>
          <dd>{bundle(offer.get)}</dd>
        </dl>
        {factLines(offer.from, offer.get, offer.give)}
        {short > 0 && (
          <p className="need-cash">
            You have {money(priv.cash)}{promised > 0 && `, and ${money(promised)} is promised`}. You need {money(short)} more to accept{fee > 0 ? `, with the ${money(fee)} bank fee for ${listNames(mortgaged.map(squareName))} (mortgaged)` : ""}. Only you can see this.
          </p>
        )}
        {openFor(offer)}
        <div className="row">
          <button
            type="button"
            className="primary"
            disabled={disabled || short > 0}
            onClick={async () => {
              if (await confirm("Accept this trade?", { body: [`You get ${describeBundle(offer.give)} and give ${describeBundle(offer.get)}.`, ...tradeFacts(pub, priv.seat, offer.from, offer.get, offer.give), ...(onTurn && !myTurn && onTurn !== offer.from ? [`It happens when ${name(onTurn)}'s turn ends, and you can't take it back.`] : [])].join(" "), confirmLabel: "Accept" }))
                await run({ type: "acceptOffer", offer: offer.id, confirmed: true });
            }}
          >
            Accept
          </button>
          <button type="button" disabled={disabled} onClick={() => run({ type: "declineOffer", offer: offer.id })}>
            Decline
          </button>
          <button type="button" disabled={disabled} onClick={() => setDraft({ to: offer.from, give: { ...offer.get }, get: { ...offer.give }, counters: offer.id })}>
            Counter
          </button>
        </div>
      </div>
    );
  }

  function sentCard(offer: TradeOffer) {
    const rivals = offer.to !== onTurn ? [] : pub.openOffers.filter((o) => o.from === onTurn || o.to === onTurn).map((o) => (o.from === offer.to ? o.to : o.from)).filter((id) => id !== priv.seat).map(name);
    return (
      <div key={offer.id} className="offer-card" role="group" aria-label={`Offer to ${name(offer.to)}`}>
        {who(offer.to, `Waiting for ${name(offer.to)}`)}
        <dl>
          <dt>You give</dt>
          <dd>{bundle(offer.give)}</dd>
          <dt>You get</dt>
          <dd>{bundle(offer.get)}</dd>
        </dl>
        {factLines(offer.to, offer.give, offer.get)}
        {rivals.length > 0 && (
          <p className="muted">
            {listNames(rivals)} {rivals.length > 1 ? "have offers" : "has an offer"} open with {name(offer.to)} too. {name(offer.to)} can choose.
          </p>
        )}
        {openFor(offer)}
        <button type="button" disabled={disabled} onClick={() => run({ type: "withdrawOffer", offer: offer.id })}>
          Withdraw offer
        </button>
      </div>
    );
  }

  function closedText(o: ClosedOffer) {
    const mine = o.from === priv.seat;
    const other = name(mine ? o.to : o.from);
    const holder = o.holder === priv.seat ? "You" : name(o.holder);
    const thing = o.square === null ? "the release card" : squareName(o.square);
    const why: Record<ClosedOffer["why"], string> = {
      declined: mine ? `${other} declined it.` : "You declined it.",
      withdrawn: mine ? "You withdrew it." : `${other} withdrew it.`,
      turnEnded: "The turn ended before it was answered.",
      roundOver: "Nobody answered it for a whole round.",
      promised: `${o.square === null ? "The release card" : thing} is promised in another trade.`,
      left: `${other} is out of the game.`,
      failed: "The trade could not go through, so nothing changed hands.",
      gone: `${holder} no longer ${o.holder === priv.seat ? "have" : "has"} ${thing}.`,
      mortgaged: `${thing} is now mortgaged.`,
      lifted: `${thing} is no longer mortgaged.`,
      built: `${thing}'s colour now has a building.`,
    };
    // Say what the sender still has from it, as long as that is true.
    const g = o.give;
    const kept = mine && g.properties.every((i) => pub.properties[i]?.owner === priv.seat) && g.releaseCards.every((id) => priv.releaseCards.some((c) => c.id === id)) && priv.cash >= g.cash;
    const some = g.properties.length + g.releaseCards.length + g.cash > 0;
    return (
      <>
        <b>{mine ? `Your offer to ${other}` : `${other}'s offer`} closed.</b> {why[o.why]}
        {kept && some ? ` You keep ${describeBundle(g, (p) => listNames(p))}.` : ""}
      </>
    );
  }
}
