import { useEffect, useRef } from "react";
import { isTv } from "./screenInfo";

/** With nobody doing anything for this long, the TV may rest again. */
export const REST_MS = 20 * 60 * 1000;

/** A TV often plays one video at a time, so the silent one waits this long after YouTube's goes quiet. */
export const AFTER_YOUTUBE_MS = 20_000;

/** How often a TV's silent video is looked at, and started again if it is not moving. */
export const CHECK_MS = 10_000;

/** Where the board leaves room for the silent video in plain view, which is what surely counts on an LG TV. */
export const AWAKE_SPOT = "data-awake-spot";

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
    let watch: ReturnType<typeof setInterval> | undefined;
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
        // One that never played is left to the regular look below.
        if (!live || !played) return;
        played = false;
        video.load();
        if (running) void video.play().catch(() => {});
      });
      document.body.append(video);
      // A TV may refuse it for a while, such as when another player has only just let go.
      let last: number | null = null;
      watch = setInterval(() => {
        if (!running) return void (last = null);
        settle(video);
        const before = last;
        last = video.currentTime;
        // One that has only just been started gets until the next look.
        if (before === null || (!video.error && !video.paused && last !== before)) return;
        last = null;
        video.load();
        void video.play().catch(() => {});
      }, CHECK_MS);
    }
    const playVideo = () => {
      clearTimeout(later);
      if (!video) return;
      const stop = () => {
        running = false;
        video.pause();
        settle(video, null);
      };
      const start = () => {
        running = true;
        settle(video);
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
      clearInterval(watch);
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

/** Keeps a phone on while `on` and the page is in view, where the browser can. Elsewhere nothing happens and nothing is said. */
export function usePhoneAwake(on: boolean): void {
  useEffect(() => {
    const wl = (navigator as { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
    if (!on || !wl) return;
    let live = true;
    let lock: { release(): Promise<void> } | null = null;
    const letGo = (l: { release(): Promise<void> } | null) => void l?.release().catch(() => {});
    const take = () => {
      if (document.visibilityState !== "visible") return;
      // The browser lets go of it by itself while the page is hidden.
      letGo(lock);
      lock = null;
      wl.request("screen").then((l) => (live ? (lock = l) : letGo(l)), () => {});
    };
    take();
    document.addEventListener("visibilitychange", take);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", take);
      letGo(lock);
    };
  }, [on]);
}

/** Puts the silent video over the place the board left for it, or back behind the page. */
function settle(video: HTMLVideoElement, spot: Element | null = document.querySelector(`[${AWAKE_SPOT}]`)): void {
  const r = spot?.getBoundingClientRect();
  video.classList.toggle("in-view", !!r);
  Object.assign(video.style, r ? { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` } : { left: "", top: "", width: "", height: "" });
}
