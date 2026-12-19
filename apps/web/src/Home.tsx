import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { manilaContent as C, NORMAL_LEVEL, type TutorialLang } from "@mte/engine";
import { DISTRICT_LANDMARKS, Drawn, Landmark, TokenArt } from "./art";
import { boardTv, crown, scanPhone } from "./art/moments";
import { TitleSign } from "./board/TitleSign";
import { LobbyFlags } from "./board/Moments";
import { FullscreenButton } from "./components/FullscreenButton";
import { listNames, money } from "./lib/format";
import { lastChampion, lastGame } from "./lib/lastGame";
import { boardHash, go } from "./lib/routes";
import { isTv } from "./lib/screenInfo";
import { boardStore } from "./lib/storage";
import { startNewGame } from "./lib/newGame";
import { Opening } from "./components/Opening";
import { sharedAudio } from "./sound/audio";
import { sharedMusic } from "./sound/music";

// The game itself is fetched once the menu is on the screen, so a slow TV shows the start page at once.
const Preview = lazy(() => import("./HomePreview"));
const HomeTour = lazy(() => import("./board/HomeTour").then((m) => ({ default: m.HomeTour })));

const MUSIC_KEY = "mte:home-music";

const STEPS = [
  { art: boardTv, title: "Open it on a TV", text: "A laptop works too. The big screen is the game board." },
  { art: scanPhone, title: "Scan to join", text: "Your phone holds your cash, your places and your dice." },
  { art: crown, title: "Buy and trade", text: "Collect rent from your friends and become the richest tycoon." },
];
/** On a TV the game is already open on the big screen, so its first card saves the typing next time. */
const SAVE_STEP = { art: boardTv, title: "Save this page", text: "Bookmark it in the TV browser's menu, so you never type the address again." };
/** The street along the bottom: these landmarks, with these vehicles driving past. */
const STREET = ["tondo", "quiapo", "binondo", "intramuros", "ermita", "malate", "cubao", "rockwell", "ortigas", "bgc"];
const TRAFFIC = ["jeepney", "tricycle", "kalesa", "bus", "taxi"];

/** Manila in one picture. Decoration only: the traffic is one strip the screen slides along, which is light even for a weak TV. */
function Street() {
  const traffic = C.tokens.filter((t) => TRAFFIC.includes(t.id));
  return (
    <div className="home-street" aria-hidden="true">
      <div className="home-skyline">
        {STREET.map((key) => (
          <Landmark key={key} index={Number(Object.keys(DISTRICT_LANDMARKS).find((i) => DISTRICT_LANDMARKS[Number(i)] === key))} />
        ))}
      </div>
      <div className="home-road">
        {/* Twice, so the strip can start over without a gap. */}
        <div className="home-traffic">
          {[...traffic, ...traffic].map((t, i) => (
            <TokenArt key={i} id={t.id} color={t.color} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Opened on the shared screen: creates a room and turns this browser into its board. */
export function Home() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last] = useState(() => lastGame());
  const [champion] = useState(lastChampion);
  const [tour, setTour] = useState<TutorialLang | "choose" | null>(null);
  const closeTour = useCallback(() => setTour(null), []);
  // Music on the start page: on unless this screen turned it off. Browsers wait for a first tap to play sound.
  const [music, setMusic] = useState(() => {
    try {
      return localStorage.getItem(MUSIC_KEY) !== "0";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    sharedMusic().setLevel(NORMAL_LEVEL);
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
    document.addEventListener("keydown", unlock);
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
    };
  }, []);
  // The menu is drawn first; the picture beside it follows.
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setPainted(true), 50);
    return () => clearTimeout(id);
  }, []);
  const choosing = tour === "choose";
  useEffect(() => {
    if (!choosing) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setTour(null);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [choosing]);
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
  const resume = () => {
    const keys = last && boardStore.get(last.roomId);
    if (keys) go(boardHash(last.roomId, keys.boardSecret, keys.joinSecret));
  };
  // From the press until the board takes over, the screen says what it is doing.
  if (busy) return <Opening step={0} />;
  if (tour === "en" || tour === "tl") return (
    <Suspense fallback={null}>
      <HomeTour lang={tour} onClose={closeTour} />
    </Suspense>
  );
  return (
    <main className="home">
      <LobbyFlags />
      <div className="home-corner">
        <button type="button" className="home-music" aria-pressed={music} onClick={() => setMusic(!music)}>
          {music ? "Music on" : "Music off"}
        </button>
        <FullscreenButton className="home-fullscreen" />
      </div>
      <section className="home-intro">
        <TitleSign />
        {champion ? (
          <p className="home-champion">
            <Drawn d={crown} />
            <span>
              Last champion: <b>{listNames(champion.names)}</b>
              {champion.worth !== null && `, worth ${money(champion.worth)}`}
            </span>
          </p>
        ) : (
          <p className="home-hello">A property-trading game around Manila, for 2 to 6 players in one room</p>
        )}
        <div className="home-menu">
          <button type="button" className="primary big" disabled={busy} onClick={create}>
            Start a new game
          </button>
          {last && (
            <button type="button" className="big" onClick={resume}>
              Continue last game
              <small>{last.names.length > 3 ? `${last.names.slice(0, 2).join(", ")} and ${last.names.length - 2} more` : listNames(last.names)}</small>
            </button>
          )}
          {tour === "choose" ? (
            <div className="home-lang" role="group" aria-label="Tutorial language">
              <button type="button" data-first autoFocus onClick={() => setTour("tl")}>
                Taglish
              </button>
              <button type="button" onClick={() => setTour("en")}>
                English
              </button>
              <button type="button" className="home-lang-cancel" onClick={() => setTour(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" className="home-watch" onClick={() => setTour("choose")}>
              Watch how to play
            </button>
          )}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <ol className="home-steps" aria-label="How to play">
          {(isTv(navigator.userAgent) ? [SAVE_STEP, ...STEPS.slice(1)] : STEPS).map((s, i) => (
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
      </section>
      <Suspense fallback={null}>{painted && <Preview />}</Suspense>
      <Street />
    </main>
  );
}
