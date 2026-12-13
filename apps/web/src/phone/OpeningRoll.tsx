import { useEffect, useState } from "react";
import { useConfirm } from "../components/ConfirmDialog";
import { Die } from "../components/Die";
import { nameOf } from "../lib/format";
import { useReducedMotion } from "../lib/useReducedMotion";
import { DICE_REVEAL_MS } from "./Hand";
import { NEWGAME_BODY } from "./Session";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

/** How long the host waits on players who haven't rolled before being offered a choice. */
export const HOST_CHOICE_AFTER_MS = 15_000;

/** The phone while everyone rolls for the first turn: nothing but two big dice, a Roll button and one line of help. */
export function OpeningRoll({ pub, priv, act }: PhoneProps) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const reduce = useReducedMotion();
  const o = pub.opening!;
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
      {pub.host === seat && waitingOthers.length > 0 && hostChoice && (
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
