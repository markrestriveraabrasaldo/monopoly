import { useEffect, useRef, useState } from "react";
import type { MusicCommand, NowPlaying } from "@mte/engine";
import { sharedMusic, type Music } from "../sound/music";
import { DUCK_SHARE, isDucked, onDuck } from "../sound/duck";

/** The parts of YouTube's IFrame API player this screen uses. */
interface YtPlayer {
  setVolume(v: number): void;
  pauseVideo(): void;
  nextVideo(): void;
  previousVideo(): void;
  getVideoData?(): { title?: string; author?: string };
  setShuffle(on: boolean): void;
  setLoop(on: boolean): void;
  playVideo(): void;
  mute(): void;
  unMute(): void;
  getPlayerState?(): number;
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

/**
 * YouTube wants to know which site embeds its player. On the https site the page says its address (only the
 * address; the secrets after # are never sent). A laptop's Wi-Fi address (http://192.168…) is refused by YouTube
 * when it is sent, so there the page keeps sending nothing, as before.
 */
export function referrerFor(loc: Pick<Location, "protocol" | "hostname">): "strict-origin-when-cross-origin" | "no-referrer" {
  return loc.protocol === "https:" ? "strict-origin-when-cross-origin" : "no-referrer";
}

function setReferrerPolicy(): void {
  const meta = document.querySelector('meta[name="referrer"]');
  if (meta) meta.setAttribute("content", referrerFor(location));
}

let api: Promise<YtApi> | null = null;
/** Loads YouTube's IFrame API once, only when a host has set a playlist. */
export function loadYouTube(): Promise<YtApi> {
  const w = window as unknown as { YT?: YtApi & { loaded?: number }; onYouTubeIframeAPIReady?: () => void };
  setReferrerPolicy();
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

/** The mini player's title. */
export const PLAYLIST_TITLE = "Marikina Medley";

/** How long the board waits for a first song before it says YouTube may not play on a Wi-Fi address. */
export const NO_SONG_HINT_MS = 10_000;

/** A board opened from a laptop's address on the Wi-Fi (not localhost, not https), where YouTube often won't play. */
export function onLocalNetwork(loc: Pick<Location, "protocol" | "hostname">): boolean {
  return loc.protocol === "http:" && loc.hostname !== "localhost" && loc.hostname !== "127.0.0.1";
}

/** How long the board waits for the playlist to start with sound before it plays muted and asks for a tap. */
export const AUTOPLAY_WAIT_MS = 2500;

export interface BoardMusicProps {
  on: boolean;
  playlist: string | null;
  /** The host's last play, pause or next. */
  command?: { cmd: MusicCommand; n: number } | null;
  /** Tells the host's phone what is playing. */
  onReport?: (np: NowPlaying) => void;
  music?: Music;
  load?: () => Promise<YtApi>;
}

/**
 * The board's music. With the host's YouTube playlist: a mini player in the sidebar with the song, the artist,
 * pause and next (the host's phone has the same buttons). YouTube asks that its player stays visible at 200 by
 * 200 or more, so the video sits small at its left. Without a playlist, the game's own tune plays and nothing
 * shows. If the playlist can't play here, the game's own tune comes back.
 */
export function BoardMusic({ on, playlist, command = null, onReport, music = sharedMusic(), load = loadYouTube }: BoardMusicProps) {
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const failed = !!playlist && failedFor === playlist;
  const youtube = on && !!playlist && !failed;

  useEffect(() => {
    music.set(on && !youtube);
  }, [on, youtube, music]);

  if (!youtube) return null;
  return <YouTubeCard playlist={playlist!} load={load} command={command} onReport={onReport} onFail={() => setFailedFor(playlist)} />;
}

function YouTubeCard({
  playlist,
  load,
  command,
  onReport,
  onFail,
}: {
  playlist: string;
  load: () => Promise<YtApi>;
  command: { cmd: MusicCommand; n: number } | null;
  onReport?: (np: NowPlaying) => void;
  onFail: () => void;
}) {
  const slot = useRef<HTMLDivElement | null>(null);
  const fail = useRef(onFail);
  fail.current = onFail;
  const report = useRef(onReport);
  report.current = onReport;
  const playerRef = useRef<YtPlayer | null>(null);
  const [song, setSong] = useState<{ title: string; artist: string } | null>(null);
  const [playing, setPlaying] = useState(false);
  // The browser wouldn't start it with sound: it plays muted until someone taps the board.
  const [needsTap, setNeedsTap] = useState(false);
  const [noSong, setNoSong] = useState(false);

  useEffect(() => {
    let player: YtPlayer | null = null;
    let live = true;
    let misses = 0;
    let wait: ReturnType<typeof setTimeout> | undefined;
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
              e.target.setVolume(isDucked() ? PLAYLIST_VOLUME * DUCK_SHARE : PLAYLIST_VOLUME);
              e.target.setShuffle(true);
              e.target.setLoop(true);
              e.target.playVideo();
              // Browsers block sound until someone has touched the page. Muted playback is always allowed.
              wait = setTimeout(() => {
                if (!live || e.target.getPlayerState?.() === 1) return;
                e.target.mute();
                e.target.playVideo();
                setNeedsTap(true);
              }, AUTOPLAY_WAIT_MS);
            },
            // 1 playing, 2 paused: keep the song name and the buttons in step.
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
      clearTimeout(wait);
      playerRef.current = null;
      player?.destroy();
    };
  }, [playlist, load]);

