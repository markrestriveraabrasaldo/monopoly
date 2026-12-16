import { HeldReleaseCard } from "../components/ReleaseCard";
import { manilaContent as C, isOwnable, MAX_DETENTION_ATTEMPTS } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import { SquareArt } from "../art";
import { useConfirm } from "../components/ConfirmDialog";
import { detentionTry, nextStep, openingLine } from "../lib/explain";
import { money, nameOf, setColor, squareName } from "../lib/format";
import { useReducedMotion } from "../lib/useReducedMotion";
import { housesText } from "../lib/property";
import { CashCounter } from "./CashCounter";
import { GameButton } from "./GameButton";
import type { Moving } from "../lib/inStep";
import { NewsList } from "./News";
import type { NewsItem } from "../lib/news";
import type { PhoneProps } from "./types";
import { PingButton } from "./PingButton";
import { owesRent, RentDue } from "./RentDue";
import { useAction } from "./useAction";

/** How long the phone shakes the dice before showing a roll it made itself. */
export const DICE_REVEAL_MS = 1200;

/** What the phone says while a token moves on the board. */
function movingLine({ player, dice }: Moving, seat: string, name: (id: string) => string): string {
  const mine = player === seat;
  if (!dice) return mine ? "Rolling… Watch the board!" : `${name(player)} is rolling. Watch the board!`;
  return mine ? `You rolled ${dice[0] + dice[1]}. Watch your token on the board!` : `${name(player)} rolled ${dice[0] + dice[1]}. Watch the board!`;
}

