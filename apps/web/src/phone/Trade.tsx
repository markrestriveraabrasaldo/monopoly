import { useState } from "react";
import type { Bundle, TradeOffer } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";
import { money, nameOf, squareName } from "../lib/format";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

const emptyBundle = (): Bundle => ({ properties: [], cash: 0, releaseCards: [] });

function describeBundle(b: Bundle): string {
  const parts = [...b.properties.map(squareName)];
  if (b.cash > 0) parts.push(money(b.cash));
  if (b.releaseCards.length) parts.push(`${b.releaseCards.length} release card${b.releaseCards.length > 1 ? "s" : ""}`);
  return parts.length ? parts.join(", ") : "nothing";
}

interface Draft {
  to: string;
  give: Bundle;
  get: Bundle;
  counter: boolean;
}

/** Trade screen: the incoming or outgoing offer (only for its two parties), and a form to make one. `start` opens the form already filled in (the tutorial's example). */
export function Trade({ pub, priv, act, start }: PhoneProps & { start?: Draft }) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const name = nameOf(pub);
  const offer = priv.offer;
  const [draft, setDraft] = useState<Draft | null>(start ?? null);
  const others = pub.players.filter((p) => p.inGame && p.id !== priv.seat);
  const disabled = busy || pub.paused || pub.phase !== "playing";

  const ownedBy = (seat: string) =>
    Object.entries(pub.properties)
      .filter(([, p]) => p.owner === seat && p.level === 0)
      .map(([i]) => Number(i));

  if (draft) {
    const toggle = (side: "give" | "get", sq: number) =>
      setDraft((d) => {
        if (!d) return d;
        const list = d[side].properties;
        const next = list.includes(sq) ? list.filter((x) => x !== sq) : [...list, sq];
        return { ...d, [side]: { ...d[side], properties: next } };
      });
    const setCash = (side: "give" | "get", v: string) =>
      setDraft((d) => (d ? { ...d, [side]: { ...d[side], cash: Math.max(0, Math.floor(Number(v) || 0)) } } : d));
    const submit = async () => {
      const ok = draft.counter
        ? await run({ type: "counterOffer", give: draft.give, get: draft.get })
        : await run({ type: "offer", to: draft.to, give: draft.give, get: draft.get });
      if (ok) setDraft(null);
    };
    return (
      <section className="panel" aria-label="Make an offer">
        <h2>{draft.counter ? "Counter-offer" : "Offer"} to {name(draft.to)}</h2>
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
          {priv.releaseCards.map((c) => (
            <label key={c.id} className="check">
              <input
                type="checkbox"
                checked={draft.give.releaseCards.includes(c.id)}
                onChange={() =>
                  setDraft((d) =>
                    d
                      ? {
                          ...d,
                          give: {
                            ...d.give,
                            releaseCards: d.give.releaseCards.includes(c.id) ? d.give.releaseCards.filter((x) => x !== c.id) : [...d.give.releaseCards, c.id],
                          },
                        }
                      : d,
                  )
                }
              />
              Release card
            </label>
          ))}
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

  return (
    <section className="panel" aria-label="Trades">
      <h2>Trades</h2>
      {offer && offer.to === priv.seat && <Incoming offer={offer} />}
      {offer && offer.from === priv.seat && (
        <div className="offer">
          <p>
            Waiting for {name(offer.to)} to answer your offer: you give {describeBundle(offer.give)}, you get {describeBundle(offer.get)}.
          </p>
          <button type="button" disabled={disabled} onClick={() => run({ type: "withdrawOffer" })}>
            Withdraw offer
          </button>
        </div>
      )}
      {!offer && pub.openOffer && <p className="muted">Another trade is open. Wait for it to finish.</p>}
      {!offer && !pub.openOffer && (
        <div className="stack">
          {others.map((p) => (
            <button key={p.id} type="button" disabled={disabled} onClick={() => setDraft({ to: p.id, give: emptyBundle(), get: emptyBundle(), counter: false })}>
              Trade with {p.nickname}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );

  function Incoming({ offer }: { offer: TradeOffer }) {
    return (
      <div className="offer incoming" aria-label="Incoming offer">
        <p>
          <strong>{name(offer.from)}</strong> offers you {describeBundle(offer.give)} for {describeBundle(offer.get)}.
        </p>
        <div className="row">
          <button
            type="button"
            className="primary"
            disabled={disabled}
            onClick={async () => {
              if (await confirm("Accept this trade?", { body: `You get ${describeBundle(offer.give)} and give ${describeBundle(offer.get)}.`, confirmLabel: "Accept" }))
                await run({ type: "acceptOffer", confirmed: true });
            }}
          >
            Accept
          </button>
          <button type="button" disabled={disabled} onClick={() => run({ type: "declineOffer" })}>
            Decline
          </button>
          <button type="button" disabled={disabled} onClick={() => setDraft({ to: offer.from, give: { ...offer.get }, get: { ...offer.give }, counter: true })}>
            Counter
          </button>
        </div>
      </div>
    );
  }
}
