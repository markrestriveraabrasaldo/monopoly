import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A button that always answers a press. When it can't be used right now it stays pressable
 * (marked aria-disabled), wiggles "no" and says why, and never sends anything.
 */
export function GameButton({
  unavailable = false,
  reason = "You can't do that right now.",
  onPress,
  onRefused,
  pressed,
  settling = false,
  className,
  children,
}: {
  unavailable?: boolean;
  reason?: string;
  onPress: () => void;
  onRefused?: (reason: string) => void;
  /** For a button that stays picked or not. */
  pressed?: boolean;
  /** It has only just appeared under a thumb: a tap does nothing at all. */
  settling?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [refused, setRefused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return (
    <button
      type="button"
      aria-disabled={unavailable || settling || undefined}
      aria-pressed={pressed}
      className={[className, refused ? "refused" : "", settling && !unavailable ? "settling" : ""].filter(Boolean).join(" ") || undefined}
      onClick={() => {
        if (settling) return;
        if (unavailable) {
          setRefused(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setRefused(false), 400);
          onRefused?.(reason);
          return;
        }
        onPress();
      }}
    >
      {children}
    </button>
  );
}
