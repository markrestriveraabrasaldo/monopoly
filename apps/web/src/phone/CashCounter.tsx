import { useEffect, useRef, useState, type CSSProperties } from "react";
import { money } from "../lib/format";
import { useReducedMotion } from "../lib/useReducedMotion";

export const COUNT_MS = 700;

/**
 * The player's own cash. When it changes it counts up or down to the new amount and a few coins
 * burst out. Only ever given this phone's own balance, so no one else's can appear here.
 */
export function CashCounter({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const [dir, setDir] = useState<"up" | "down" | null>(null);
  const [burst, setBurst] = useState(0);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value) return;
    if (reduce) {
      setShown(value);
      return;
    }
    setDir(value > start ? "up" : "down");
    setBurst((b) => b + 1);
    const t0 = Date.now();
    const id = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / COUNT_MS);
      const eased = 1 - (1 - k) ** 3;
      setShown(Math.round(start + (value - start) * eased));
      if (k >= 1) {
        clearInterval(id);
        setDir(null);
      }
    }, 30);
    return () => {
      clearInterval(id);
      setShown(value);
      setDir(null);
    };
  }, [value, reduce]);
  return (
    <div className="cash-wrap">
      <div className={`cash${dir ? ` ${dir}` : ""}`} aria-label="Your cash">
        {money(shown)}
      </div>
      {/* Screen readers hear the new amount once, not every step of the count. */}
      <span className="sr-only" aria-live="polite">
        {money(value)}
      </span>
      {burst > 0 && dir && !reduce && (
        <span key={burst} aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            const style = { "--dx": `${Math.round(Math.cos(a) * 70)}px`, "--dy": `${Math.round(Math.sin(a) * 34)}px` } as CSSProperties;
            return <span key={i} className="coin-burst" style={style} />;
          })}
        </span>
      )}
    </div>
  );
}
