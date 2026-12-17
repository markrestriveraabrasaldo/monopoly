import { manilaContent as C, rentQuote, type PublicView, type RentQuote } from "@mte/engine";
import { Buildings } from "../components/Buildings";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { SquarePicture, TokenArt, signTilt } from "../art";
import { textOn } from "../art/palette";
import { money, PRESINTO, rentWords, setColor, tokenOf } from "../lib/format";
import { cellOf, longName, tokenSpot } from "./geometry";

const KIND_CLASS: Record<string, string> = { start: "corner", detention: "corner", rest: "corner", goToDetention: "corner" };

/**
 * The game board, drawn as painted jeepney route signs. Everything it draws comes from the public
 * view it is given, so it can never show cash. Tokens sit on their own layer so they can travel.
 */
export function Board({ pub, children, overlay, lit = [] }: { pub: PublicView; /** Squares that light up: a colour someone has just completed. */ lit?: readonly number[]; children?: ReactNode; overlay?: ReactNode }) {
  return (
    <div className="board" data-board>
      <div className="board-grid" role="grid" aria-label="Game board">
        {C.squares.map((sq) => (
          <Square key={sq.index} index={sq.index} pub={pub} lit={lit.indexOf(sq.index)} />
        ))}
        <div className="center" data-bank>
          {children ?? <h1>{C.title}</h1>}
        </div>
      </div>
      <TokenLayer pub={pub} />
      {overlay}
    </div>
  );
}

function Square({ index, pub, lit }: { index: number; pub: PublicView; lit: number }) {
  const sq = C.squares[index]!;
  const { row, col, side } = cellOf(index);
  const prop = pub.properties[index];
  const owner = prop?.owner ? pub.players.find((p) => p.id === prop.owner) : undefined;
  const ownerColor = owner ? (tokenOf(owner.token)?.color ?? "#555") : null;
  const rent = rentQuote(pub.properties, index);
  // The words make room for the vehicles that stand here.
  const here = pub.players.some((p) => p.inGame && p.position === index);
  const style = { gridRow: row, gridColumn: col, "--tilt": `${signTilt(index)}deg` } as CSSProperties;
  return (
    <div
      className={`square ${sq.kind} ${KIND_CLASS[sq.kind] ?? ""} side-${side}${"deck" in sq ? ` deck-${sq.deck}` : ""}${prop?.mortgaged ? " mortgaged" : ""}${owner ? " owned" : ""}${lit >= 0 ? " lit" : ""}${here ? " occupied" : ""}${longName(index) ? " long-name" : ""}`}
      style={lit >= 0 ? ({ ...style, "--lit": lit } as CSSProperties) : style}
      data-square={index}
      role="gridcell"
      aria-label={`${sq.name}${owner ? `, owned by ${owner.nickname}` : ""}${prop?.mortgaged ? ", mortgaged" : ""}${owner ? `, ${rentWords(rent)}` : ""}`}
    >
      <SignFace
        square={sq}
        color={setColor(index)}
        level={prop?.level ?? 0}
        mortgaged={!!prop?.mortgaged}
        owner={
          owner && ownerColor ? (
            <div className="sq-owned">
              <span className="owner" style={{ background: ownerColor, color: textOn(ownerColor) }} title={`Owner: ${owner.nickname}`} data-owner={owner.id} aria-hidden="true">
                {owner.nickname.slice(0, 1).toUpperCase()}
              </span>
              <RentTag quote={rent} />
            </div>
          ) : null
        }
      />
    </div>
  );
}

/** What landing on an owned square costs now: a short word over the amount, so both stay big enough for a TV. */
function RentTag({ quote }: { quote: RentQuote }) {
  const [word, amount] = quote.kind === "amount" ? ["Rent", money(quote.amount)] : quote.kind === "perPip" ? ["Dice", money(quote.multiplier)] : ["No", "rent"];
  return (
    <span className={`sq-rent${amount.length > 5 ? " big-rent" : ""}`} data-rent aria-hidden="true">
      <span>
        {word}
        {quote.kind === "perPip" && <i className="times"> ×</i>}
      </span>{" "}
      <strong>{amount}</strong>
    </span>
  );
}

