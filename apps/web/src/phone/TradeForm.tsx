import { HelpLink } from "../help/HelpDesk";
import { useEffect, useState, type ReactNode } from "react";
import { isOwnable, manilaContent as C, type Bundle, type SeatId } from "@mte/engine";
import { ReleaseLogo } from "../components/ReleaseCard";
import { listNames, money, nameOf, setColor, squareName } from "../lib/format";
import { promisedIn, readCash, tradeFacts, whyNoTrade } from "../lib/property";
import { GameButton } from "./GameButton";
import type { PhoneProps } from "./types";

export interface Draft {
  to: SeatId;
  give: Bundle;
  get: Bundle;
  /** The offer this one answers, or null for a new offer. */
  counters: number | null;
  /** Cash as typed, so something that isn't a whole number stays on screen with the reason. */
  typed?: { give: string; get: string };
  /** Places that left the draft because they can't be traded any more, and why. */
  dropped?: string[];
}
export type SetDraft = (next: Draft | null | ((d: Draft | null) => Draft | null)) => void;

export const emptyBundle = (): Bundle => ({ properties: [], cash: 0, releaseCards: [] });
const isEmpty = (b: Bundle) => !b.properties.length && !b.cash && !b.releaseCards.length;

export function describeBundle(b: Bundle, join: (parts: string[]) => string = (p) => p.join(" + ")): string {
  const parts = [...b.properties.map(squareName)];
  if (b.cash > 0) parts.push(money(b.cash));
  if (b.releaseCards.length) parts.push(`${b.releaseCards.length} release card${b.releaseCards.length > 1 ? "s" : ""}`);
  return parts.length ? join(parts) : "nothing";
}

const QUICK = [100, 500, 1000];
type Side = "give" | "get";

/** A small card for one place, to tap into an offer. One that can't be traded is greyed and says why. */
function PickPlace({ index, mortgaged, picked, why, onToggle }: { index: number; mortgaged: boolean; picked: boolean; why: string | null; onToggle: () => void }) {
  const sq = C.squares[index]!;
  return (
    <div className="pick-cell">
      <GameButton className={`pick${picked ? " picked" : ""}`} pressed={picked} unavailable={why !== null} reason={why ?? ""} onPress={onToggle}>
        <span className="pick-band" style={{ background: setColor(index) ?? (sq.kind === "utility" ? "#16a085" : "#14378a") }} aria-hidden="true" />
        <span className="pick-name">{sq.name}</span>
        <span className="pick-price" aria-hidden="true">
          {isOwnable(sq) ? money(sq.price) : ""}
        </span>
        {mortgaged && <span className="pick-mortgaged"> Mortgaged</span>}
      </GameButton>
      {why && <small className="why-not">{why}</small>}
    </div>
  );
}

