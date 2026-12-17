import { TUTORIAL_CHAPTER_STEPS, type TutorialState } from "@mte/engine";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHAPTERS, type Line, type Target } from "../tutorial/script";
import { sceneFor } from "../tutorial/demo";
import { Narrator, type VoiceStatus } from "../tutorial/narrator";
import { makeVoice } from "../sound/voice";
import { Board } from "./Board";
import { CenterPanel, SideHeader } from "./BoardApp";
import { History } from "./History";
import { TopFlags } from "./Moments";
import { PingLayer } from "./PingLayer";
import { PlayerList } from "./PlayerList";
import { TutorialPhone } from "./TutorialPhone";

/** The step after this one: the next line, the next chapter's first line, or past the end (the tour is over). */
export function nextStep(chapter: number, step: number): { chapter: number; step: number } {
  return step + 1 < (TUTORIAL_CHAPTER_STEPS[chapter] ?? 0) ? { chapter, step: step + 1 } : { chapter: chapter + 1, step: 0 };
}

export function currentLine(t: TutorialState): Line | null {
  return t.playing ? (CHAPTERS[t.chapter]?.steps[t.step] ?? null) : null;
}

let shared: Narrator | null = null;
const sharedNarrator = () => (shared ??= new Narrator({ makeAudio: makeVoice }));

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
      return ["[data-dice]"];
    case "center":
      return ["[data-bank]"];
    case "clock":
      return ['[aria-label="Game clock"]'];
    case "turn":
      return ["[data-turn-banner]", '[aria-label="Game history"]'];
    case "board":
      return ["[data-board]"];
    case "ping":
      return [".ping-square", ".ping-plate"];
    case "phone":
      // The whole phone stays lit, and the tab the line is about has its own ring on it.
      return ["[data-tutorial-phone]"];
  }
}

/** Everything a line lights up: its target, and the sign or card in the middle when the line is about it too. */
export function lineSelectors(line: Line): string[] {
  return [...targetSelectors(line.target), ...(line.center ? ["[data-landed]", "[data-card]"] : [])];
}

interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the lit parts are on screen; measured after each step and when the window changes size. */
function useHoles(root: HTMLElement | null, line: Line): Hole[] {
  const [holes, setHoles] = useState<Hole[]>([]);
  const key = lineSelectors(line).join("|");
  useLayoutEffect(() => {
    if (!root) return setHoles([]);
    const measure = () => {
      const pad = 8;
      setHoles(
        key
          .split("|")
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
  }, [root, key, line.id]);
  return holes;
}

export type CaptionSpot = "bottom" | "middle" | "top";

/** Where the caption hides the least of what is lit: at the bottom unless that covers it, then the middle or the top. */
export function captionSpot(holes: Hole[], caption: { w: number; h: number }, screen: { w: number; h: number }): CaptionSpot {
  const x = (screen.w - caption.w) / 2;
  const gap = screen.h * 0.03;
  const tops: [CaptionSpot, number][] = [
    ["bottom", screen.h - gap - caption.h],
    ["middle", (screen.h - caption.h) / 2],
    ["top", gap],
  ];
  const covered = (y: number) =>
    holes.reduce((sum, o) => sum + Math.max(0, Math.min(o.x + o.w, x + caption.w) - Math.max(o.x, x)) * Math.max(0, Math.min(o.y + o.h, y + caption.h) - Math.max(o.y, y)), 0);
  let best = tops[0]!;
  for (const t of tops) if (covered(t[1]) < covered(best[1]) * 0.8) best = t;
  return best[0];
}

export function TutorialLayer({
  t,
  line,
  status,
  root,
  onUnlock,
  pausedNote,
  controls,
}: {
  t: TutorialState;
  line: Line;
  status: VoiceStatus | null;
  root: HTMLElement | null;
  onUnlock: () => void;
  pausedNote?: string;
  controls?: ReactNode;
}) {
  const holes = useHoles(root, line);
  const chapter = CHAPTERS[t.chapter]!;
  const box = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState<CaptionSpot>("bottom");
  useLayoutEffect(() => {
    if (box.current) setSpot(captionSpot(holes, { w: box.current.offsetWidth, h: box.current.offsetHeight }, { w: window.innerWidth, h: window.innerHeight }));
  }, [holes, line, t.lang, t.paused, status]);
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
      <div ref={box} className={`tutorial-caption at-${spot}`} role="status" aria-live="polite">
        <p className="tutorial-chapter">
          {t.lang === "tl" ? "Part" : "Chapter"} {t.chapter + 1} / {CHAPTERS.length}: {chapter.title[t.lang]}
        </p>
        <p className="tutorial-line">{line[t.lang]}</p>
        {t.paused && <p className="tutorial-note">{pausedNote ? pausedNote : t.lang === "tl" ? "Naka-pause muna ang tutorial. Puwede itong ituloy ng host sa phone niya." : "The tutorial is paused. The host can resume it from their phone."}</p>}
        {status === "failed" && <p className="tutorial-note">{t.lang === "tl" ? "Hindi ma-load ang boses, kaya captions muna." : "The voice could not load, so the tutorial shows captions only."}</p>}
        {controls}
      </div>
      {status === "blocked" && (
        <button type="button" className="primary big tutorial-tap" onClick={onUnlock}>
          Tap the board to turn on sound
        </button>
      )}
    </div>
  );
}

/** Lito's ping, as "Find my token" would show it. */
const EXAMPLE_PING = { seat: "d1", at: "token", n: 1 } as const;

/** The board during the tour: a made-up game with the spotlight, the caption and the voice. */
export function TutorialBoard({
  t,
  sound,
  onStep,
  onUnlockSound,
  narrator,
  side,
  pausedNote,
  controls,
}: {
  t: TutorialState;
  sound: boolean;
  onStep: (next: { chapter: number; step: number }) => void;
  onUnlockSound?: () => void;
  narrator?: Narrator;
  side?: ReactNode;
  /** Said under the caption while paused; unless given, it points to the host's phone. */
  pausedNote?: string;
  /** Buttons under the caption, when the tour is not run from a host's phone. */
  controls?: ReactNode;
}) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { status, unlock } = useNarration(t, sound, onStep, narrator);
  const line = currentLine(t);
  // Each line has the example game set up to show exactly what it talks about.
  const id = line?.id ?? null;
  const scene = useMemo(() => sceneFor(id), [id]);
  const { pub } = scene;
  const phone = line?.target.kind === "phone" ? line.target : null;
  // Any tap or remote button on the board turns the sound on when the browser held it back.
  useEffect(() => {
    if (status !== "blocked") return;
    const go = () => {
      onUnlockSound?.();
      unlock();
    };
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
    };
  }, [status, unlock, onUnlockSound]);
  return (
    <main className="board-page tutorial-page has-flags" ref={setRoot}>
      <TopFlags />
      <div className="board-layout">
        <Board pub={pub} overlay={line?.target.kind === "ping" && <PingLayer ping={EXAMPLE_PING} pub={pub} hold />}>
          {phone ? (
            <TutorialPhone scene={scene} tab={phone.tab} press={phone.press} drafting={id === "trade-1"} lobby={phone.lobby} lang={t.lang} label={t.lang === "tl" ? "Sample na phone" : "Example phone"} />
          ) : (
            <CenterPanel pub={pub} shown={scene.shown} />
          )}
        </Board>
        <aside className="sidebar">
          <SideHeader turnMs={90_000} gameMs={scene.gameMs} />
          <PlayerList pub={pub} />
          <div className="side-row">
            <History lines={scene.history} pub={pub} />
          </div>
          {side}
        </aside>
      </div>
      <div className="route-stripe" aria-hidden="true" />
      {line && <TutorialLayer t={t} line={line} status={status} root={root} pausedNote={pausedNote} controls={controls} onUnlock={() => (onUnlockSound?.(), unlock())} />}
    </main>
  );
}