/** Own cash, properties, held cards and the turn actions. */
export function Hand({ pub, priv, act, point, openCard, goTo, moving = null, news = [] }: PhoneProps & { news?: NewsItem[] }) {
  const confirm = useConfirm();
  const { run, busy, error, setError } = useAction(act);
  const reduce = useReducedMotion();
  const me = pub.players.find((p) => p.id === priv.seat);
  const turn = pub.turn;
  const myTurn = turn?.player === priv.seat && pub.phase === "playing";
  const name = nameOf(pub);
  const owned = Object.entries(pub.properties)
    .filter(([, p]) => p.owner === priv.seat)
    .map(([i, p]) => ({ index: Number(i), ...p }));

  // Why a turn button can't be used right now; null when it can.
  const why = (extra: string | null): string | null =>
    !myTurn ? "It's not your turn." : pub.paused ? "The game is paused." : moving ? "Wait for your token to get there." : busy ? "Wait a moment." : extra;

  const [rolling, setRolling] = useState(false);
  const roll = async () => {
    const started = Date.now();
    if (!reduce) setRolling(true);
    const ok = await run({ type: "roll" });
    if (ok && !reduce) {
      const left = DICE_REVEAL_MS - (Date.now() - started);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
    }
    setRolling(false);
  };
  // The board's dice have landed, so the phone's land too.
  const landed = !!moving?.dice;
  useEffect(() => {
    if (landed) setRolling(false);
  }, [landed]);
  const shaking = rolling || (myTurn && !!moving && !landed && !reduce);
  const dice = moving ? moving.dice : turn?.lastDice;

  const buy = async () => {
    const sq = turn?.pendingBuy;
    if (sq == null) return;
    const s = C.squares[sq];
    const price = isOwnable(s) ? s.price : 0;
    if (await confirm(`Buy ${squareName(sq)} for ${money(price)}?`, { confirmLabel: "Buy" })) await run({ type: "buy", confirmed: true });
  };

  const rollWhy = why(!turn?.rollOwed ? "You've already rolled." : turn.pendingBuy !== null ? "Decide whether to buy first." : turn.debt !== null ? "Pay what you owe first." : null);
  const endWhy = why(
    !turn?.rolled || turn.rollOwed ? "Roll the dice first." : turn.pendingBuy !== null ? "Decide whether to buy first." : turn.debt !== null ? "Pay what you owe first." : null,
  );

  const rentDue = owesRent(pub, priv.seat);
  const hint = moving ? movingLine(moving, priv.seat, name) : nextStep(pub, priv.seat, priv.releaseCards.length);
  const opening = openingLine(pub, priv.seat);
  const tryNo = detentionTry(pub, priv.seat);

  return (
    <section className="panel hand" aria-label="Your hand">
      <CashCounter value={priv.cash} />
      <p className={`turn-line${myTurn ? " mine" : ""}`}>{myTurn ? "It's your turn." : turn ? `${name(turn.player)}'s turn` : ""}</p>
      {opening && <p className="opening-line">{opening}</p>}
      <RentDue pub={pub} priv={priv} act={act} goTo={goTo} />
      {hint && !rentDue && (
        <p className={`next-step${myTurn ? " mine" : ""}`} role="status" aria-label="What you can do now">
          {hint}
        </p>
      )}
      <HeldReleaseCard count={priv.releaseCards.length} />
      <div className="actions">
        <GameButton className={`primary big roll-btn${shaking ? " shaking" : ""}`} unavailable={shaking || rollWhy !== null} reason={rollWhy ?? "Rolling…"} onPress={roll} onRefused={setError}>
          Roll dice
          {tryNo !== null && myTurn && !turn?.rolled && <span className="roll-sub">for doubles, try {tryNo} of {MAX_DETENTION_ATTEMPTS}</span>}
        </GameButton>
        {myTurn && turn?.pendingBuy != null && (
          <>
            <GameButton className="primary" unavailable={why(null) !== null} reason={why(null) ?? ""} onPress={buy} onRefused={setError}>
              Buy {squareName(turn.pendingBuy)}
            </GameButton>
            <GameButton unavailable={why(null) !== null} reason={why(null) ?? ""} onPress={() => run({ type: "decline" })} onRefused={setError}>
              Don't buy
            </GameButton>
          </>
        )}
        {myTurn && me?.detained && !turn?.rolled && (
          <>
            <GameButton unavailable={why(null) !== null} reason={why(null) ?? ""} onPress={() => run({ type: "payRelease" })} onRefused={setError}>
              Pay {money(C.releaseFee)} to get out
            </GameButton>
            {priv.releaseCards.length > 0 && (
              <GameButton unavailable={why(null) !== null} reason={why(null) ?? ""} onPress={() => run({ type: "useReleaseCard" })} onRefused={setError}>
                Use release card
              </GameButton>
            )}
          </>
        )}
        <GameButton unavailable={endWhy !== null} reason={endWhy ?? ""} onPress={() => run({ type: "endTurn" })} onRefused={setError}>
          End turn
        </GameButton>
      </div>
      <div className="dice" aria-label="Last roll" aria-live="polite">
        {shaking ? (
          <>
            <span className="pdie rolling" aria-hidden="true">?</span>
            <span className="pdie rolling" aria-hidden="true">?</span>
            <span className="muted">Rolling…</span>
          </>
        ) : (
          dice && (
            <>
              <span className="pdie">{dice[0]}</span>+<span className="pdie">{dice[1]}</span>
            </>
          )
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <PingButton at="token" label="Find my token on the board" pub={pub} priv={priv} point={point} />
      <NewsList items={news} />
      <h3>Your properties</h3>
      {owned.length > 0 && openCard && <p className="muted">Tap one for its rent and prices.</p>}
      <OwnedSigns owned={owned} onOpen={openCard} />
    </section>
  );
}

type Owned = { index: number; level: number; mortgaged: boolean };

/** The player's properties as little route signs. A new one gets a SOLD stamp; a new building pops on. */
export function OwnedSigns({ owned, onOpen, open }: { owned: Owned[]; onOpen?: (square: number) => void; /** On Properties a tap opens the place's actions under the cards; this is the one that is open, if any. */ open?: number | null }) {
  const seen = useRef<Map<number, number> | null>(null);
  const [fresh, setFresh] = useState<{ bought: number[]; built: number[] }>({ bought: [], built: [] });
  const key = owned.map((o) => `${o.index}:${o.level}`).join(",");
  useEffect(() => {
    const prev = seen.current;
    const now = new Map(owned.map((o) => [o.index, o.level]));
    seen.current = now;
    if (!prev) return;
    const bought = owned.filter((o) => !prev.has(o.index)).map((o) => o.index);
    const built = owned.filter((o) => prev.has(o.index) && o.level > prev.get(o.index)!).map((o) => o.index);
    if (!bought.length && !built.length) return;
    setFresh({ bought, built });
    const t = setTimeout(() => setFresh({ bought: [], built: [] }), 1500);
    return () => clearTimeout(t);
    // `key` captures what changed in `owned`.
  }, [key]);

  if (owned.length === 0) return <p className="muted">None yet. Properties you buy show up here.</p>;
  return (
    <ul className="props">
      {owned.map((p) => {
        const color = setColor(p.index);
        return (
          <li key={p.index} className={`sign-card${p.mortgaged ? " mortgaged" : ""}${open === p.index ? " open" : ""}${fresh.bought.includes(p.index) ? " stamped" : ""}`} data-sign={p.index}>
            <div className="card-band" style={{ background: color ?? "#d9ccb6" }} aria-hidden="true" />
            <div className="card-name">{squareName(p.index)}</div>
            <SquareArt index={p.index} />
            <div className="card-tags">
              {p.level > 0 && (
                <span className={`tag houses-tag${fresh.built.includes(p.index) ? " new-house" : ""}`}>{housesText(p.level)}</span>
              )}
              {p.mortgaged && <span className="tag warn">mortgaged</span>}
            </div>
            {onOpen && (
              <button
                type="button"
                className="sign-open"
                aria-label={open === undefined ? `${squareName(p.index)} details` : squareName(p.index)}
                aria-expanded={open === undefined ? undefined : open === p.index}
                onClick={() => onOpen(p.index)}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
