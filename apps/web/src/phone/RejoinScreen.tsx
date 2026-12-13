import { manilaContent as C, type SeatId } from "@mte/engine";
import { reasonText, tokenOf } from "../lib/format";

const REJOIN_TEXT: Record<string, string> = {
  rejoin_denied: "The host didn't let you in. Ask them, then try again.",
  rejoin_expired: "The host didn't answer in time. Try again.",
  player_connected: "That player is connected right now, so their seat can't be taken.",
};

/** Shown on a join-link phone after the game has started: pick your own name to ask the host to let you back in. */
export function RejoinScreen({
  options,
  pending,
  error,
  onPick,
}: {
  options: { seat: SeatId; nickname: string; token: string }[];
  pending: { seat: SeatId } | null;
  error: string | null;
  onPick: (seat: SeatId) => void;
}) {
  const pendingName = pending ? options.find((o) => o.seat === pending.seat)?.nickname : null;
  return (
    <section className="panel rejoin" aria-label="Rejoin the game">
      <h1>{C.title}</h1>
      <p>This game has already started.</p>
      {pending ? (
        <>
          <p className="notice" role="status">
            Waiting for the host to let you back in{pendingName ? ` as ${pendingName}` : ""}…
          </p>
          <button type="button" onClick={() => onPick(pending.seat)}>
            Ask again
          </button>
        </>
      ) : options.length === 0 ? (
        <p className="muted">Everyone in the game is connected, so there's no seat to rejoin.</p>
      ) : (
        <>
          <p>Were you playing and lost your connection? Tap your name. The host will be asked to let you back in.</p>
          <div className="row wrap">
            {options.map((o) => (
              <button key={o.seat} type="button" className="token-pick" style={{ borderColor: tokenOf(o.token)?.color }} onClick={() => onPick(o.seat)}>
                <span className="dot" style={{ background: tokenOf(o.token)?.color }} />
                I'm {o.nickname}
              </button>
            ))}
          </div>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {REJOIN_TEXT[error] ?? reasonText(error)}
        </p>
      )}
    </section>
  );
}
