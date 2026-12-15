import { useEffect, useState } from "react";
import { startNewGame } from "../lib/newGame";

/**
 * Starts a new game on this screen. Mid-game it asks for a second tap first, so a stray press on the TV
 * can't end the game everyone is playing; after the game it goes straight away.
 */
export function NewGameButton({ confirmFirst, className, label = "New game", onLeave }: { confirmFirst: boolean; className?: string; label?: string; onLeave?: () => void }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  const press = async () => {
    if (confirmFirst && !armed) return setArmed(true);
    setBusy(true);
    setError(null);
    try {
      // Tell the phones first, so nobody keeps playing a game the board has left.
      onLeave?.();
      await startNewGame();
    } catch {
      setError("Couldn't start a new game. Check the connection and try again.");
    } finally {
      setBusy(false);
      setArmed(false);
    }
  };
  return (
    <>
      <button type="button" className={[className, armed ? "armed" : ""].filter(Boolean).join(" ") || undefined} disabled={busy} onClick={press}>
        {armed ? "Tap again: leave this game" : label}
      </button>
      {armed && (
        <span className="new-game-note" role="status">
          This screen leaves the current game. Everyone joins the new one with its QR code.
        </span>
      )}
      {error && (
        <span className="error" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
