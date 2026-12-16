import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { MAX_LEVEL, NORMAL_LEVEL } from "@mte/engine";

/** A press counts from what this screen shows, for this long; then the room's own level is shown again. */
const OWN_MS = 1500;

/** A room setting with a switch and a level, as one number: 0 is off. */
export const shownLevel = (s: { on: boolean; level?: number }): number => (s.on ? (s.level ?? NORMAL_LEVEL) : 0);
/** What to send for a level. Off keeps the last level. */
export const fromLevel = (n: number): { on: boolean; level?: number } => (n ? { on: true, level: n } : { on: false });

/** Quieter, ten bars and louder. The buttons work with a TV remote; the bars can also be tapped or dragged. */
export function Volume({ label, level, onChange }: { label: string; level: number; onChange: (level: number) => void }) {
  const [mine, setMine] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const now = mine ?? level;
  const choose = (to: number) => {
    const next = Math.max(0, Math.min(MAX_LEVEL, to));
    if (next === now) return;
    setMine(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMine(null), OWN_MS);
    onChange(next);
  };
  const at = (e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // The first bit of the bars is "off".
    const x = (e.clientX - r.left) / r.width;
    choose(x < 0.04 ? 0 : Math.ceil(x * MAX_LEVEL));
  };
  return (
    <div className={`volume${now ? "" : " off"}`} role="group" aria-label={label}>
      <button type="button" aria-label={`${label}: quieter`} aria-disabled={now === 0} onClick={() => choose(now - 1)}>
        <span aria-hidden="true">−</span>
      </button>
      <span
        className="volume-bars"
        aria-hidden="true"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          at(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && at(e)}
      >
        {Array.from({ length: MAX_LEVEL }, (_, i) => (
          <i key={i} className={i < now ? "on" : undefined} />
        ))}
      </span>
      <button type="button" aria-label={`${label}: louder`} aria-disabled={now === MAX_LEVEL} onClick={() => choose(now + 1)}>
        <span aria-hidden="true">+</span>
      </button>
      <span className="volume-now" aria-live="polite">
        {now === 0 ? "Off" : now}
      </span>
    </div>
  );
}
