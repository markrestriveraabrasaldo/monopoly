import { TUTORIAL_CHAPTER_STEPS, type TutorialState } from "@mte/engine";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Die } from "../components/Die";
import { PHONE_TABS } from "../phone/tabs";
import { CHAPTERS, type Lang, type Line, type PhoneTab, type PhoneView, type Target } from "../tutorial/script";
import { DEMO_HISTORY, demoView } from "../tutorial/demo";
import { Narrator, type VoiceStatus } from "../tutorial/narrator";
import { Board } from "./Board";
import { SideHeader, TitleSign } from "./BoardApp";
import { History } from "./History";
import { PingLayer } from "./PingLayer";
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
    case "ping":
      return [".ping-square", ".ping-plate"];
    case "phone":
      // The whole phone stays lit, and the tab the line is about has its own ring on it.
      return ["[data-tutorial-phone]"];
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

/** What the drawn phone shows on each tab, so the tour looks like the phone in the player's hand. */
function PhoneScreen({ tab, view }: { tab: PhoneTab | null; view?: PhoneView }) {
  if (view)
    return (
      <>
        <p className="dp-head">Rent to pay</p>
        <p className="dp-sum">
          You have <b>{view === "short" ? "₱500" : "₱1,350"}</b>
        </p>
        <p className={`dp-sum${view === "short" ? " gap" : ""}`}>
          {view === "short" ? "Still needed" : "Left after paying"} <b>{view === "short" ? "₱700" : "₱150"}</b>
        </p>
        <span className="dp-btn primary">{view === "short" ? "Sell or mortgage" : "Pay rent ₱1,200"}</span>
        {view === "short" && <span className="dp-btn">Offer a trade</span>}
      </>
    );
  if (tab === "manage")
    return (
      <>
        <p className="dp-head">Manage properties</p>
        {["Sampaloc", "Quiapo"].map((n) => (
          <span key={n} className="dp-prop">
            <i />
            {n}
            <em>Details</em>
          </span>
        ))}
        <span className="dp-btn">Build</span>
        <span className="dp-btn">Mortgage</span>
      </>
    );
  if (tab === "trade")
    return (
      <>
        <p className="dp-head">Trades</p>
        <span className="dp-btn">Trade with Nena</span>
        <span className="dp-btn primary">Send offer</span>
      </>
    );
  if (tab === "options")
    return (
      <>
        <p className="dp-head">Options</p>
        <span className="dp-btn">Pause game</span>
        <span className="dp-btn">Leave game</span>
      </>
    );
  return (
    <>
      <p className="dp-cash">₱15,000</p>
      <p className="dp-turn">It's your turn.</p>
      <span className="dp-btn primary">Roll dice</span>
      <span className="dp-btn">End turn</span>
      <span className="dp-btn">Find my token</span>
    </>
  );
}

/** The phone as the board draws it in the phone chapter: the real tab labels, one of them lit. */
export function DrawnPhone({ tab, view, lang }: { tab: PhoneTab | null; view?: PhoneView; lang: Lang }) {
  return (
    <div className="drawn-phone" data-tutorial-phone aria-label={lang === "tl" ? "Halimbawang telepono" : "Example phone"}>
      <div className="dp-screen">
        <PhoneScreen tab={tab} view={view} />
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
          {t.lang === "tl" ? "Kabanata" : "Chapter"} {t.chapter + 1} / {CHAPTERS.length}: {chapter.title[t.lang]}
        </p>
        <p className="tutorial-line">{line[t.lang]}</p>
        {t.paused && <p className="tutorial-note">{t.lang === "tl" ? "Naka-pause ang tutorial. Maaari itong ituloy ng host sa kanyang telepono." : "The tutorial is paused. The host can resume it from their phone."}</p>}
        {status === "failed" && <p className="tutorial-note">{t.lang === "tl" ? "Hindi mai-load ang boses, kaya mga caption lamang ang ipakikita." : "The voice could not load, so the tutorial shows captions only."}</p>}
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
}: {
  t: TutorialState;
  sound: boolean;
  onStep: (next: { chapter: number; step: number }) => void;
  onUnlockSound?: () => void;
  narrator?: Narrator;
  side?: ReactNode;
}) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { status, unlock } = useNarration(t, sound, onStep, narrator);
  const line = currentLine(t);
  // The line about buying needs a place nobody owns yet, with its price showing.
  const buying = line?.id === "property-1";
  const pub = useMemo(() => demoView(buying), [buying]);
  const phone = line?.target.kind === "phone" ? line.target : null;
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
        <Board pub={pub} overlay={line?.target.kind === "ping" && <PingLayer ping={EXAMPLE_PING} pub={pub} hold />}>
          {phone ? (
            <DrawnPhone tab={phone.tab} view={phone.view} lang={t.lang} />
          ) : (
            <div className="tutorial-center">
              <TitleSign />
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
