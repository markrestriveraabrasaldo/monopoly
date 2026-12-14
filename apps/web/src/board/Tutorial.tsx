import { TUTORIAL_CHAPTER_STEPS, type TutorialState } from "@mte/engine";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Die } from "../components/Die";
import { PHONE_TABS } from "../phone/tabs";
import { CHAPTERS, type Lang, type Line, type Target } from "../tutorial/script";
import { DEMO_HISTORY, demoView } from "../tutorial/demo";
import { Narrator, type VoiceStatus } from "../tutorial/narrator";
import { Board } from "./Board";
import { SideHeader } from "./BoardApp";
import { History } from "./History";
import { PlayerList } from "./PlayerList";

/** The step after this one: the next line, the next chapter's first line, or past the end (the tour is over). */
export function nextStep(chapter: number, step: number): { chapter: number; step: number } {
  return step + 1 < (TUTORIAL_CHAPTER_STEPS[chapter] ?? 0) ? { chapter, step: step + 1 } : { chapter: chapter + 1, step: 0 };
}

export function currentLine(t: TutorialState): Line | null {
  return t.playing ? (CHAPTERS[t.chapter]?.steps[t.step] ?? null) : null;
}

let shared: Narrator | null = null;
const sharedNarrator = () => (shared ??= new Narrator());

/**
 * Plays the room's current tutorial line and tells the room when it has finished. Restarts the line when the
 * step or the language changes; pauses and resumes in place.
 */
export function useNarration(t: TutorialState, sound: boolean, onStep: (next: { chapter: number; step: number }) => void, narrator: Narrator = sharedNarrator()) {
  const [status, setStatus] = useState<VoiceStatus | null>(null);
  const step = useRef(onStep);
  step.current = onStep;
  useEffect(() => narrator.status(setStatus), [narrator]);
  const line = currentLine(t);
  const id = line?.id ?? null;
  const text = line ? line[t.lang] : "";
  const { chapter, step: at, lang } = t;
  useEffect(() => {
    if (!id) {
      narrator.stop();
      setStatus(null);
      return;
    }
    narrator.play({ lang, id, text }, sound, () => step.current(nextStep(chapter, at)));
    return () => narrator.stop();
  }, [narrator, id, text, lang, sound, chapter, at]);
  useEffect(() => {
    if (t.paused) narrator.pause();
    else narrator.resume();
  }, [narrator, t.paused, id, lang]);
  return { status, unlock: () => narrator.unlock() };
}

/** The selectors on the board that each kind of target lights up. */
export function targetSelectors(target: Target): string[] {
  switch (target.kind) {
    case "square":
      return [`[data-square="${target.index}"]`];
    case "squares":
      return target.indexes.map((i) => `[data-square="${i}"]`);
    case "placard":
      return ['[aria-label="Players"]'];
    case "dice":
      return ["[data-tutorial-dice]"];
    case "center":
      return ["[data-bank]"];
    case "clock":
      return ['[aria-label="Game clock"]'];
    case "history":
      return ['[aria-label="Game history"]'];
    case "board":
      return ["[data-board]"];
    case "phone":
      return [target.tab ? `[data-tutorial-phone] [data-tab="${target.tab}"]` : "[data-tutorial-phone]"];
  }
}

interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the lit parts are on screen; measured after each step and when the window changes size. */
function useHoles(root: HTMLElement | null, target: Target | null): Hole[] {
  const [holes, setHoles] = useState<Hole[]>([]);
  const key = target ? JSON.stringify(target) : "";
  useLayoutEffect(() => {
    if (!root || !target) return setHoles([]);
    const measure = () => {
      const pad = 8;
      setHoles(
        targetSelectors(target)
          .flatMap((sel) => [...root.querySelectorAll(sel)])
          .map((el) => el.getBoundingClientRect())
          .map((r) => ({ x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 })),
      );
    };
    measure();
    const f = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(f);
      window.removeEventListener("resize", measure);
    };
    // The key stands for the target.
  }, [root, key]);
  return holes;
}

