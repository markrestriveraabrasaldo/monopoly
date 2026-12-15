import { TokenArt } from "../art";
import { tokenOf } from "../lib/format";

/** The big sign over the phone when its player's turn starts. It never takes a tap. */
export function TurnSign({ token, reduce }: { token: string; reduce: boolean }) {
  return (
    <>
      <div className={`turn-flash${reduce ? " still" : ""}`} aria-hidden="true" />
      <div className={`turn-sign${reduce ? " still" : ""}`} role="status">
        <TokenArt id={token} color={tokenOf(token)?.color ?? "#888"} />
        <b>It's your turn!</b>
      </div>
    </>
  );
}
