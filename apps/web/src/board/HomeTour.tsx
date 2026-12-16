import { TUTORIAL_CHAPTER_STEPS, TUTORIAL_DEFAULT, type TutorialLang, type TutorialState } from "@mte/engine";
import { useEffect, useState } from "react";
import { TutorialBoard } from "./Tutorial";

/** The guided tour played from the start page: no room and no host, so its buttons are on this screen. */
export function HomeTour({ lang, onClose }: { lang: TutorialLang; onClose: () => void }) {
  const [t, setT] = useState<TutorialState>({ ...TUTORIAL_DEFAULT, playing: true, lang, langChosen: true });
  const last = TUTORIAL_CHAPTER_STEPS.length - 1;
  const go = (chapter: number, step = 0) => (chapter > last ? onClose() : setT((s) => ({ ...s, chapter, step, paused: false })));
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);
  return (
    <TutorialBoard
      t={t}
      sound
      pausedNote={lang === "tl" ? "Naka-pause muna ang tutorial." : "The tutorial is paused."}
      onStep={(n) => go(n.chapter, n.step)}
      controls={
        <span className="tour-buttons" role="group" aria-label="Tutorial">
          <button type="button" disabled={t.chapter === 0} onClick={() => go(t.chapter - 1)}>
            Back
          </button>
          <button type="button" data-first onClick={() => setT((s) => ({ ...s, paused: !s.paused }))}>
            {t.paused ? "Resume" : "Pause"}
          </button>
          <button type="button" onClick={() => go(t.chapter + 1)}>
            {t.chapter === last ? "Finish" : "Next part"}
          </button>
          <button type="button" className="primary" onClick={onClose}>
            Close
          </button>
        </span>
      }
    />
  );
}