/** The phone as the board draws it in the phone chapter: the real tab labels, one of them lit. */
export function DrawnPhone({ tab, lang }: { tab: string | null; lang: Lang }) {
  return (
    <div className="drawn-phone" data-tutorial-phone aria-label={lang === "tl" ? "Halimbawang telepono" : "Example phone"}>
      <div className="dp-screen">
        <p className="dp-cash">₱15,000</p>
        <p className="dp-turn">It's your turn.</p>
        <span className="dp-btn primary">Roll dice</span>
        <span className="dp-btn">End turn</span>
      </div>
      <nav className="dp-tabs">
        {PHONE_TABS.map(([id, label]) => (
          <span key={id} data-tab={id} className={`dp-tab${tab === id ? " lit" : ""}`}>
            {label}
          </span>
        ))}
      </nav>
    </div>
  );
}

export function TutorialLayer({
  t,
  line,
  status,
  root,
  onUnlock,
}: {
  t: TutorialState;
  line: Line;
  status: VoiceStatus | null;
  root: HTMLElement | null;
  onUnlock: () => void;
}) {
  const holes = useHoles(root, line.target);
  const chapter = CHAPTERS[t.chapter]!;
  return (
    <div className="tutorial-layer" data-tutorial>
      <svg className="tutorial-dim" width="100%" height="100%" aria-hidden="true">
        <defs>
          <mask id="tutorial-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {holes.map((h, i) => (
              <rect key={i} x={h.x} y={h.y} width={h.w} height={h.h} rx="14" fill="black" />
            ))}
          </mask>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="rgba(10, 20, 18, 0.72)" mask="url(#tutorial-mask)" />
      </svg>
      {holes.map((h, i) => (
        <div key={i} className="tutorial-ring" data-lit style={{ left: h.x, top: h.y, width: h.w, height: h.h }} />
      ))}
      <div className="tutorial-caption" role="status" aria-live="polite">
        <p className="tutorial-chapter">
          {t.lang === "tl" ? "Kabanata" : "Chapter"} {t.chapter + 1} / {CHAPTERS.length}: {chapter.title[t.lang]}
        </p>
        <p className="tutorial-line">{line[t.lang]}</p>
        {t.paused && <p className="tutorial-note">{t.lang === "tl" ? "Naka-pause ang tutorial. Maaari itong ituloy ng host sa kanyang telepono." : "The tutorial is paused. The host can resume it from their phone."}</p>}
        {status === "failed" && <p className="tutorial-note">The voice could not load, so the tutorial shows captions only.</p>}
      </div>
      {status === "blocked" && (
        <button type="button" className="primary big tutorial-tap" onClick={onUnlock}>
          Tap the board to turn on sound
        </button>
      )}
    </div>
  );
}

/** The board during the tour: a made-up game with the spotlight, the caption and the voice. */
export function TutorialBoard({
  t,
  sound,
  onStep,
  onUnlockSound,
  narrator,
  side,
}: {
  t: TutorialState;
  sound: boolean;
  onStep: (next: { chapter: number; step: number }) => void;
  onUnlockSound?: () => void;
  narrator?: Narrator;
  side?: ReactNode;
}) {
  const pub = useMemo(demoView, []);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { status, unlock } = useNarration(t, sound, onStep, narrator);
  const line = currentLine(t);
  const phoneTab = line?.target.kind === "phone" ? line.target.tab : undefined;
  // Any tap on the board turns the sound on when the browser held it back.
  useEffect(() => {
    if (status !== "blocked") return;
    const go = () => {
      onUnlockSound?.();
      unlock();
    };
    window.addEventListener("pointerdown", go, { once: true });
    return () => window.removeEventListener("pointerdown", go);
  }, [status, unlock, onUnlockSound]);
  return (
    <main className="board-page tutorial-page" ref={setRoot}>
      <div className="board-layout">
        <Board pub={pub}>
          {phoneTab !== undefined ? (
            <DrawnPhone tab={phoneTab} lang={t.lang} />
          ) : (
            <div className="tutorial-center">
              <h1 className="tutorial-title">Manila Tycoon Exposed</h1>
              <div className="dice-big" aria-label="Dice" data-tutorial-dice>
                <Die n={3} />
                <Die n={4} />
              </div>
            </div>
          )}
        </Board>
        <aside className="sidebar">
          <SideHeader turnMs={90_000} gameMs={90 * 60_000} />
          <PlayerList pub={pub} />
          <div className="side-row">
            <History lines={DEMO_HISTORY} pub={pub} />
          </div>
          {side}
        </aside>
      </div>
      {line && <TutorialLayer t={t} line={line} status={status} root={root} onUnlock={() => (onUnlockSound?.(), unlock())} />}
    </main>
  );
}
