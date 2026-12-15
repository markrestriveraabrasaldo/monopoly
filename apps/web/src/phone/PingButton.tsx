import type { PointAt } from "@mte/engine";
import { useEffect, useState } from "react";
import { reasonText } from "../lib/format";
import { GameButton } from "./GameButton";
import type { PhoneProps } from "./types";

/** Points at something on the board, on the player's own turn, and always says what happened. */
export function PingButton({ at, label, pub, priv, point }: { at: PointAt; label: string } & Pick<PhoneProps, "pub" | "priv" | "point">) {
  const [said, setSaid] = useState<{ text: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 3000);
    return () => clearTimeout(t);
  }, [said]);
  if (!point) return null;
  const why = pub.turn?.player !== priv.seat ? "You can ping the board on your turn." : pub.paused ? "The game is paused." : null;
  const press = async () => {
    const r = await point(at);
    setSaid(r.ok ? { text: "Look at the board!", ok: true } : { text: reasonText(r.reason), ok: false });
  };
  return (
    <div className="ping-row">
      <GameButton className="ping-btn" unavailable={why !== null} reason={why ?? ""} onPress={press} onRefused={(text) => setSaid({ text, ok: false })}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--red)" strokeWidth="2.4" />
          <circle cx="12" cy="12" r="5.6" fill="none" stroke="var(--red)" strokeWidth="2.4" />
          <circle cx="12" cy="12" r="2.4" fill="var(--red)" stroke="var(--ink)" strokeWidth="1.4" />
        </svg>
        {label}
      </GameButton>
      <p className={`ping-said${said && !said.ok ? " error" : ""}`} role="status">
        {said?.text}
      </p>
    </div>
  );
}