/** Putting an offer together: both sides as cards, cash with quick amounts, and a summary before it is sent. */
export function TradeForm({
  pub,
  priv,
  draft,
  setDraft,
  disabled,
  error,
  send,
}: Pick<PhoneProps, "pub" | "priv"> & {
  draft: Draft;
  setDraft: SetDraft;
  disabled: boolean;
  error: string | null;
  send: (d: { give: Bundle; get: Bundle; counter: boolean }) => void;
}) {
  const name = nameOf(pub);
  const me = priv.seat;
  const them = name(draft.to);
  const [refused, setRefused] = useState<string | null>(null);
  // The offer being answered can close while the form is open; what was filled in is kept as a new offer.
  const counter = draft.counters !== null && priv.offers.some((o) => o.id === draft.counters);
  const promised = promisedIn(pub, priv);
  const cardsOf = (seat: SeatId) => (pub.players.find((p) => p.id === seat)?.releaseCards ?? []).filter((id) => !promised.cards.includes(id));
  const seatOf = (side: Side) => (side === "give" ? me : draft.to);
  const change = (side: Side, f: (b: Bundle) => Bundle) => setDraft((d) => d && { ...d, [side]: f(d[side]) });
  const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  // Something picked earlier may have been sold, traded or built on since. It leaves the draft, with the reason.
  const gone = (["give", "get"] as const).flatMap((side) => draft[side].properties.flatMap((i) => {
    const why = whyNoTrade(pub, i, seatOf(side), promised.places);
    return why ? [{ side, i, why }] : [];
  }));
  const goneCards = (["give", "get"] as const).some((side) => draft[side].releaseCards.some((id) => !cardsOf(seatOf(side)).includes(id)));
  const key = `${gone.map((g) => g.i).join()}|${goneCards}`;
  useEffect(() => {
    if (!gone.length && !goneCards) return;
    setDraft((d) => {
      if (!d) return d;
      const clean = (side: Side): Bundle => ({
        ...d[side],
        properties: d[side].properties.filter((i) => !gone.some((g) => g.side === side && g.i === i)),
        releaseCards: d[side].releaseCards.filter((id) => cardsOf(seatOf(side)).includes(id)),
      });
      const notes = gone.map((g) => `${squareName(g.i)} left the offer. ${g.why}`).concat(goneCards ? ["A release card left the offer, because it has been used, traded or promised."] : []);
      return { ...d, give: clean("give"), get: clean("get"), dropped: [...new Set([...(d.dropped ?? []), ...notes])] };
    });
    // `key` captures what can't be traded any more.
  }, [key]);

  const typed = draft.typed ?? { give: draft.give.cash ? String(draft.give.cash) : "", get: draft.get.cash ? String(draft.get.cash) : "" };
  const cash = { give: readCash(typed.give, Math.max(0, priv.cash - promised.cash), promised.cash), get: readCash(typed.get, null) };
  const type = (side: Side, text: string) =>
    setDraft((d) => d && { ...d, typed: { ...typed, [side]: text }, [side]: { ...d[side], cash: readCash(text, null).cash } });

  const places = (side: Side): ReactNode => {
    const seat = seatOf(side);
    const list = Object.entries(pub.properties).filter(([, p]) => p.owner === seat).map(([i]) => Number(i));
    if (!list.length) return <p className="muted">{side === "give" ? "You have" : `${them} has`} no places yet.</p>;
    return (
      <div className="pick-grid">
        {list.map((i) => (
          <PickPlace
            key={i}
            index={i}
            mortgaged={pub.properties[i]!.mortgaged}
            picked={draft[side].properties.includes(i)}
            why={whyNoTrade(pub, i, seat, promised.places)}
            onToggle={() => change(side, (b) => ({ ...b, properties: flip(b.properties, i) }))}
          />
        ))}
      </div>
    );
  };
  const releases = (side: Side): ReactNode => {
    const held = cardsOf(seatOf(side));
    return held.map((id) => (
      <label key={id} className="check release-check">
        <input type="checkbox" checked={draft[side].releaseCards.includes(id)} onChange={() => change(side, (b) => ({ ...b, releaseCards: flip(b.releaseCards, id) }))} />
        <ReleaseLogo />
        <span>
          <b>Release card</b> <small>{side === "give" ? "Out of Presinto free, once" : `${them} has ${held.length === 1 ? "one" : "two"}`}</small>
        </span>
      </label>
    ));
  };
  const cashRow = (side: Side): ReactNode => (
    <div className="cash-pick">
      <label>
        <span>Cash {side === "give" && <small>You have {money(priv.cash)}{promised.cash > 0 && `, and ${money(promised.cash)} is promised`}. Only you see this.</small>}</span>
        <input type="text" inputMode="numeric" autoComplete="off" placeholder="0" aria-label={`Cash you ${side}`} aria-invalid={cash[side].error !== null} value={typed[side]} onChange={(e) => type(side, e.target.value)} />
      </label>
      <div className="cash-quick">
        {QUICK.map((n) => (
          <button key={n} type="button" aria-label={`Add ${money(n)} to what you ${side}`} onClick={() => type(side, String(readCash(typed[side], null).cash + n))}>
            +{money(n)}
          </button>
        ))}
        <button type="button" aria-label={`Clear what you ${side}`} disabled={typed[side] === ""} onClick={() => type(side, "")}>
          Clear
        </button>
      </div>
      {cash[side].error && (
        <p className="error" role="alert">
          {cash[side].error}
        </p>
      )}
    </div>
  );

  const empty = isEmpty(draft.give) && isEmpty(draft.get);
  const why = cash.give.error ?? cash.get.error ?? (empty ? "Choose something to give or get first." : pub.paused ? "The game is paused." : pub.auction ? "Wait for the auction to finish first." : disabled ? "Wait a moment." : null);
  const facts = tradeFacts(pub, me, draft.to, draft.give, draft.get);

  return (
    <section className="panel trade-form" aria-label="Make an offer">
      <div className="title-help">
        <h2>
          {counter ? "Counter-offer" : "Offer"} to {them}
        </h2>
        <HelpLink topic="trade" />
      </div>
      {draft.counters !== null && !counter && (
        <p className="notice" role="status">
          {them}'s offer closed. What you send now is a new offer.
        </p>
      )}
      {draft.dropped?.map((t) => (
        <p key={t} className="notice" role="status">
          {t}
        </p>
      ))}
      <fieldset className="side-give">
        <legend>You give</legend>
        {places("give")}
        {cashRow("give")}
        {releases("give")}
      </fieldset>
      <fieldset className="side-get">
        <legend>You get</legend>
        {places("get")}
        {cashRow("get")}
        {releases("get")}
      </fieldset>
      <div className="offer-summary" role="status" aria-label="Your offer">
        {empty ? (
          <p>Tap what you want to give and what you want to get.</p>
        ) : (
          <>
            <p>
              <b>You give</b> {describeBundle(draft.give, (p) => listNames(p))}
            </p>
            <p>
              <b>You get</b> {describeBundle(draft.get, (p) => listNames(p))}
            </p>
            {facts.map((f) => (
              <p key={f} className="offer-fact">
                {f}
              </p>
            ))}
          </>
        )}
      </div>
      <div className="row send-row">
        <button type="button" onClick={() => setDraft(null)}>
          Cancel
        </button>
        <GameButton className="primary" unavailable={why !== null} reason={why ?? ""} onPress={() => send({ give: draft.give, get: draft.get, counter })} onRefused={setRefused}>
          Send offer
        </GameButton>
      </div>
      {why && (empty || refused) && <p className="why-not">{why}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
