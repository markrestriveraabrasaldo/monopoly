import { useEffect, useState } from "react";
import { manilaContent as C } from "@mte/engine";
import { DISTRICT_LANDMARKS, Drawn, Landmark, TokenArt } from "./art";
import { boardTv, crown, scanPhone } from "./art/moments";
import { TitleSign } from "./board/BoardApp";
import { LobbyFlags } from "./board/Moments";
import { FullscreenButton } from "./components/FullscreenButton";
import { startNewGame } from "./lib/newGame";
import { sharedAudio } from "./sound/audio";
import { sharedMusic } from "./sound/music";

const MUSIC_KEY = "mte:home-music";

const STEPS = [
  { art: boardTv, title: "Open it on a TV", text: "A laptop works too. The big screen is the game board." },
  { art: scanPhone, title: "Scan to join", text: "Your phone holds your cash, your places and your dice." },
  { art: crown, title: "Buy, trade, earn", text: "Collect rent from your friends and become the richest tycoon." },
];
/** The street along the bottom: these landmarks, with these vehicles driving past. */
const STREET = ["tondo", "quiapo", "binondo", "intramuros", "ermita", "malate", "cubao", "rockwell", "ortigas", "bgc"];
const TRAFFIC = ["jeepney", "tricycle", "kalesa", "bus", "taxi"];

/** Manila in one picture. Decoration only, and it stays still so it costs a TV nothing. */
function Street() {
  return (
    <div className="home-street" aria-hidden="true">
      <div className="home-skyline">
        {STREET.map((key) => (
          <Landmark key={key} index={Number(Object.keys(DISTRICT_LANDMARKS).find((i) => DISTRICT_LANDMARKS[Number(i)] === key))} />
        ))}
      </div>
      <div className="home-road">
        {C.tokens
          .filter((t) => TRAFFIC.includes(t.id))
          .map((t) => (
            <TokenArt key={t.id} id={t.id} color={t.color} />
          ))}
      </div>
    </div>
  );
}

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
      <LobbyFlags />
      <button type="button" className="home-music" aria-pressed={music} onClick={() => setMusic(!music)}>
        {music ? "Music on" : "Music off"}
      </button>
      <FullscreenButton className="lobby-fullscreen" />
      <TitleSign />
      <p className="home-hello">A property-trading game around Manila, for 2 to 8 players in one room</p>
      <button type="button" className="primary big home-start" disabled={busy} onClick={create}>
        Start a new game on this screen
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <ol className="home-steps" aria-label="How to play">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <Drawn d={s.art} />
            <div>
              <b>
                {i + 1}. {s.title}
              </b>
              <span>{s.text}</span>
            </div>
          </li>
        ))}
      </ol>
      <Street />
    </main>
  );
}
