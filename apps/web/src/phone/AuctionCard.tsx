import { AUCTION_START_MS, AUCTION_STEP, manilaContent as C, nextBid } from "@mte/engine";
import { useEffect, useState } from "react";
import { SquareArt } from "../art";
import { useConfirm } from "../components/ConfirmDialog";
import { auctionWhy, money, nameOf, reasonText, setColor, squareName } from "../lib/format";
import { promisedIn } from "../lib/property";
import { vibrate } from "../lib/vibrate";
import { GameButton } from "./GameButton";
import { SHIELD_MS } from "./OfferNotice";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

/** What each button adds to the highest bid. */
export const RAISES = [AUCTION_STEP, AUCTION_STEP * 5, AUCTION_STEP * 10];

/** How long a refusal stays: by then the highest bid has often changed. */
const ERROR_MS = 5000;
const TAKEN = reasonText("bid_taken");

/** The auction, on top of every tab: the same facts as the board, this player's own cash, and their bid buttons. */
export function AuctionCard({ pub, priv, act, openCard, ms }: Pick<PhoneProps, "pub" | "priv" | "act" | "openCard"> & { /** What is left of its time. */ ms: number }) {
  const confirm = useConfirm();
  const { run, busy, error, setError } = useAction(act);
  // It pushes the screen down, so for a moment no tap meant for something else lands on it.
  const [shield, setShield] = useState(true);
  useEffect(() => {
    vibrate([80]);
    const t = setTimeout(() => setShield(false), SHIELD_MS);
    return () => clearTimeout(t);
  }, []);
  // The bid this phone last tried, so a refusal can name it.
  const [tried, setTried] = useState(0);
  const a = pub.auction;
  const high = a?.high ?? null;
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), ERROR_MS);
    return () => clearTimeout(t);
  }, [error, setError]);
  if (!a) return null;

  const name = nameOf(pub);
  const sq = C.squares[a.square]!;
  const place = squareName(a.square);
  const owes = !!pub.players.find((p) => p.id === priv.seat)?.debt;
  const mine = high?.seat === priv.seat;
  const passed = a.passed.includes(priv.seat);
  const least = nextBid(a);
  const { cash: promised } = promisedIn(pub, priv);
  const free = priv.cash - promised;
  const broke = free < least;
  const left = Math.ceil(ms / 1000);
  const wait = busy ? "Wait a moment." : pub.paused ? "The game is paused." : null;
  const rest = a.of - a.number;

  const says = owes
    ? "You owe money, so you can watch but not bid. Pay it after the auction."
    : passed
      ? "You're out of this auction."
      : mine
        ? "You have the highest bid!"
        : broke
          ? `You can't bid more. The next bid is ${money(least)}.`
          : high
            ? `${name(high.seat)} has the highest bid. Bid more to win it!`
            : "Be the first to bid. The highest bid wins!";
  // The highest bidder keeps the buttons, greyed, so nothing jumps under a thumb when someone bids more.
  const canBid = !owes && !passed;
  const stop = wait ?? (mine ? "You already have the highest bid." : null);

  const bid = async (amount: number) => {
    setTried(amount);
    await run({ type: "bid", square: a.square, amount });
  };
  const skip = async () => {
    if (await confirm(rest === 1 ? "Skip the last auction?" : `Skip the last ${rest} auctions?`, { body: `${place} is finished first. ${rest === 1 ? "The other place stays" : "The other places stay"} unowned.`, confirmLabel: "Skip the rest" }))
      await run({ type: "skipAuctions", confirmed: true });
  };

  return (
    <section className={`panel auction-card${mine ? " winning" : ""}`} aria-label="Auction">
      <header>
        <h2>
          Auction{a.of > 1 && <small>{`${a.number} of ${a.of}`}</small>}
        </h2>
        <span className={`auction-left${left <= 5 ? " soon" : ""}`} role="timer" aria-label={`${left} seconds left`}>
          {left}
        </span>
      </header>
      <span className="auction-bar" aria-hidden="true">
        <i style={{ transform: `scaleX(${Math.min(1, ms / AUCTION_START_MS)})` }} />
      </span>
      <div className="auction-facts">
        <button type="button" className="sign-card" aria-label={`${place} details`} onClick={() => openCard?.(a.square)}>
          <span className="card-band" style={{ background: setColor(a.square) ?? "#d9ccb6" }} aria-hidden="true" />
          <SquareArt index={a.square} />
        </button>
        <div>
          <strong className="auction-place">{place}</strong>
          {"price" in sq && <span className="auction-price">Price {money(sq.price)}</span>}
          <span className="auction-now">
            {high ? (
              <>
                Highest bid <b key={high.amount}>{money(high.amount)}</b> {mine ? "by you" : `by ${name(high.seat)}`}
              </>
            ) : (
              "No bids yet"
            )}
          </span>
        </div>
      </div>
      <p className="auction-why">{auctionWhy(a, name, priv.seat)}</p>
      <p className="auction-says" role="status">
        {says}
      </p>
      {canBid && (mine || !broke) && (
        <div className="auction-bids">
          {RAISES.map((r) => {
            const amount = (high?.amount ?? 0) + r;
            return (
              <GameButton key={r} className={r === AUCTION_STEP && !mine ? "primary" : undefined} unavailable={stop !== null || amount > free} reason={stop ?? (promised ? `You can bid up to ${money(Math.max(0, free))}. ${money(promised)} is promised.` : `You have ${money(priv.cash)}.`)} onPress={() => void bid(amount)} onRefused={setError}>
                <span className="raise">+{money(r)}</span>
                <span className="total">Bid {money(amount)}</span>
              </GameButton>
            );
          })}
        </div>
      )}
      <div className="auction-foot">
        <span>
          You have <b>{money(priv.cash)}</b>
          {promised > 0 && `, and ${money(promised)} is promised in a trade`}
        </span>
        {canBid && (
          <GameButton unavailable={stop !== null} reason={stop ?? ""} onPress={() => void run({ type: "passAuction", square: a.square })} onRefused={setError}>
            I'm out
          </GameButton>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error === TAKEN && tried ? `${money(tried)} was already bid. Try again with more.` : error}
        </p>
      )}
      {pub.host === priv.seat && rest > 0 && (
        <button type="button" className="auction-skip" disabled={wait !== null} onClick={() => void skip()}>
          Skip the rest ({rest})
        </button>
      )}
      {shield && <div className="tap-shield" aria-hidden="true" />}
    </section>
  );
}
