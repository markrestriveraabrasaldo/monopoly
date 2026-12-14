import { useEffect, useState } from "react";
import { manilaContent as C } from "@mte/engine";
import { startNewGame } from "./lib/newGame";
import { sharedAudio } from "./sound/audio";
import { sharedMusic } from "./sound/music";

const MUSIC_KEY = "mte:home-music";

/** Opened on the shared screen: creates a room and turns this browser into its board. */
export function Home() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Music on the start page: on unless this screen turned it off. Browsers wait for a first tap to play sound.
  const [music, setMusic] = useState(() => {
    try {
      return localStorage.getItem(MUSIC_KEY) !== "0";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    sharedMusic().set(music);
    try {
      localStorage.setItem(MUSIC_KEY, music ? "1" : "0");
    } catch {
      // Private mode: the choice lasts for this visit.
    }
  }, [music]);
  useEffect(() => {
    const unlock = () => void sharedAudio()?.resume().catch(() => {});
    document.addEventListener("pointerdown", unlock);
    return () => document.removeEventListener("pointerdown", unlock);
  }, []);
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
      <button type="button" className="home-music" aria-pressed={music} onClick={() => setMusic(!music)}>
        {music ? "Music on" : "Music off"}
      </button>
    </main>
  );
}
