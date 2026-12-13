import { manilaContent as C, isOwnable } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";
import { money, nameOf, setColor, squareName } from "../lib/format";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

/** Own cash, properties, held cards and the turn actions. */
export function Hand({ pub, priv, act }: PhoneProps) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const me = pub.players.find((p) => p.id === priv.seat);
  const turn = pub.turn;
  const myTurn = turn?.player === priv.seat && pub.phase === "playing";
  const blocked = !myTurn || pub.paused || busy;
  const name = nameOf(pub);
  const owned = Object.entries(pub.properties)
    .filter(([, p]) => p.owner === priv.seat)
    .map(([i, p]) => ({ index: Number(i), ...p }));

  const buy = async () => {
    const sq = turn?.pendingBuy;
    if (sq == null) return;
    const s = C.squares[sq];
    const price = isOwnable(s) ? s.price : 0;
    if (await confirm(`Buy ${squareName(sq)} for ${money(price)}?`, { confirmLabel: "Buy" })) await run({ type: "buy", confirmed: true });
  };

  return (
    <section className="panel hand" aria-label="Your hand">
      <div className="cash" aria-label="Your cash">
        {money(priv.cash)}
      </div>
      {me?.detained && <p className="notice">You are in {squareName(9)}.</p>}
      <p className="turn-line">{myTurn ? "It's your turn." : turn ? `${name(turn.player)}'s turn` : ""}</p>
      {turn?.debt && myTurn && (
        <p className="notice" role="status">
          You owe {money(turn.debt.amount)} to {name(turn.debt.creditor)}. Sell buildings, mortgage or trade to raise it, or declare
          bankruptcy.
        </p>
      )}
      <div className="actions">
        <button type="button" className="primary big" disabled={blocked || !turn?.rollOwed || turn.pendingBuy !== null || turn.debt !== null} onClick={() => run({ type: "roll" })}>
          Roll dice
        </button>
        {myTurn && turn?.pendingBuy != null && (
          <>
            <button type="button" className="primary" disabled={blocked} onClick={buy}>
              Buy {squareName(turn.pendingBuy)}
            </button>
            <button type="button" disabled={blocked} onClick={() => run({ type: "decline" })}>
              Don't buy
            </button>
          </>
        )}
        {myTurn && me?.detained && !turn?.rolled && (
          <>
            <button type="button" disabled={blocked} onClick={() => run({ type: "payRelease" })}>
              Pay {money(C.releaseFee)} to get out
            </button>
            {priv.releaseCards.length > 0 && (
              <button type="button" disabled={blocked} onClick={() => run({ type: "useReleaseCard" })}>
                Use release card
              </button>
            )}
          </>
        )}
        <button
          type="button"
          disabled={blocked || !turn?.rolled || turn.rollOwed || turn.pendingBuy !== null || turn.debt !== null}
          onClick={() => run({ type: "endTurn" })}
        >
          End turn
        </button>
      </div>
      {turn?.lastDice && (
        <p className="dice" aria-label="Last roll">
          🎲 {turn.lastDice[0]} + {turn.lastDice[1]}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <h3>Your properties</h3>
      {owned.length === 0 ? (
        <p className="muted">None yet.</p>
      ) : (
        <ul className="props">
          {owned.map((p) => (
            <li key={p.index}>
              <span className="swatch" style={{ background: setColor(p.index) ?? "#888" }} />
              {squareName(p.index)}
              {p.level > 0 && <span className="tag">{p.level === 5 ? "tower" : `${p.level} house${p.level > 1 ? "s" : ""}`}</span>}
              {p.mortgaged && <span className="tag warn">mortgaged</span>}
            </li>
          ))}
        </ul>
      )}
      {priv.releaseCards.length > 0 && (
        <>
          <h3>Cards you hold</h3>
          <ul>
            {priv.releaseCards.map((c) => (
              <li key={c.id}>{c.text}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
