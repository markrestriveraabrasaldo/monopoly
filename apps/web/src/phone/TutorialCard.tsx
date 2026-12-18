import type { ClientMessage, TutorialLang, TutorialState } from "@mte/engine";
import { useState } from "react";
import { CHAPTERS } from "../tutorial/script";
import { PHONE_TABS } from "./tabs";

type Send = (m: ClientMessage) => void;

const nowPlaying = (t: TutorialState) => `${t.paused ? "Paused at" : "Now playing"} chapter ${t.chapter + 1} of ${CHAPTERS.length}: ${CHAPTERS[t.chapter]?.title.en ?? ""}`;

/** During the phone chapter, every phone lights the tab the narrator is talking about. */
function LitTabs({ t }: { t: TutorialState }) {
  const target = t.playing ? CHAPTERS[t.chapter]?.steps[t.step]?.target : undefined;
  const tab = target?.kind === "phone" ? target.tab : undefined;
  if (tab === undefined) return null;
  return (
    <nav className="tabs tutorial-tabs" aria-label="Phone sections in the tutorial">
      {PHONE_TABS.map(([id, label]) => (
        <span key={id} className={`tutorial-tab${tab === id ? " lit" : ""}`} data-tab={id} aria-current={tab === id ? "true" : undefined}>
          {label}
        </span>
      ))}
    </nav>
  );
}

/**
 * The host's tutorial box, right above Start game: an offer for new players, then the language, then the
 * remote while it plays. The language is asked first, so nobody starts the tour in one they did not pick.
 */
export function TutorialBox({ t, send, offline = false }: { t: TutorialState; send: Send; /** The phone is reconnecting: presses wait until it is back. */ offline?: boolean }) {
  const [picking, setPicking] = useState(false);
  const start = (lang: TutorialLang) => {
    send({ t: "tutorialLang", lang });
    send({ t: "tutorial", cmd: "start" });
    setPicking(false);
  };
  const cmd = (c: Extract<ClientMessage, { t: "tutorial" }>["cmd"]) => send({ t: "tutorial", cmd: c });
  if (t.playing)
    return (
      <div className="tutorial-box" role="group" aria-label="Tutorial">
        <p className="tutorial-box-title" role="status">
          {nowPlaying(t)}
        </p>
        <LitTabs t={t} />
        {offline && (
          <p className="setting-hint" role="status">
            Your phone is connecting again. What you press now is sent when it's back.
          </p>
        )}
        <div className="tutorial-controls">
          <button type="button" onClick={() => cmd("prev")} aria-label="Previous chapter">
            Previous
          </button>
          <button type="button" className="primary" onClick={() => cmd(t.paused ? "resume" : "pause")}>
            {t.paused ? "Resume" : "Pause"}
          </button>
          <button type="button" onClick={() => cmd("next")} aria-label="Next chapter">
            Next
          </button>
          <button type="button" onClick={() => cmd("stop")}>
            Stop
          </button>
        </div>
      </div>
    );
  if (picking)
    return (
      <div className="tutorial-box" role="group" aria-label="Tutorial language">
        <p className="tutorial-box-title">Which language should the tutorial use?</p>
        <div className="tutorial-controls">
          <button type="button" className="primary" onClick={() => start("tl")}>
            Taglish
          </button>
          <button type="button" className="primary" onClick={() => start("en")}>
            English
          </button>
          <button type="button" className="wide" onClick={() => setPicking(false)}>
            Cancel
          </button>
        </div>
      </div>
    );
  return (
    <div className="tutorial-box offer" role="group" aria-label="Tutorial">
      <p>
        <b>New players?</b> Watch the 5-minute tutorial on the TV first.
      </p>
      <button type="button" onClick={() => setPicking(true)}>
        Play tutorial
      </button>
    </div>
  );
}

/** Below the lobby: the host's tutorial settings. Everyone else sees which chapter is playing. */
export function TutorialCard({ t, isHost, send }: { t: TutorialState; isHost: boolean; send: Send }) {
  if (isHost)
    return (
      <section className="panel tutorial-card" aria-label="Tutorial settings">
        <h2>Tutorial settings</h2>
        <div className="settings">
          <label>
            Language
            <select value={t.lang} onChange={(e) => send({ t: "tutorialLang", lang: e.target.value === "tl" ? "tl" : "en" })}>
              <option value="en">English</option>
              <option value="tl">Taglish</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={t.tips} onChange={(e) => send({ t: "tutorialTips", on: e.target.checked })} />
            Short tips during the game
          </label>
        </div>
      </section>
    );
  return (
    <section className="panel tutorial-card" aria-label="Tutorial">
      <h2>Tutorial</h2>
      {t.playing ? (
        <p className="tutorial-now" role="status">
          {nowPlaying(t)}
        </p>
      ) : (
        <p className="muted">A guided tour on the TV, about 5 minutes long, with a voice, for anyone new to the game.</p>
      )}
      <LitTabs t={t} />
      <p className="muted">The host controls the tutorial.</p>
    </section>
  );
}
