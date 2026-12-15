import type { ClientMessage, TutorialState } from "@mte/engine";
import { CHAPTERS } from "../tutorial/script";
import { PHONE_TABS } from "./tabs";

type Send = (m: ClientMessage) => void;

/**
 * The tutorial in the lobby, on a phone. The host gets the controls; everyone else sees which chapter is
 * playing. During the phone chapter, every phone lights the tab the narrator is talking about.
 */
export function TutorialCard({ t, isHost, send }: { t: TutorialState; isHost: boolean; send: Send }) {
  const chapter = t.playing ? CHAPTERS[t.chapter] : null;
  const line = chapter?.steps[t.step];
  const tab = line?.target.kind === "phone" ? line.target.tab : undefined;
  const cmd = (c: Extract<ClientMessage, { t: "tutorial" }>["cmd"]) => send({ t: "tutorial", cmd: c });
  return (
    <section className="panel tutorial-card" aria-label="Tutorial">
      <h2>Tutorial</h2>
      {chapter ? (
        <p className="tutorial-now" role="status">
          {t.paused ? "Paused at" : "Now playing"} chapter {t.chapter + 1} of {CHAPTERS.length}: {chapter.title.en}
        </p>
      ) : (
        <p className="muted">A guided tour on the TV, 4 to 5 minutes long, with a voice, for anyone new to the game.</p>
      )}
      {tab !== undefined && (
        <nav className="tabs tutorial-tabs" aria-label="Phone sections in the tutorial">
          {PHONE_TABS.map(([id, label]) => (
            <span key={id} className={`tutorial-tab${tab === id ? " lit" : ""}`} data-tab={id} aria-current={tab === id ? "true" : undefined}>
              {label}
            </span>
          ))}
        </nav>
      )}
      {isHost ? (
        <>
          <div className="row tutorial-controls">
            {!t.playing ? (
              <button type="button" className="primary wide" onClick={() => cmd("start")}>
                Play tutorial
              </button>
            ) : (
              <>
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
              </>
            )}
          </div>
          <div className="settings">
            <label>
              Language
              <select value={t.lang} onChange={(e) => send({ t: "tutorialLang", lang: e.target.value === "tl" ? "tl" : "en" })}>
                <option value="en">English</option>
                <option value="tl">Tagalog (pormal)</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={t.tips} onChange={(e) => send({ t: "tutorialTips", on: e.target.checked })} />
              Short tips during the game
            </label>
          </div>
        </>
      ) : (
        <p className="muted">The host controls the tutorial.</p>
      )}
    </section>
  );
}