  // Quieter while the tutorial narrator speaks.
  useEffect(() => onDuck((on) => playerRef.current?.setVolume(on ? PLAYLIST_VOLUME * DUCK_SHARE : PLAYLIST_VOLUME)), []);

  // Nothing has played for a while on a Wi-Fi address: say why, since YouTube often refuses those.
  useEffect(() => {
    if (song || !onLocalNetwork(location)) return;
    const t = setTimeout(() => setNoSong(true), NO_SONG_HINT_MS);
    return () => clearTimeout(t);
  }, [song]);

  // Any tap or key on the board turns the sound on.
  useEffect(() => {
    if (!needsTap) return;
    const unlock = () => {
      playerRef.current?.unMute();
      playerRef.current?.playVideo();
      setNeedsTap(false);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [needsTap]);

  // The host's buttons.
  const seen = useRef(command?.n ?? 0);
  useEffect(() => {
    if (!command || command.n === seen.current) return;
    seen.current = command.n;
    const p = playerRef.current;
    if (!p) return;
    if (command.cmd === "pause") p.pauseVideo();
    else if (command.cmd === "play") p.playVideo();
    else if (command.cmd === "previous") p.previousVideo();
    else p.nextVideo();
  }, [command]);

  // Tell the host's phone what is playing.
  useEffect(() => {
    report.current?.({ title: song?.title ?? "", artist: song?.artist ?? "", playing, needsTap });
  }, [song, playing, needsTap]);

  const p = playerRef.current;
  return (
    <section className="now-playing" aria-label="Now playing">
      <div ref={slot} className="now-playing-player" />
      <div className="np-text">
        <span className="np-label">{PLAYLIST_TITLE}</span>
        <span className="np-title">{song?.title ?? "Loading the playlist…"}</span>
        {song?.artist && <span className="np-artist">{song.artist}</span>}
        {noSong && !song && (
          <span className="np-tap" role="note">
            YouTube often won't play on a board opened from a Wi-Fi address like this one. Open the board from the online link to hear your playlist.
          </span>
        )}
        {needsTap ? (
          <span className="np-tap" role="status">
            Playing muted. Tap the board to hear it.
          </span>
        ) : (
          <span className="np-buttons">
            <button type="button" disabled={!p} onClick={() => p?.previousVideo()}>
              Previous song
            </button>
            <button type="button" disabled={!p} onClick={() => (playing ? p?.pauseVideo() : p?.playVideo())}>
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" disabled={!p} onClick={() => p?.nextVideo()}>
              Next song
            </button>
          </span>
        )}
      </div>
    </section>
  );
}
