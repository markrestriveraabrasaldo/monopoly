import { money, nameOf, squareName } from "../lib/format";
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
export function RentDue({ pub, priv, act, goTo }: PhoneProps) {
  const { run, busy, error } = useAction(act);
  const bankrupt = useBankruptcy(run);
  const debt = pub.players.find((p) => p.id === priv.seat)?.debt;
  if (!debt || !owesRent(pub, priv.seat)) return null;
  const to = nameOf(pub)(debt.creditor);
  const left = priv.cash - debt.amount;
  const enough = left >= 0;
  const nothingToSell = !Object.values(pub.properties).some((p) => p.owner === priv.seat && !p.mortgaged);
  return (
    <section className={`rent-due${enough ? " enough" : ""}`} aria-label="Rent to pay">
      <h3>Rent to pay</h3>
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
      {pub.settings.turnSeconds ? <p className="muted rent-timer">If your turn runs out of time, the game sells what it must and pays for you.</p> : null}
      <HelpLink topic="short" />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
