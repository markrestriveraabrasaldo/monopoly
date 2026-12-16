import { useEffect, useRef } from "react";
import { isTv } from "./screenInfo";

/** With nobody doing anything for this long, the TV may rest again. */
export const REST_MS = 20 * 60 * 1000;

/** A TV often plays one video at a time, so the silent one waits this long after YouTube's goes quiet. */
export const AFTER_YOUTUBE_MS = 20_000;

/**
 * Keeps the screen on while a room is open. Browsers with a screen lock get that. A TV also plays a small silent
 * video between the background and the page, which is what holds the screen saver back on the owner's LG TV. That
 * TV stops it with an error each time it starts over (seen on 2026-12-16), so it is started again.
 * `activity` is any value that changes when somebody does something.
 */
export function useKeepAwake(open: boolean, youtube: "none" | "waiting" | "playing", activity: unknown): void {
  const wake = useRef<() => void>(() => {});
  const tube = useRef(youtube);
  const tubeChanged = useRef<() => void>(() => {});

  useEffect(() => {
    if (!open) return;
    let live = true;
    let resting = false;
    let lock: { release(): Promise<void> } | null = null;
    let rest: ReturnType<typeof setTimeout> | undefined;
    let later: ReturnType<typeof setTimeout> | undefined;

    // Whether the silent video should be playing now.
    let running = false;
    const video = isTv(navigator.userAgent) ? document.createElement("video") : null;
    if (video) {
      video.className = "keep-awake";
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute("aria-hidden", "true");
      video.src = "/still.mp4";
      let played = false;
      video.addEventListener("playing", () => void (played = true));
      video.addEventListener("error", () => {
        // One that never played will not play now either.
        if (!live || !played) return;
        played = false;
        video.load();
        if (running) void video.play().catch(() => {});
      });
      document.body.append(video);
    }
    const playVideo = () => {
      clearTimeout(later);
      if (!video) return;
      const stop = () => {
        running = false;
        video.pause();
      };
      const start = () => {
        running = true;
        void video.play().catch(() => {});
      };
      if (resting || tube.current === "playing") return stop();
      // YouTube is getting ready: leave it the TV's only player.
      if (tube.current === "waiting") {
        stop();
        later = setTimeout(start, AFTER_YOUTUBE_MS);
      } else start();
    };
    const takeLock = () => {
      const wl = (navigator as { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
      if (!wl || lock || resting || document.visibilityState !== "visible") return;
      wl.request("screen").then(
        (l) => {
          if (!live || resting) void l.release().catch(() => {});
          else lock = l;
        },
        () => {},
      );
    };
    const letGo = () => {
      void lock?.release().catch(() => {});
      lock = null;
    };
    wake.current = () => {
      clearTimeout(rest);
      rest = setTimeout(() => {
        resting = true;
        letGo();
        playVideo();
      }, REST_MS);
      if (!resting) return;
      resting = false;
      takeLock();
      playVideo();
    };
    tubeChanged.current = playVideo;
    // The browser drops the lock, and may stop the video, when the page is hidden.
    const seen = () => {
      if (document.visibilityState !== "visible") return void (lock = null);
      takeLock();
      playVideo();
    };
    const touched = () => wake.current();
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("keydown", touched);
    window.addEventListener("pointerdown", touched);
    wake.current();
    takeLock();
    playVideo();
    return () => {
      live = false;
      clearTimeout(rest);
      clearTimeout(later);
      letGo();
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("keydown", touched);
      window.removeEventListener("pointerdown", touched);
      wake.current = tubeChanged.current = () => {};
      video?.pause();
      video?.remove();
    };
  }, [open]);

  useEffect(() => {
    if (tube.current === youtube) return;
    tube.current = youtube;
    tubeChanged.current();
  }, [youtube]);

  useEffect(() => wake.current(), [activity]);
}
