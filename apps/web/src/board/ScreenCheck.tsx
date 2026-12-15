import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { manilaContent as C } from "@mte/engine";
import { Drawn, TokenArt } from "../art";
import { coin, FIESTA } from "../art/moments";
import type { Smoothness } from "../anim/motion";
import { browserName, fps, missingFeatures, motionText, NOT_AVAILABLE, reasonWords, screenSize, smoothnessText, testResult, verdict } from "../lib/screenInfo";
import type { AnimatedBoard } from "./useAnimatedBoard";

export const TEST_MS = 5000;

type Test = { state: "idle" } | { state: "running" } | { state: "done"; seen: Smoothness | null };

/**
 * Says what this screen is and how well it keeps up, large enough for a photo from the sofa. It shows nothing about
 * the players or the room, and sends nothing: everything is read and measured on this screen.
 */
export function ScreenCheck({ anim, onClose }: { anim: AnimatedBoard; onClose: () => void }) {
  const [test, setTest] = useState<Test>({ state: "idle" });
  const [wait, setWait] = useState<string | null>(null);
  const missing = missingFeatures();
  const { ignoreFrames } = anim;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  // Frames the test draws are not the game's, so the board does not judge itself by them.
  const running = test.state === "running";
  useEffect(() => {
    if (!running) return;
    ignoreFrames(true);
    const frames: number[] = [];
    let last = 0;
    let raf = 0;
    const tick = (t: number) => {
      if (last && document.visibilityState !== "hidden") frames.push(t - last);
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const end = setTimeout(() => {
      setTest({ state: "done", seen: testResult(frames) });
      setWait(null);
    }, TEST_MS);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(end);
      ignoreFrames(false);
    };
  }, [running, ignoreFrames]);

  const run = () => {
    if (running) return setWait("A test is already running. Please wait for it to finish.");
    if (anim.busy()) return setWait("Something is moving in the game right now. Please wait a moment, then press Run test again.");
    setWait(null);
    setTest({ state: "running" });
  };

  const lines: [string, string][] = [
    ["Browser", browserName(navigator.userAgent)],
    ["Screen size", screenSize(window)],
    ["Animations", smoothnessText(anim.smoothness())],
    ["Motion now", motionText(anim.level, anim.trimmed)],
    ["Why", reasonWords(anim.reason)],
    ["Missing in this browser", missing === null ? NOT_AVAILABLE : missing.length ? missing.join(", ") : "Nothing"],
  ];
  const result =
    test.state === "running"
      ? "Testing for 5 seconds…"
      : test.state === "done"
        ? test.seen
          ? `Test result: ${fps(test.seen.typicalMs)} frames a second, ${verdict(test.seen.typicalMs)}.`
          : "The test could not measure this screen. Keep the board in view and try again."
        : null;

  return createPortal(
    <div className="screen-check" role="dialog" aria-label="Screen check">
      <h2>Screen check</h2>
      <dl>
        {lines.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="screen-check-ua">{navigator.userAgent || NOT_AVAILABLE}</p>
      <div className="screen-check-stage" aria-hidden="true">
        {running && <TestMotion />}
      </div>
      <p className="screen-check-result" role="status">
        {wait ?? result ?? "Run test plays vehicles, coins and confetti for 5 seconds. It does not change the game."}
      </p>
      <div className="screen-check-actions">
        <button type="button" className="primary" onClick={run}>
          Run test
        </button>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Vehicles, coins and confetti, moving the way they do in the game. */
function TestMotion() {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    const go = (sel: string, frames: (i: number) => Keyframe[], o: (i: number) => KeyframeAnimationOptions) =>
      box.querySelectorAll<HTMLElement>(sel).forEach((el, i) => el.animate?.(frames(i), { iterations: Infinity, ...o(i) }));
    go(".sc-car", () => [{ transform: `translateX(${-0.1 * w}px)` }, { transform: `translateX(${w}px)` }], (i) => ({ duration: 3200, delay: -i * 400 }));
    go(".coin", (i) => [{ transform: `translate(${w * 0.1}px, ${h * 0.6}px) rotateY(0deg)` }, { transform: `translate(${w * 0.5}px, ${(i % 4) * 0.08 * h}px) rotateY(360deg)` }, { transform: `translate(${w * 0.9}px, ${h * 0.6}px) rotateY(720deg)` }], (i) => ({ duration: 1100, delay: -i * 90 }));
    go(".sc-paper", (i) => [{ transform: `translate(${((i * 37) % 100) * 0.01 * w}px, -20px) rotate(0deg)` }, { transform: `translate(${((i * 37 + 8) % 100) * 0.01 * w}px, ${h + 20}px) rotate(540deg)` }], (i) => ({ duration: 1800 + (i % 5) * 250, delay: -i * 130 }));
  }, []);
  return (
    <div className="sc-motion" ref={ref}>
      {Array.from({ length: 40 }, (_, i) => (
        <i key={i} className="sc-paper" style={{ background: FIESTA[i % FIESTA.length] }} />
      ))}
      {C.tokens.map((t) => (
        <span key={t.id} className="sc-car">
          <TokenArt id={t.id} color={t.color} />
        </span>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="coin">
          <Drawn d={coin} />
        </span>
      ))}
    </div>
  );
}
