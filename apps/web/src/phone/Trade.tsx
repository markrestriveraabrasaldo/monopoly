import { useState } from "react";
import { transferFee, type Bundle, type ClosedOffer, type SeatId, type TradeOffer } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";
import { ReleaseLogo } from "../components/ReleaseCard";
import { listNames, money, nameOf, squareName, tokenOf } from "../lib/format";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

const emptyBundle = (): Bundle => ({ properties: [], cash: 0, releaseCards: [] });

function describeBundle(b: Bundle, join: (parts: string[]) => string = (p) => p.join(" + ")): string {
  const parts = [...b.properties.map(squareName)];
  if (b.cash > 0) parts.push(money(b.cash));
  if (b.releaseCards.length) parts.push(`${b.releaseCards.length} release card${b.releaseCards.length > 1 ? "s" : ""}`);
  return parts.length ? join(parts) : "nothing";
}

interface Draft {
  to: string;
  give: Bundle;
  get: Bundle;
  /** The offer this one answers, or null for a new offer. */
  counters: number | null;
}

/** Trade screen: this player's open offers, the ones that just closed and why, and a form to make one. `start` opens the form already filled in (the tutorial's example). */
export function Trade({ pub, priv, act, start }: PhoneProps & { start?: Draft }) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const name = nameOf(pub);
  const [draft, setDraft] = useState<Draft | null>(start ?? null);
  const others = pub.players.filter((p) => p.inGame && p.id !== priv.seat);
  const disabled = busy || pub.paused || pub.phase !== "playing";

  const ownedBy = (seat: string) =>
    Object.entries(pub.properties)
      .filter(([, p]) => p.owner === seat && p.level === 0)
      .map(([i]) => Number(i));

  const cardsOf = (seat: SeatId) => pub.players.find((p) => p.id === seat)?.releaseCards ?? [];

  if (draft) {
    // The offer being answered can close while the form is open; what was filled in is kept as a new offer.
    const counter = draft.counters !== null && priv.offers.some((o) => o.id === draft.counters);
    const toggle = (side: "give" | "get", sq: number) =>
      setDraft((d) => {
        if (!d) return d;
        const list = d[side].properties;
        const next = list.includes(sq) ? list.filter((x) => x !== sq) : [...list, sq];
        return { ...d, [side]: { ...d[side], properties: next } };
      });
    const releaseRows = (side: "give" | "get", seat: SeatId) => {
      const held = cardsOf(seat);
      return held.map((id) => (
        <label key={id} className="check release-check">
          <input
            type="checkbox"
            checked={draft[side].releaseCards.includes(id)}
            onChange={() =>
              setDraft((d) => {
                if (!d) return d;
                const list = d[side].releaseCards;
                return { ...d, [side]: { ...d[side], releaseCards: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } };
              })
            }
          />
          <ReleaseLogo />
          <span>
            <b>Release card</b> <small>{side === "give" ? "Out of Presinto free, once" : `${name(seat)} has ${held.length === 1 ? "one" : "two"}`}</small>
          </span>
        </label>
      ));
    };
    const setCash = (side: "give" | "get", v: string) =>
      setDraft((d) => (d ? { ...d, [side]: { ...d[side], cash: Math.max(0, Math.floor(Number(v) || 0)) } } : d));
    const submit = async () => {
      // Something ticked earlier may have changed owner since, and is no longer in the list to untick.
      const still = (b: Bundle, seat: SeatId): Bundle => ({
        ...b,
        properties: b.properties.filter((i) => pub.properties[i]?.owner === seat),
        releaseCards: b.releaseCards.filter((id) => cardsOf(seat).includes(id)),
      });
      const give = still(draft.give, priv.seat);
      const get = still(draft.get, draft.to);
      const ok = counter
        ? await run({ type: "counterOffer", offer: draft.counters!, give, get })
        : await run({ type: "offer", to: draft.to, give, get });
      if (ok) setDraft(null);
    };
    return (
      <section className="panel" aria-label="Make an offer">
        <h2>{counter ? "Counter-offer" : "Offer"} to {name(draft.to)}</h2>
        {draft.counters !== null && !counter && (
          <p className="notice" role="status">
            {name(draft.to)}'s offer closed. What you send now is a new offer.
          </p>
        )}
        <fieldset>
          <legend>You give</legend>
          {ownedBy(priv.seat).map((sq) => (
            <label key={sq} className="check">
              <input type="checkbox" checked={draft.give.properties.includes(sq)} onChange={() => toggle("give", sq)} />
              {squareName(sq)}
            </label>
          ))}
          <label>
            Cash
            <input type="number" min={0} inputMode="numeric" aria-label="Cash you give" value={draft.give.cash} onChange={(e) => setCash("give", e.target.value)} />
          </label>
          {releaseRows("give", priv.seat)}
        </fieldset>
        <fieldset>
          <legend>You get</legend>
          {ownedBy(draft.to).map((sq) => (
            <label key={sq} className="check">
              <input type="checkbox" checked={draft.get.properties.includes(sq)} onChange={() => toggle("get", sq)} />
              {squareName(sq)}
            </label>
          ))}
          <label>
            Cash
            <input type="number" min={0} inputMode="numeric" aria-label="Cash you get" value={draft.get.cash} onChange={(e) => setCash("get", e.target.value)} />
          </label>
          {releaseRows("get", draft.to)}
        </fieldset>
        <div className="row">
          <button type="button" onClick={() => setDraft(null)}>
            Cancel
          </button>
          <button type="button" className="primary" disabled={disabled} onClick={submit}>
            Send offer
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
    );
  }

  const incoming = priv.offers.filter((o) => o.to === priv.seat);
  const sent = priv.offers.filter((o) => o.from === priv.seat);
  const onTurn = pub.turn?.player ?? null;
  const myTurn = onTurn === priv.seat;
  const withMe = (id: SeatId) => priv.offers.some((o) => o.from === id || o.to === id);
  const free = others.filter((p) => (myTurn || p.id === onTurn) && !withMe(p.id));
  const later = myTurn ? [] : others.filter((p) => p.id !== onTurn).map((p) => p.nickname);

  return (
    <section className="panel trades" aria-label="Trades">
      <h2>Trades</h2>
      {incoming.length > 0 && <h3 className="settings-card-title">Offers for you</h3>}
      {incoming.map(incomingCard)}
      {sent.length > 0 && <h3 className="settings-card-title">{sent.length > 1 ? "Offers" : "Offer"} you sent</h3>}
      {sent.map(sentCard)}
      {myTurn && priv.offers.length > 0 && (
        <p className="muted">
          {sent.length > 0
            ? "Offers that are still open close when you end your turn."
            : `${incoming.length > 1 ? "Pick the one you want. " : ""}Offers you don't answer close when you end your turn.`}
        </p>
      )}
      {priv.closedOffers.length > 0 && <h3 className="settings-card-title">Closed</h3>}
      {priv.closedOffers.map((o) => (
        <div key={o.id} className="offer-card closed">
          <p>{closedText(o)}</p>
        </div>
      ))}
      {free.length > 0 && (
        <div className="stack">
          {free.map((p) => (
            <button key={p.id} type="button" disabled={disabled} onClick={() => setDraft({ to: p.id, give: emptyBundle(), get: emptyBundle(), counters: null })}>
              Trade with {p.nickname}
            </button>
          ))}
        </div>
      )}
      {onTurn && later.length > 0 && (
        <p className="muted trade-who">
          It is {name(onTurn)}'s turn, so you can only trade with {name(onTurn)} now. You can trade with {listNames(later, "or")} on your turn or on {later.length > 1 ? "theirs" : `${later[0]}'s`}.
        </p>
      )}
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
        {b.releaseCards.length > 0 && <ReleaseLogo className="inline" />}
        {describeBundle(b)}
      </>
    );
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

  function incomingCard(offer: TradeOffer) {
    // What accepting would cost beyond this phone's own cash, with the 10% for mortgaged places it would receive.
    const mortgaged = offer.give.properties.filter((i) => pub.properties[i]?.mortgaged);
    const fee = mortgaged.reduce((t, i) => t + transferFee(i), 0);
    const short = offer.get.cash + fee - offer.give.cash - priv.cash;
    return (
      <div key={offer.id} className="offer-card" role="group" aria-label={`Offer from ${name(offer.from)}`}>
        {who(offer.from, `${name(offer.from)} offers`)}
        <dl>
          <dt>You get</dt>
          <dd>{bundle(offer.give)}</dd>
          <dt>You give</dt>
          <dd>{bundle(offer.get)}</dd>
        </dl>
        {short > 0 && (
          <p className="need-cash">
            You have {money(priv.cash)}. You need {money(short)} more to accept{fee > 0 ? `, with the ${money(fee)} bank fee for ${listNames(mortgaged.map(squareName))} (mortgaged)` : ""}. Only you can see this.
          </p>
        )}
        <div className="row">
          <button
            type="button"
            className="primary"
            disabled={disabled || short > 0}
            onClick={async () => {
              if (await confirm("Accept this trade?", { body: `You get ${describeBundle(offer.give)} and give ${describeBundle(offer.get)}.`, confirmLabel: "Accept" }))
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
    const rivals = myTurn ? [] : pub.openOffers.map((o) => (o.from === offer.to ? o.to : o.from)).filter((id) => id !== priv.seat).map(name);
    return (
      <div key={offer.id} className="offer-card" role="group" aria-label={`Offer to ${name(offer.to)}`}>
        {who(offer.to, `Waiting for ${name(offer.to)}`)}
        <dl>
          <dt>You give</dt>
          <dd>{bundle(offer.give)}</dd>
          <dt>You get</dt>
          <dd>{bundle(offer.get)}</dd>
        </dl>
        {rivals.length > 0 && (
          <p className="muted">
            {listNames(rivals)} {rivals.length > 1 ? "have offers" : "has an offer"} open with {name(offer.to)} too. {name(offer.to)} can choose.
          </p>
        )}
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
