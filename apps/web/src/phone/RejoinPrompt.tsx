import type { PublicView } from "@mte/engine";
import type { RejoinRequest } from "../lib/useRoom";

/** On the host's phone: one rejoin request at a time, with Allow and Deny. */
export function RejoinPrompt({ pub, requests, answer }: { pub: PublicView; requests: RejoinRequest[]; answer: (requestId: string, allow: boolean) => void }) {
  const req = requests[0];
  if (!req) return null;
  const name = pub.players.find((p) => p.id === req.seat)?.nickname ?? "A player";
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rejoin-title">
        <h2 id="rejoin-title">{name} wants to rejoin</h2>
        <p>A phone scanned the board's code and says it's {name}. Allow it only if that's really them. Their old phone will stop working.</p>
        <div className="row">
          <button type="button" onClick={() => answer(req.requestId, false)}>
            Deny
          </button>
          <button type="button" className="primary" onClick={() => answer(req.requestId, true)}>
            Allow
          </button>
        </div>
      </div>
    </div>
  );
}
