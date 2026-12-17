import { AUCTION_START_MS, AUCTION_STEP, manilaContent as C, type PublicView, type SeatId } from "@mte/engine";
import type { CSSProperties } from "react";
import { SquareArt, TokenArt } from "../art";
import type { Shown } from "../anim/plan";
import { auctionWhy, money, nameOf, setColor, squareName, tokenOf } from "../lib/format";
import { KIND_BAND, nameSize } from "./BoardApp";

/*
 * The middle of the board while a place is being auctioned, and how it ended. Built from the public view only,
 * so it never knows who can't afford the next bid.
 */

/** The place itself, like the sign of a square someone landed on. */
function PlaceSign({ square, stamp }: { square: number; stamp?: string }) {
  const sq = C.squares[square]!;
  return (
    <div className="landed auction-sign" style={{ "--band": setColor(square) ?? KIND_BAND[sq.kind] } as CSSProperties}>
      <div className="landed-band" aria-hidden="true" />
      <div className="landed-name" style={{ fontSize: `clamp(14px, ${nameSize(sq.name)}cqw, 88px)` }}>
        {sq.name}
      </div>
      <SquareArt index={square} className="landed-art" />
      {"price" in sq && (
        <div className="landed-amount">
          <span className="amount-label">Price</span> <span className="amount">{money(sq.price)}</span>
        </div>
      )}
      {stamp && (
        <span className={`auction-stamp${stamp.length > 6 ? " long" : ""}`} data-sold>
          {stamp}
        </span>
      )}
    </div>
  );
}

function Who({ pub, id }: { pub: PublicView; id: SeatId }) {
  const p = pub.players.find((q) => q.id === id);
  if (!p) return null;
  const color = tokenOf(p.token)?.color ?? "#888";
  return (
    <span className="auction-who" style={{ "--who": color, "--len": Math.max(5, p.nickname.length) } as CSSProperties}>
      <TokenArt id={p.token} color={color} />
      <b>{p.nickname}</b>
    </span>
  );
}

export function AuctionStage({ pub, ms }: { pub: PublicView; ms: number }) {
  const a = pub.auction!;
  const left = Math.ceil(ms / 1000);
  return (
    <section className="auction" aria-label={`Auction: ${squareName(a.square)}`} data-auction>
      <div className="auction-row">
        <PlaceSign square={a.square} />
        <div className="auction-side">
          <h2>
            Auction!{a.of > 1 && <small>{`${a.number} of ${a.of}`}</small>}
          </h2>
          <p className="auction-why">{auctionWhy(a, nameOf(pub))}</p>
          <div className={`auction-high${a.high ? "" : " none"}`}>
            <span className="amount-label">{a.high ? "Highest bid" : "No bids yet"}</span>
            <strong data-bid>{a.high ? money(a.high.amount) : `Starts at ${money(AUCTION_STEP)}`}</strong>
            {a.high && <Who pub={pub} id={a.high.seat} />}
          </div>
          <div className={`auction-clock${left <= 5 ? " soon" : ""}`} role="timer" aria-label={`${left} seconds left`}>
            <span className="auction-bar" aria-hidden="true">
              <i style={{ transform: `scaleX(${Math.min(1, ms / AUCTION_START_MS)})` }} />
            </span>
            <b aria-hidden="true">{left}</b>
          </div>
        </div>
      </div>
      <p className="auction-how">Bid on your phone. Highest bid wins!</p>
    </section>
  );
}

/** How it ended: who has the place now and for how much, or that the bank keeps it. */
export function SoldStage({ pub, sold }: { pub: PublicView; sold: NonNullable<Shown["sold"]> }) {
  const place = squareName(sold.square);
  return (
    <section className="auction over" aria-label="The auction is over" role="status">
      <div className="auction-row">
        <PlaceSign square={sold.square} stamp={sold.player ? "Sold!" : "Not sold"} />
        <div className="auction-side">
          {sold.player ? (
            <>
              <Who pub={pub} id={sold.player} />
              <p className="auction-result">won {place} for</p>
              <div className="auction-high">
                <strong>{money(sold.amount)}</strong>
              </div>
            </>
          ) : (
            <p className="auction-result">Nobody wanted {place}, so it stays with the bank.</p>
          )}
        </div>
      </div>
    </section>
  );
}
