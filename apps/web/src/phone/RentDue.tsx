import { useMemo } from "react";
import { raisePlan } from "@mte/engine";
import { formatClock, useCountdown } from "../components/Countdown";
import { useConfirm } from "../components/ConfirmDialog";
import { debtHoldsTurnTimer, turnTimerRunning } from "../lib/clocks";
import { money, nameOf, raiseLines, raiseSentence, squareName } from "../lib/format";
import type { PhoneProps } from "./types";
import { HelpLink } from "../help/HelpDesk";
import { useAction } from "./useAction";
import { useBankruptcy } from "./useBankruptcy";

/** True while this player owes rent they could not afford on landing. Such rent waits for them to press Pay rent. */
export const owesRent = (pub: PhoneProps["pub"], seat: string): boolean => pub.phase === "playing" && pub.players.find((p) => p.id === seat)?.debt?.for === "rent";

/**
 * Rent the player could not afford: how much they have, how much is still missing, and Pay rent once
 * they have enough. Only this phone knows the player's cash, so no other screen can show this.
 */
/** The clock turns red in the last seconds. */
const SOON_MS = 10_000;

export function RentDue({ pub, priv, act, goTo, turnMs }: PhoneProps) {
  const { run, busy, error } = useAction(act);
  const bankrupt = useBankruptcy(run);
  const confirm = useConfirm();
  const debt = pub.players.find((p) => p.id === priv.seat)?.debt;
  // The phone's own turn clock, or, shown on its own, one that counts from now.
  const at = useMemo(() => Date.now(), [pub]);
  const myTurn = pub.turn?.player === priv.seat;
  const own = useCountdown(turnMs === undefined && myTurn ? pub.clocks.turnRemainingMs : null, at, myTurn && turnTimerRunning(pub), pub.clocks.holdMs);
  const clockMs = !myTurn || !turnTimerRunning(pub) ? null : turnMs === undefined ? own : turnMs;
  if (!debt || !owesRent(pub, priv.seat)) return null;
  const to = nameOf(pub)(debt.creditor);
  const left = priv.cash - debt.amount;
  const enough = left >= 0;
  const nothingToSell = !Object.values(pub.properties).some((p) => p.owner === priv.seat && !p.mortgaged);
  const plan = raisePlan(pub.properties, priv.seat, priv.cash, debt.amount);
  const canRaise = !enough && plan.covers && plan.steps.length > 0;
  const soon = clockMs !== null && clockMs <= SOON_MS;
  const raiseForMe = async () => {
    const art = (
      <div className="raise-plan">
        <p>The game will do this, then pay {to}:</p>
        <ul className="plan-list">
          {raiseLines(plan.steps).map((l) => (
            <li key={l.text}>
              <span>{l.text}</span>
              <b>+{money(l.gain)}</b>
            </li>
          ))}
        </ul>
        <dl className="plan-sums">
          <div>
            <dt>You'll have</dt>
            <dd>{money(plan.cashAfter)}</dd>
          </div>
          <div>
            <dt>Pay {to}</dt>
            <dd>−{money(debt.amount)}</dd>
          </div>
          <div>
            <dt>Left over</dt>
            <dd>{money(plan.cashAfter - debt.amount)}</dd>
          </div>
        </dl>
        <p className="muted">It sells buildings first, then mortgages the cheapest places. You can lift a mortgage later.</p>
      </div>
    );
    if (await confirm("Raise it for me?", { art, confirmLabel: "Do it", cancelLabel: "Back" })) await run({ type: "raiseForMe" });
  };
  return (
    <section className={`rent-due${enough ? " enough" : ""}`} aria-label="Rent to pay">
      <h3>Rent to pay</h3>
      {clockMs !== null && !enough && (
        <div className={`rent-clock${soon ? " soon" : ""}`} role="timer" aria-live={soon ? "polite" : "off"}>
          <b>{formatClock(clockMs)}</b>
          <span>{soon ? (canRaise ? raiseSentence(plan.steps, to) : "Then the game sells what it can, and you are out of the game.") : pub.turn?.extraGiven ? "Extra time to raise it, because you're short of cash." : "Time left to raise it."}</span>
        </div>
      )}
      <p className="rent-who">
        You owe {to} {money(debt.amount)} for landing on {debt.square !== undefined ? squareName(debt.square) : "their property"}.
      </p>
      <div className="rent-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${Math.min(1, priv.cash / debt.amount)})` }} />
      </div>
      <dl className="rent-sums">
        <div>
          <dt>You have</dt>
          <dd>{money(priv.cash)}</dd>
        </div>
        <div className="rent-gap">
          <dt>{enough ? "Left after paying" : "Still needed"}</dt>
          <dd>{money(Math.abs(left))}</dd>
        </div>
      </dl>
      <p role="status" className="rent-say">
        {enough
          ? `You have enough. After paying you keep ${money(left)}. Pay when you are ready.`
          : nothingToSell
            ? `You still need ${money(-left)} and have nothing left to sell or mortgage. You can offer a trade, or declare bankruptcy.`
            : `You still need ${money(-left)}. Sell buildings, mortgage or trade to raise it.`}
      </p>
      {enough ? (
        <button type="button" className="primary big" disabled={busy || pub.paused || !!pub.auction} onClick={() => run({ type: "payDebt" })}>
          Pay rent {money(debt.amount)}
        </button>
      ) : (
        (goTo || nothingToSell) && (
          <div className="rent-ways">
            {goTo && !nothingToSell && (
              <button type="button" className="primary" onClick={() => goTo("manage")}>
                Sell or mortgage
              </button>
            )}
            {goTo && (
              <button type="button" onClick={() => goTo("trade")}>
                Offer a trade
              </button>
            )}
            {nothingToSell && (
              <button type="button" className="danger" disabled={busy || pub.paused || !!pub.auction} onClick={() => void bankrupt()}>
                Declare bankruptcy
              </button>
            )}
          </div>
        )
      )}
      {canRaise && (
        <button type="button" className="rent-auto" disabled={busy || pub.paused || !!pub.auction} onClick={() => void raiseForMe()}>
          Raise it for me
        </button>
      )}
      {!enough && debtHoldsTurnTimer(pub) ? (
        <p className="muted rent-timer">No rush: the turn clock waits while you raise the money.</p>
      ) : pub.settings.turnSeconds && clockMs === null && !enough ? (
        <p className="muted rent-timer">If your turn runs out of time, the game sells what it must and pays for you.</p>
      ) : null}
      <HelpLink topic="short" />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