const KNOWN_KINDS = new Set(["start", "district", "card", "tax", "transit", "detention", "utility", "rest", "goToDetention"]);

/** The small line under a square's name: its price, or what the corner does. */
function subLine(square: { kind: string; price?: number; amount?: number }): string | null {
  switch (square.kind) {
    case "start":
      return `Collect ${money(C.startPay)}`;
    case "detention":
      return "Just visiting";
    case "rest":
      return "Free stop";
    case "goToDetention":
      return `Go to ${PRESINTO}`;
    default:
      return square.price !== undefined ? money(square.price) : square.amount !== undefined ? money(square.amount) : null;
  }
}

/**
 * One painted sign. Districts have a colour band on the side facing the middle (with any houses
 * on it) and their name; owned ones show the owner's badge where the price was. Other squares are
 * painted in their own colour with a picture. A square of a kind this board does not know still
 * gets a plain sign with its name, so new content never leaves a blank square.
 */
export function SignFace({
  square,
  color = null,
  level = 0,
  mortgaged = false,
  owner = null,
}: {
  square: { index: number; name: string; kind: string; price?: number; amount?: number };
  color?: string | null;
  level?: number;
  mortgaged?: boolean;
  owner?: ReactNode;
}) {
  const known = KNOWN_KINDS.has(square.kind);
  const sub = known ? subLine(square) : null;
  return (
    <div className={`sign-face${known ? "" : " plain"}`}>
      <div className="sign-bg" aria-hidden="true" />
      {color && (
        <div className="band" style={{ background: color }}>
          {level > 0 && (
            <span className="houses" aria-label={level === 5 ? "tower" : `${level} house${level > 1 ? "s" : ""}`}>
              <Buildings level={level} />
            </span>
          )}
        </div>
      )}
      <div className="sq-body">
        {known && square.kind !== "district" && <SquarePicture index={square.index} />}
        <div className="sq-name">{square.name}</div>
        {owner ?? (sub && <div className="sq-price">{sub}</div>)}
      </div>
      {mortgaged && (
        <div className="mortgage-mark" aria-hidden="true">
          Mortgaged
        </div>
      )}
    </div>
  );
}

/** Tokens of players still in the game, fanned out where several share a square. */
export function TokenLayer({ pub }: { pub: PublicView }) {
  const here = new Map<number, string[]>();
  for (const p of pub.players) if (p.inGame) here.set(p.position, [...(here.get(p.position) ?? []), p.id]);
  return (
    <div className="token-layer">
      {pub.players
        .filter((p) => p.inGame)
        .map((p) => {
          const group = here.get(p.position)!;
          const k = group.indexOf(p.id);
          const n = group.length;
          const spot = tokenSpot(p.position, k, n);
          const w = spot.w;
          const h = (w * 90) / 140;
          const t = tokenOf(p.token);
          const current = pub.turn?.player === p.id;
          return (
            <Fragment key={p.id}>
            {current && (
              // The turn ring under the vehicle, and the puff its idling engine gives every few seconds.
              <>
                <span className="turn-ring" aria-hidden="true" style={{ left: `${spot.x}%`, top: `${spot.y + h * 0.3}%`, width: `${w * 1.3}%`, height: `${h * 0.6}%` }} />
                <span className="idle-puff" aria-hidden="true" style={{ left: `${spot.x + w / 2}%`, top: `${spot.y + h * 0.22}%` }} />
              </>
            )}
            <div
              className={`token${current ? " current" : ""}${p.detained ? " detained" : ""}${n > 2 ? " crowded" : ""}`}
              style={{ left: `${spot.x - w / 2}%`, top: `${spot.y - h / 2}%`, width: `${w}%`, zIndex: current ? 3 : 2 }}
              data-token={p.id}
              data-at={p.position}
              data-detained={p.detained || undefined}
              title={`${p.nickname}${p.detained ? " (detained)" : ""}`}
            >
              <span className="token-look">
                <TokenArt id={p.token} color={t?.color ?? "#888"} label={`${p.nickname}'s ${t?.name ?? "token"}${p.detained ? ", detained" : ""}`} />
                {p.detained && <span className="bars" aria-hidden="true" />}
              </span>
            </div>
            </Fragment>
          );
        })}
    </div>
  );
}
