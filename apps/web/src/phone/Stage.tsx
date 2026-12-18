import { HelpLink } from "../help/HelpDesk";
import { manilaContent as C, isOwnable, MAX_DETENTION_ATTEMPTS } from "@mte/engine";
import { useEffect, useState } from "react";
import { SquareArt, TokenArt } from "../art";
import { Die } from "../components/Die";
import type { DrawnCard } from "../lib/drawnCard";
import { money, PRESINTO, setColor, squareName } from "../lib/format";

/*
 * The middle of Hand, above the buttons: one thing at a time. Every kind fills the same space, so the main
 * button stays where it is when one takes the place of another.
 */

const presinto = C.squares.findIndex((s) => s.kind === "detention");

/** Two dice: tumbling, landed with their total, or waiting to be thrown. */
export function DiceStage({ dice, rolling, ready }: { dice: [number, number] | null; rolling: boolean; ready: boolean }) {
  const [faces, setFaces] = useState<[number, number]>([3, 5]);
  useEffect(() => {
    if (!rolling) return;
    const t = setInterval(() => setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 90);
    return () => clearInterval(t);
  }, [rolling]);
  const [a, b] = rolling ? faces : (dice ?? [0, 0]);
  return (
    <div className="stage stage-dice" aria-label="Last roll" role="group">
      <div className={`hand-dice${rolling ? " tumbling" : ready ? " ready" : ""}`} key={rolling ? "r" : `${a}${b}`}>
        <Die n={a} className="die hand-die" label={null} />
        <Die n={b} className="die hand-die" label={null} />
      </div>
      <p aria-live="polite">{rolling ? "Rolling…" : dice ? `${dice[0]} + ${dice[1]} = ${dice[0] + dice[1]}` : ""}</p>
    </div>
  );
}

/** A place the player may buy, with what they would have left. Tapping it opens its full card. */
export function BuyStage({ square, cash, onOpen }: { square: number; cash: number; onOpen?: (square: number) => void }) {
  const s = C.squares[square]!;
  const price = isOwnable(s) ? s.price : 0;
  return (
    <div className="stage stage-buy" role="group" aria-label={`For sale: ${squareName(square)}`}>
      <div className="sign-card">
        <div className="card-band" style={{ background: setColor(square) ?? "#d9ccb6" }} aria-hidden="true" />
        <div className="card-name">{squareName(square)}</div>
        <SquareArt index={square} />
      </div>
      <div>
        <span className="stage-small">For sale</span>
        <strong className="stage-price">{money(price)}</strong>
        <p>{cash >= price ? `You keep ${money(cash - price)} if you buy it.` : `You need ${money(price - cash)} more.`}</p>
        {onOpen && (
          <button type="button" aria-label={`${squareName(square)} details`} onClick={() => onOpen(square)}>
            See rent
          </button>
        )}
      </div>
    </div>
  );
}

/** A Suerte or Tsismis card the player has just drawn. */
export function CardStage({ card, onClose }: { card: DrawnCard; onClose: () => void }) {
  const at = C.squares.findIndex((s) => s.kind === "card" && s.deck === card.deck);
  return (
    <div className={`stage stage-card deck-${card.deck}`} role="group" aria-label={`You drew ${C.decks[card.deck].name}`}>
      <div className="drawn-hd">
        <SquareArt index={at} />
        <b>{C.decks[card.deck].name}</b>
        <button type="button" className="drawn-close" aria-label="Close the card" onClick={onClose}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 4 16 16M16 4 4 16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <p className="drawn-text">{card.text}</p>
      {card.then && <p className="drawn-then">{card.then}</p>}
    </div>
  );
}

/** Presinto: how many tries are used, and that a wait there still earns rent. */
export function PresintoStage({ used, waiting }: { used: number; waiting: boolean }) {
  return (
    <div className="stage stage-presinto" role="group" aria-label={`You are in ${PRESINTO}`}>
      <SquareArt index={presinto} />
      <div>
        <strong>You're in {PRESINTO}</strong>
        <div className="tries" aria-hidden="true">
          {Array.from({ length: MAX_DETENTION_ATTEMPTS }, (_, i) => (
            <i key={i} className={i < used ? "used" : undefined} />
          ))}
        </div>
        <p>
          {used} of {MAX_DETENTION_ATTEMPTS} tries used.{waiting ? " You still collect rent." : ""}
        </p>
        <HelpLink topic="presinto" />
      </div>
    </div>
  );
}

/** Another player's turn: whose it is and what they are doing. */
export function WaitStage({ token, color, doing }: { token: string; color: string; doing: string }) {
  return (
    <div className="stage stage-wait">
      <TokenArt id={token} color={color} />
      <p>{doing}</p>
    </div>
  );
}

/** While the board shows the trades that were agreed during the turn that just ended, and then what waiting players planned. */
export function TradesStage({ moves = false }: { moves?: boolean }) {
  if (moves)
    return (
      <div className="stage stage-trades">
        <div className="deal-hd">
          <div className="deal-hd-small">Between turns</div>
          <div className="deal-hd-big">MGA NAGANAP!</div>
        </div>
        <p>Players built, sold or mortgaged while they waited.</p>
      </div>
    );
  return (
    <div className="stage stage-trades">
      <div className="deal-hd">
        <div className="deal-hd-small">Between turns</div>
        <div className="deal-hd-big">KASUNDUAN!</div>
      </div>
      <p>Players traded while they waited.</p>
    </div>
  );
}
