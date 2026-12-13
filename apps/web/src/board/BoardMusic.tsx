import { useEffect, useRef, useState } from "react";
import { sharedMusic, type Music } from "../sound/music";

/** The parts of YouTube's IFrame API player this screen uses. */
interface YtPlayer {
  setVolume(v: number): void;
  pauseVideo(): void;
  nextVideo(): void;
  getVideoData?(): { title?: string; author?: string };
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
      events: {
        onReady?: (e: { target: YtPlayer }) => void;
        onError?: (e: { data: number }) => void;
        onStateChange?: (e: { data: number; target: YtPlayer }) => void;
      };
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

/** Songs in a row that may refuse to play on the board before the playlist gives way to the game's own tune. */
export const MAX_SKIPS = 5;

/**
 * The board's music as a mini player in the sidebar: song and artist, with pause and next for the host's
 * YouTube playlist. YouTube asks that its player stays visible at 200 by 200 or more, so the playlist's video
 * sits small at the left of the mini player. If the playlist can't play here, the game's own tune comes back.
 */
export function BoardMusic({ on, playlist, music = sharedMusic(), load = loadYouTube }: { on: boolean; playlist: string | null; music?: Music; load?: () => Promise<YtApi> }) {
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const failed = !!playlist && failedFor === playlist;
  const youtube = on && !!playlist && !failed;

  useEffect(() => {
    music.set(on && !youtube);
  }, [on, youtube, music]);

  // The mini player shows only while the host's playlist plays; otherwise its space goes to the player cards.
  if (!youtube) return null;
  return <YouTubeCard playlist={playlist!} load={load} onFail={() => setFailedFor(playlist)} />;
}

function YouTubeCard({ playlist, load, onFail }: { playlist: string; load: () => Promise<YtApi>; onFail: () => void }) {
  const slot = useRef<HTMLDivElement | null>(null);
  const fail = useRef(onFail);
  fail.current = onFail;
  const playerRef = useRef<YtPlayer | null>(null);
  const [song, setSong] = useState<{ title: string; artist: string } | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    let player: YtPlayer | null = null;
    let live = true;
    let misses = 0;
    const readSong = (p: YtPlayer) => {
      const d = p.getVideoData?.();
      if (d?.title) setSong({ title: d.title, artist: d.author ?? "" });
    };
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
              playerRef.current = e.target;
              e.target.setVolume(PLAYLIST_VOLUME);
              e.target.setShuffle(true);
              e.target.setLoop(true);
              e.target.playVideo();
            },
            // 1 playing, 2 paused: keep the song name and the pause button in step.
            onStateChange: (e) => {
              if (!live) return;
              setPlaying(e.data === 1);
              if (e.data === 1) {
                misses = 0;
                readSong(e.target);
              }
            },
            // 2 bad id, 5 can't play here, 100 not found or private, 101/150 the owner blocks playing outside
            // YouTube. One such song is skipped; if several in a row fail, the game's own tune comes back.
            onError: (e) => {
              if (!live) return;
              misses += 1;
              if (misses >= MAX_SKIPS || e.data === 2 || !playerRef.current) fail.current();
              else playerRef.current.nextVideo();
            },
          },
        });
      },
      () => live && fail.current(),
    );
    return () => {
      live = false;
      playerRef.current = null;
      player?.destroy();
    };
  }, [playlist, load]);
  const p = playerRef.current;
  return (
    <section className="now-playing" aria-label="Now playing">
      <div ref={slot} className="now-playing-player" />
      <div className="np-text">
        <span className="np-label">Host's playlist</span>
        <span className="np-title">{song?.title ?? "Loading the playlist…"}</span>
        {song?.artist && <span className="np-artist">{song.artist}</span>}
        <span className="np-buttons">
          <button type="button" disabled={!p} onClick={() => (playing ? p?.pauseVideo() : p?.playVideo())}>
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" disabled={!p} onClick={() => p?.nextVideo()}>
            Next song
          </button>
        </span>
      </div>
    </section>
  );
}
