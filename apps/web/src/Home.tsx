import { useState } from "react";
import { manilaContent as C } from "@mte/engine";
import { startNewGame } from "./lib/newGame";

/** Opened on the shared screen: creates a room and turns this browser into its board. */
export function Home() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      await startNewGame();
    } catch {
      setError("Couldn't create a room. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="home">
      <h1>{C.title}</h1>
      <p>A property-trading game around Manila for 2 to 8 players in one room. Open this page on a TV or laptop, then everyone joins with their phone.</p>
      <button type="button" className="primary big" disabled={busy} onClick={create}>
        Start a new game on this screen
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
