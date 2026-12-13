import { useEffect, useRef, useState } from "react";
import type { PublicView } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";
import { Die } from "../components/Die";
import { ordinal, openingOrder } from "../lib/explain";
import { nameOf } from "../lib/format";
import { useReducedMotion } from "../lib/useReducedMotion";
import { DICE_REVEAL_MS } from "./Hand";
import { NEWGAME_BODY } from "./Session";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

/** How long the host waits on players who haven't rolled before being offered a choice. */
export const HOST_CHOICE_AFTER_MS = 15_000;

/** The phone while everyone rolls for the first turn: nothing but two big dice, a Roll button and one line of help. */
/** How long the turn order stays up before the game screen, unless the player taps Let's play. */
export const ORDER_SCREEN_MS = 8_000;

export function OpeningRoll({ pub, priv, act, onDone }: PhoneProps & { onDone?: () => void }) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const reduce = useReducedMotion();
  // Once the order is settled the server no longer sends the opening; keep the last one to finish this screen.
  const lastOpening = useRef<NonNullable<PublicView["opening"]>>(pub.opening ?? { groups: [], round: 1, waiting: [] });
  if (pub.opening) lastOpening.current = pub.opening;
  const o = pub.opening ?? { ...lastOpening.current, waiting: [] };
  const settled = !pub.opening;
  const seat = priv.seat;
  const mine = (pub.openingRolls ?? []).filter((r) => r.player === seat);
  const last = mine[mine.length - 1];
  const myTurnToRoll = o.waiting.includes(seat);
  const tied = o.round > 1 && o.groups.some((g) => g.length > 1 && g.includes(seat));
  const name = nameOf(pub);

  // The host gets a choice only after the others have had a fair while to roll; nothing happens on its own.
  const waitingKey = `${o.round}:${o.waiting.join(",")}`;
  const [choiceFor, setChoiceFor] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setChoiceFor(waitingKey), HOST_CHOICE_AFTER_MS);
    return () => clearTimeout(t);
  }, [waitingKey]);
  const hostChoice = choiceFor === waitingKey;

  const [rolling, setRolling] = useState(false);
  const [faces, setFaces] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    if (!rolling) return;
    const t = setInterval(() => setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 90);
    return () => clearInterval(t);
  }, [rolling]);

  const roll = async () => {
    if (!myTurnToRoll || busy || rolling) return;
    const started = Date.now();
    if (!reduce) setRolling(true);
    const ok = await run({ type: "roll" });
    if (ok && !reduce) {
      const wait = DICE_REVEAL_MS - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
    setRolling(false);
  };

  if (settled && !rolling) return <TurnOrder pub={pub} seat={seat} onDone={onDone} />;

  // Before this round's roll, a tied player sees blank dice again.
  const shown: [number, number] = rolling ? faces : last && !myTurnToRoll ? last.dice : [0, 0];
  // Keep the total hidden until the dice land.
  const help = rolling
    ? "Rolling…"
    : pub.paused
      ? "The host paused the game."
    : myTurnToRoll
      ? tied
        ? "You tied! Roll again to settle who goes first."
        : "Roll to see who goes first. Highest roll starts."
      : last
        ? `You rolled ${last.dice[0] + last.dice[1]}. Waiting for ${o.waiting.length ? o.waiting.map((id) => name(id)).join(", ") : "the others"}…`
        : "Waiting for the tied players to roll again…";

  const waitingOthers = o.waiting.filter((id) => id !== seat);
  return (
    <section className="opening-phone" aria-label="Roll for the first turn">
      <button
        type="button"
        className={`opening-dice-big${rolling ? " tumbling" : ""}${myTurnToRoll ? " ready" : ""}`}
        onClick={roll}
        aria-label={myTurnToRoll ? "Roll the dice" : `Your roll: ${shown[0]} and ${shown[1]}`}
        aria-disabled={!myTurnToRoll || undefined}
      >
        <Die n={shown[0]} className="die big-die" label={null} />
        <Die n={shown[1]} className="die big-die" label={null} />
      </button>
      {myTurnToRoll && (
        <button type="button" className="primary big opening-roll-btn" onClick={roll} disabled={busy || rolling}>
          {rolling ? "Rolling…" : tied ? "Roll again" : "Roll"}
        </button>
      )}
      <p className="opening-help" role="status">
        {help}
      </p>
      {error && <p className="error">{error}</p>}
      {!settled && pub.host === seat && waitingOthers.length > 0 && hostChoice && (
        <div className="host-choice" role="group" aria-label="Host choice">
          <p>
            {waitingOthers.map((id) => name(id)).join(", ")} {waitingOthers.length > 1 ? "haven't" : "hasn't"} rolled yet. You can roll for them and carry on, or start a new game.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (await confirm(`Roll for ${waitingOthers.map((id) => name(id)).join(", ")} and carry on?`, { confirmLabel: "Roll for them" }))
                await run({ type: "rollForRest", confirmed: true });
            }}
          >
            Roll for them and continue
          </button>
          <button
            type="button"
            onClick={async () => {
              if (await confirm("Start a new game?", { body: NEWGAME_BODY, confirmLabel: "Start a new game" })) await run({ type: "newGame", confirmed: true });
            }}
          >
            Start a new game
          </button>
        </div>
      )}
    </section>
  );
}

/** After everyone has rolled: where each player goes, biggest for this player, then on to the game. */
function TurnOrder({ pub, seat, onDone }: { pub: PublicView; seat: string; onDone?: () => void }) {
  const name = nameOf(pub);
  const rows = openingOrder(pub);
  const mine = rows.find((r) => r.player === seat);
  // The parent re-renders often (clocks), so hold the latest callback in a ref and start the timer once.
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current?.(), ORDER_SCREEN_MS);
    return () => clearTimeout(t);
  }, []);
  const first = pub.order[0];
  return (
    <section className="opening-phone turn-order" aria-label="Turn order">
      <h2 className="turn-order-me">{mine?.place ? (mine.place === 1 ? "You go first!" : `You go ${ordinal(mine.place)}`) : "Turn order"}</h2>
      <ol className="turn-order-list">
        {rows.map((r) => (
          <li key={r.player} className={r.player === seat ? "me" : undefined}>
            <span className="turn-order-place">{r.place ? ordinal(r.place) : ""}</span>
            <span className="turn-order-name">{r.player === seat ? "You" : name(r.player)}</span>
            <span className="turn-order-roll">
              rolled {r.total}
              {r.reRolls.length ? `, re-rolled ${r.reRolls.join(", ")}` : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="opening-help">{first === seat ? "Highest roll starts, so it's your turn first." : `Highest roll starts, so ${name(first ?? null)} goes first.`}</p>
      <button type="button" className="primary big opening-roll-btn" onClick={() => onDone?.()}>
        Let's play
      </button>
    </section>
  );
}
