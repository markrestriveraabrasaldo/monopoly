import { HostMusic, type HostMusicProps } from "./HostMusic";
import { useState } from "react";
import { KICK_AFTER_AUTO_TURNS } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";
import { Qr } from "../components/Qr";
import { moveLink } from "../lib/routes";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

export interface SessionProps extends PhoneProps {
  roomId: string;
  /** The last seat-move code the server sent to this (host) phone. */
  transfer: { seat: string; code: string; expiresAt: number } | null;
  requestTransfer: (seat: string) => void;
  origin?: string;
  /** The room's sound setting, which the host may change. It only affects the board's speakers. */
  sound?: boolean | null;
  setSound?: (on: boolean) => void;
  /** The board's music and the host's playlist. */
  music?: HostMusicProps;
}

/** Host moderation plus everyone's own session actions (leave, bankruptcy). */
/** What the host is told before closing the game for a new one. */
export const NEWGAME_BODY =
  "Everyone's phone will say the host started a new game. The board shows a new QR code, and everyone joins again from it. This game can't be continued.";

export function Session({ pub, priv, act, roomId, transfer, requestTransfer, origin = location.origin, sound = null, setSound, music }: SessionProps) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const isHost = pub.host === priv.seat;
  const turn = pub.turn;
  const current = pub.players.find((p) => p.id === turn?.player);
  const [showTransfer, setShowTransfer] = useState(false);
  const inDebt = turn?.player === priv.seat && turn.debt !== null;
  const others = pub.players.filter((p) => p.inGame && p.id !== priv.seat);

  return (
    <section className="panel" aria-label="Game options">
      {isHost && (
        <>
          <h2>Host controls</h2>
          <div className="row wrap">
            {pub.paused ? (
              <button type="button" disabled={busy} onClick={() => run({ type: "resume" })}>
                Resume game
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => run({ type: "pause" })}>
                Pause game
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (await confirm("Start a new game?", { body: NEWGAME_BODY, confirmLabel: "Start a new game" })) await run({ type: "newGame", confirmed: true });
              }}
            >
              New game
            </button>
            {setSound && sound !== null && (
              <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>
                {sound ? "Board sound on" : "Board sound off"}
              </button>
            )}
            {current && !current.connected && (
              <button type="button" disabled={busy} onClick={() => run({ type: "skipTurn" })}>
                Skip {current.nickname}'s turn
              </button>
            )}
          </div>
          {music && <HostMusic {...music} />}
          <ul className="players">
            {others.map((p) => (
              <li key={p.id}>
                <span className="pl-name">
                  {p.nickname} {!p.connected && <span className="tag warn">offline</span>}
                  {p.autoPlayedTurns > 0 && <span className="tag">{p.autoPlayedTurns} timed-out</span>}
                </span>
                <span className="pl-actions">
                  {!p.connected && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (await confirm(`Remove ${p.nickname} from the game?`, { body: "Their properties go back to the bank. This can't be undone.", confirmLabel: "Remove" }))
                          await run({ type: "remove", seat: p.id, confirmed: true });
                      }}
                    >
                      Remove
                    </button>
                  )}
                  {p.connected && p.autoPlayedTurns >= KICK_AFTER_AUTO_TURNS && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (await confirm(`Kick ${p.nickname}?`, { body: "Their properties go back to the bank. This can't be undone.", confirmLabel: "Kick" }))
                          await run({ type: "kick", seat: p.id, confirmed: true });
                      }}
                    >
                      Kick
                    </button>
                  )}
                  <button type="button" disabled={busy} onClick={() => run({ type: "handHost", seat: p.id })}>
                    Make host
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setShowTransfer(true);
                      requestTransfer(p.id);
                    }}
                  >
                    Move to new phone
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {showTransfer && transfer && (
            <div className="transfer">
              <p>Scan this with {pub.players.find((p) => p.id === transfer.seat)?.nickname}'s new phone. It works once, for 2 minutes.</p>
              <Qr text={moveLink(origin, roomId, transfer.code)} label="Seat move code" size={200} />
              <button type="button" onClick={() => setShowTransfer(false)}>
                Done
              </button>
            </div>
          )}
        </>
      )}
      <h2>You</h2>
      <div className="row wrap">
        {inDebt && (
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={async () => {
              if (await confirm("Declare bankruptcy?", { body: "Everything you own goes to who you owe. You're out of the game.", confirmLabel: "Declare bankruptcy" }))
                await run({ type: "declareBankruptcy", confirmed: true });
            }}
          >
            Declare bankruptcy
          </button>
        )}
        <button
          type="button"
          className="danger"
          disabled={busy}
          onClick={async () => {
            if (await confirm("Leave the game?", { body: "Your properties go back to the bank and you can't rejoin.", confirmLabel: "Leave" })) await run({ type: "leave", confirmed: true });
          }}
        >
          Leave game
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
