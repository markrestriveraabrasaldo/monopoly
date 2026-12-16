import { useEffect, useState } from "react";

const canFullscreen = (): boolean => typeof document !== "undefined" && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;

/** Fills the whole TV or laptop screen with the board, and back. Hidden where the browser can't do it. */
export function FullscreenButton({ className, first }: { className?: string; first?: boolean }) {
  const [on, setOn] = useState(() => typeof document !== "undefined" && !!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setOn(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  if (!canFullscreen()) return null;
  const toggle = () => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    // A refused request (no user gesture, browser policy) leaves the page as it was.
    void p?.catch(() => undefined);
  };
  return (
    <button type="button" className={className} data-first={first || undefined} aria-pressed={on} onClick={toggle}>
      {on ? "Exit full screen" : "Full screen"}
    </button>
  );
}
