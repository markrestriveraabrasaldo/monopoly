import { useEffect, useState } from "react";

/** Counts down locally from the last server value; corrected on every state message. */
export function useCountdown(remainingMs: number | null, receivedAt: number, running: boolean): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running || remainingMs === null) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [running, remainingMs]);
  if (remainingMs === null) return null;
  return running ? Math.max(0, remainingMs - (now - receivedAt)) : remainingMs;
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** Counts down from a remaining time the server sent, measured from when this screen received it. */
export function useServerCountdown(remainingMs: number | null, running: boolean): number | null {
  const [mark, setMark] = useState(() => ({ remainingMs, at: Date.now() }));
  if (mark.remainingMs !== remainingMs) setMark({ remainingMs, at: Date.now() });
  return useCountdown(remainingMs, mark.remainingMs === remainingMs ? mark.at : Date.now(), running);
}
