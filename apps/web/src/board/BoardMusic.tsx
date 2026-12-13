import { useEffect, useRef, useState } from "react";
import { sharedMusic, type Music } from "../sound/music";

/** The parts of YouTube's IFrame API player this screen uses. */
interface YtPlayer {
  setVolume(v: number): void;
  setShuffle(on: boolean): void;
  setLoop(on: boolean): void;
  playVideo(): void;
  destroy(): void;
}
interface YtApi {
  Player: new (
    el: HTMLElement,
    opts: {
      host: string;
      width: number;
      height: number;
      playerVars: Record<string, string | number>;
      events: { onReady?: (e: { target: YtPlayer }) => void; onError?: (e: { data: number }) => void };
    },
  ) => YtPlayer;
}

let api: Promise<YtApi> | null = null;
/** Loads YouTube's IFrame API once, only when a host has set a playlist. */
export function loadYouTube(): Promise<YtApi> {
  const w = window as unknown as { YT?: YtApi & { loaded?: number }; onYouTubeIframeAPIReady?: () => void };
  if (w.YT?.Player) return Promise.resolve(w.YT);
  api ??= new Promise<YtApi>((resolve, reject) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(w.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      api = null;
      reject(new Error("youtube"));
    };
    document.head.appendChild(s);
  });
  return api;
}

/** Playlist volume (0 to 100): background level, under the game's effects. */
export const PLAYLIST_VOLUME = 35;

/**
 * The board's music: the game's own tune, or the host's YouTube playlist in a small "Now playing" card.
 * If the playlist can't play here, the card says so and the game's own music comes back.
 */
export function BoardMusic({ on, playlist, music = sharedMusic(), load = loadYouTube }: { on: boolean; playlist: string | null; music?: Music; load?: () => Promise<YtApi> }) {
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const failed = !!playlist && failedFor === playlist;
  const youtube = on && !!playlist && !failed;

  useEffect(() => {
    music.set(on && !youtube);
  }, [on, youtube, music]);

  return youtube ? (
    <YouTubeCard playlist={playlist!} load={load} onFail={() => setFailedFor(playlist)} />
  ) : on && failed ? (
    <p className="now-playing-error" role="status">
      The host's playlist can't play here, so the game's own music is on.
    </p>
  ) : null;
}

function YouTubeCard({ playlist, load, onFail }: { playlist: string; load: () => Promise<YtApi>; onFail: () => void }) {
  const slot = useRef<HTMLDivElement | null>(null);
  const fail = useRef(onFail);
  fail.current = onFail;
  useEffect(() => {
    let player: YtPlayer | null = null;
    let live = true;
    load().then(
      (YT) => {
        if (!live || !slot.current) return;
        const el = document.createElement("div");
        slot.current.replaceChildren(el);
        player = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          width: 200,
          height: 200,
          playerVars: { listType: "playlist", list: playlist, autoplay: 1, loop: 1, playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: (e) => {
              e.target.setVolume(PLAYLIST_VOLUME);
              e.target.setShuffle(true);
              e.target.setLoop(true);
              e.target.playVideo();
            },
            // 2 bad id, 5 can't play here, 100 not found or private, 101/150 not allowed outside YouTube.
            onError: () => live && fail.current(),
          },
        });
      },
      () => live && fail.current(),
    );
    return () => {
      live = false;
      player?.destroy();
    };
  }, [playlist, load]);
  return (
    <section className="now-playing" aria-label="Now playing">
      <p className="now-playing-title">Now playing: the host's playlist</p>
      <div ref={slot} className="now-playing-player" />
    </section>
  );
}
