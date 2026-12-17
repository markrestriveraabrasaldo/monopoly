import { useEffect, useState } from "react";

/** Counts down locally from the last server value; corrected on every state message. It stands still for `waitMs` first. */
export function useCountdown(remainingMs: number | null, receivedAt: number, running: boolean, waitMs = 0): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running || remainingMs === null) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [running, remainingMs]);
  if (remainingMs === null) return null;
  return running ? Math.max(0, remainingMs - Math.max(0, now - receivedAt - waitMs)) : remainingMs;
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

