import { Icon } from "../components/Icon";
import { useEffect, useRef, useState } from "react";
import { AWAKE_SPOT } from "../lib/keepAwake";
import { isTv } from "../lib/screenInfo";
import { NORMAL_LEVEL, type MusicCommand, type NowPlaying } from "@mte/engine";
import { loudness } from "../sound/volume";
import { leaveVideo } from "../lib/remote";
import { sharedMusic, type Music } from "../sound/music";
import { DUCK_SHARE, isDucked, onDuck } from "../sound/duck";
import { EARLY_END, logSkip, whyStopped } from "./songLog";

/** The parts of YouTube's IFrame API player this screen uses. */
interface YtPlayer {
  setVolume(v: number): void;
  pauseVideo(): void;
  nextVideo(): void;
  previousVideo(): void;
  getVideoData?(): { title?: string; author?: string };
  setLoop(on: boolean): void;
  playVideo(): void;
  mute(): void;
  unMute(): void;
  getPlayerState?(): number;
  getPlaylist?(): string[] | null;
  getPlaylistIndex?(): number;
  getCurrentTime?(): number;
  getDuration?(): number;
  loadPlaylist?(ids: string[], index: number, seconds: number): void;
  cuePlaylist?(ids: string[], index: number, seconds: number): void;
  destroy(): void;
}
interface YtApi {
  Player: new (
    el: HTMLElement,
    opts: {
      host: string;
      width: number;
      height: number;
      videoId?: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady?: (e: { target: YtPlayer }) => void;
        onError?: (e: { data: number }) => void;
        onAutoplayBlocked?: () => void;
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

/** Playlist volume (0 to 100) at the normal level: background, under the game's effects. At the top level it is 99. */
export const PLAYLIST_VOLUME = 35;
const volumeAt = (level: number): number => Math.min(100, Math.round(PLAYLIST_VOLUME * loudness(level) * (isDucked() ? DUCK_SHARE : 1)));

/** Songs in a row that may refuse to play on the board before the playlist gives way to the game's own tune. */
export const MAX_SKIPS = 5;
/** A song that ends this many seconds or more before its length was cut short. */
const EARLY_SECONDS = 10;

/** The mini player's title. */
export const PLAYLIST_TITLE = "Marikina Medley";

/** Why another song plays than the one in the host's link. */
export const SKIPPED = "YouTube doesn't let that song play here, so another one plays.";

/** A pause this close before a tip starts was the TV's doing: some TVs play only one sound source at a time. */
export const TIP_PAUSE_MS = 1500;

/** How long the board waits for a first song before it says YouTube may not play on a Wi-Fi address. */
export const NO_SONG_HINT_MS = 10_000;

/** A board opened from a laptop's address on the Wi-Fi (not localhost, not https), where YouTube often won't play. */
export function onLocalNetwork(loc: Pick<Location, "protocol" | "hostname">): boolean {
  return loc.protocol === "http:" && loc.hostname !== "localhost" && loc.hostname !== "127.0.0.1";
}

/**
 * YouTube says when the browser blocks sound. If it says nothing and no song started after this long, the board
 * plays muted too. A TV can need several seconds for a song, and that is no reason to mute it.
 */
export const AUTOPLAY_WAIT_MS = 10_000;

/** After turning the sound on without a tap: a browser that forbids it has stopped the song by now. */
export const SOUND_CHECK_MS = 1000;

/**
 * Where the host's list was when a screen of the game closed. The QR page, the tutorial and the game each have a
 * player of their own, and a player cannot move between them, so the next one goes on from here. The song ids are
 * kept too, because YouTube puts a Mix in another order each time.
 */
let place: { link: string; ids: string[]; index: number; seconds: number; play: boolean } | null = null;
/** The host took the list away: the same link starts from its beginning next time. */
export const forgetPlace = (): void => void (place = null);

function keepPlace(link: string, p: YtPlayer | null, play: boolean): void {
  const ids = p?.getPlaylist?.();
  const index = p?.getPlaylistIndex?.() ?? -1;
  if (ids?.length && index >= 0 && index < ids.length) place = { link, ids, index, seconds: Math.floor(p?.getCurrentTime?.() ?? 0), play };
}

/**
 * A paused YouTube player still holds a TV's only video player, and the screen saver comes. So on a TV it is put
 * away after this long, before the silent video that keeps the TV awake starts (AFTER_YOUTUBE_MS).
 */
export const PUT_AWAY_MS = 10_000;

export interface BoardMusicProps {
  on: boolean;
  playlist: string | null;
  /** The song the host's link points to; the list starts with it. */
  song?: string;
  /** The room's music level, 1 to 10. */
  level?: number;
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
export function BoardMusic({ on, playlist, song, level = NORMAL_LEVEL, command = null, onReport, music = sharedMusic(), load = loadYouTube }: BoardMusicProps) {
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const link = `${playlist}/${song ?? ""}`;
  const failed = !!playlist && failedFor === link;
  // With music off the player stays and goes on without sound.
  const youtube = !!playlist && !failed;

  useEffect(() => music.setLevel(level), [music, level]);
  useEffect(() => {
    music.set(on && !youtube);
  }, [on, youtube, music]);

  if (!youtube) return null;
  return <YouTubeCard playlist={playlist!} startWith={song} level={on ? level : 0} load={load} command={command} onReport={onReport} onFail={() => {
        setFailedFor(link);
        onReport?.({ title: "", artist: "", playing: false, needsTap: false });
      }} />;
}

function YouTubeCard({
  playlist,
  startWith,
  level,
  load,
  command,
  onReport,
  onFail,
}: {
  playlist: string;
  startWith?: string;
  /** 0 while music is off. */
  level: number;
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
  const [skipped, setSkipped] = useState(false);
  // Whether someone wants music now, and when the player last went quiet without anyone asking.
  const loud = useRef(level);
  useEffect(() => {
    loud.current = level;
    playerRef.current?.setVolume(volumeAt(level));
  }, [level]);
  const wanted = useRef(true);
  const quietSince = useRef<number | null>(null);
  // Plays muted, and turns the sound on if the browser lets it, which it does once someone has used this page.
  const muted = useRef(false);
  const tried = useRef(false);
  const check = useRef<ReturnType<typeof setTimeout>>(undefined);
  const playMuted = (p: YtPlayer) => {
    muted.current = true;
    p.mute();
    p.playVideo();
    setNeedsTap(true);
  };
  const trySound = (p: YtPlayer) => {
    muted.current = false;
    p.unMute();
    p.playVideo();
    clearTimeout(check.current);
    check.current = setTimeout(() => {
      if (playerRef.current !== p) return;
      if (p.getPlayerState?.() === 1 || !wanted.current) setNeedsTap(false);
      else playMuted(p);
    }, SOUND_CHECK_MS);
  };
  // The list whose paused player was put away. The song and the second are kept in `place`.
  const link = `${playlist}/${startWith ?? ""}`;
  const [awayFor, setAwayFor] = useState<string | null>(null);
  const away = awayFor === link;
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!paused || away || !isTv(navigator.userAgent)) return;
    const t = setTimeout(() => setAwayFor(link), PUT_AWAY_MS);
    return () => clearTimeout(t);
  }, [paused, away, link]);
  /** Brings the player back where it was, or a song further or back. */
  const bringBack = (step = 0) => {
    if (place?.link === link) {
      const n = place.ids.length;
      place = { ...place, play: true, ...(step && { index: (place.index + step + n) % n, seconds: 0 }) };
    }
    setAwayFor(null);
  };
  // A song someone moved on from by hand is not listed as stopped early.
  const byHand = useRef(false);
  const skip = (step: 1 | -1) => {
    byHand.current = true;
    if (away) return bringBack(step);
    if (step > 0) playerRef.current?.nextVideo();
    else playerRef.current?.previousVideo();
  };
  const ask = (play: boolean) => {
    wanted.current = play;
    if (away) return play ? bringBack() : undefined;
    if (play && muted.current && playerRef.current) return trySound(playerRef.current);
    if (play) playerRef.current?.playVideo();
    else playerRef.current?.pauseVideo();
  };

  useEffect(() => {
    if (away) return;
    let player: YtPlayer | null = null;
    let live = true;
    let misses = 0;
    let started = false;
    // The song that already had its one more try, by its place in the list.
    let retried = -1;
    let playingAt = -1;
    const from = place?.link === link ? place : null;
    wanted.current = from?.play ?? true;
    muted.current = tried.current = false;
    setNeedsTap(false);
    setSkipped(false);
    if (!from) setSong(null);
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
          ...(startWith && !from && { videoId: startWith }),
          playerVars: { ...(!from && { listType: "playlist", list: playlist, autoplay: 1 }), loop: 1, playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: (e) => {
              playerRef.current = e.target;
              e.target.setVolume(volumeAt(loud.current));
              e.target.setLoop(true);
              if (!from) e.target.playVideo();
              else if (from.play) e.target.loadPlaylist?.(from.ids, from.index, from.seconds);
              else e.target.cuePlaylist?.(from.ids, from.index, from.seconds);
              wait = setTimeout(() => {
                if (live && !started && !muted.current && wanted.current) playMuted(e.target);
              }, AUTOPLAY_WAIT_MS);
            },
            // Browsers block sound until someone has used the page. Muted playback is always allowed.
            onAutoplayBlocked: () => {
              if (live && playerRef.current && !muted.current) playMuted(playerRef.current);
            },
            // 1 playing, 2 paused: keep the song name and the buttons in step.
            onStateChange: (e) => {
              if (!live) return;
              setPlaying(e.data === 1);
              // A song that waits where it was paused on the screen before counts too.
              setPaused(e.data === 2 || (e.data === 5 && from?.play === false));
              if (e.data === 5) readSong(e.target);
              if (e.data === 2) quietSince.current = Date.now();
              // 0 ended: a song that ended well before its end was cut short.
              if (e.data === 0) {
                const at = e.target.getCurrentTime?.() ?? 0;
                const length = e.target.getDuration?.() ?? 0;
                if (!byHand.current && length > 0 && at < length - EARLY_SECONDS) logSkip({ title: e.target.getVideoData?.()?.title ?? "A song", at: Math.floor(at), why: EARLY_END });
              }
              if (e.data === 1) {
                const index = e.target.getPlaylistIndex?.() ?? -1;
                if (index !== playingAt) {
                  playingAt = index;
                  byHand.current = false;
                  retried = -1;
                }
                misses = 0;
                started = true;
                wanted.current = true;
                quietSince.current = null;
                readSong(e.target);
                if (muted.current && !tried.current && navigator.userActivation?.hasBeenActive) {
                  tried.current = true;
                  trySound(e.target);
                }
              }
            },
            // 2 bad id, 5 can't play here, 100 not found or private, 101/150 the owner blocks playing outside
            // YouTube. One such song is skipped; if several in a row fail, the game's own tune comes back.
            onError: (e) => {
              if (!live) return;
              const p = playerRef.current;
              const at = Math.floor(p?.getCurrentTime?.() ?? 0);
              const index = p?.getPlaylistIndex?.() ?? -1;
              const ids = p?.getPlaylist?.();
              // A song that broke while it played gets one more try, from the second it stopped.
              if (e.data === 5 && started && p?.loadPlaylist && ids?.length && index >= 0 && retried !== index) {
                retried = index;
                p.loadPlaylist(ids, index, at);
                return;
              }
              logSkip({ title: p?.getVideoData?.()?.title || "A song", at, why: whyStopped(e.data) });
              misses += 1;
              if (startWith && !started && !from) setSkipped(true);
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
      setPlaying(false);
      setPaused(false);
      clearTimeout(wait);
      clearTimeout(check.current);
      if (started) keepPlace(link, playerRef.current, wanted.current);
      playerRef.current = null;
      leaveVideo();
      player?.destroy();
    };
  }, [playlist, startWith, load, link, away]);

  // Quieter while the tutorial narrator speaks. A TV may stop the player for the voice: then it goes on afterwards.
  const tipFrom = useRef(0);
  const back = useRef(() => {});
  back.current = () => {
    if (away) bringBack();
  };
  useEffect(
    () =>
      onDuck((on) => {
        const p = playerRef.current;
        p?.setVolume(volumeAt(loud.current));
        if (on) tipFrom.current = Date.now();
        else if (wanted.current && quietSince.current !== null && quietSince.current >= tipFrom.current - TIP_PAUSE_MS) {
          if (p) p.playVideo();
          else back.current();
        }
      }),
    [],
  );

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
      clearTimeout(check.current);
      muted.current = false;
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
    if (!playerRef.current && !away) return;
    if (command.cmd === "pause") ask(false);
    else if (command.cmd === "play") ask(true);
    else skip(command.cmd === "previous" ? -1 : 1);
  }, [command]);

  // Tell the host's phone what is playing.
  useEffect(() => {
    report.current?.({ title: song?.title ?? "", artist: song?.artist ?? "", playing, needsTap, ...(skipped && { skipped }) });
  }, [song, playing, needsTap, skipped]);

  const p = playerRef.current;
  const off = level === 0;
  return (
    <section className="now-playing" aria-label="Now playing">
      {away ? (
        // Its own box: YouTube's leftovers must not share it.
        <div key="paused" className="now-playing-player put-away" role="status" {...{ [AWAKE_SPOT]: "" }}>
          <span className="put-away-sign">
            <Icon name="pause" />
          </span>
          <strong>Paused</strong>
          <span>Press Play to go on with this song.</span>
        </div>
      ) : (
        <div key="player" ref={slot} className="now-playing-player" />
      )}
      <div className="np-text">
        <span className="np-label">{PLAYLIST_TITLE}</span>
        <span className="np-title">{song?.title ?? "Loading the playlist…"}</span>
        {song?.artist && <span className="np-artist">{song.artist}</span>}
        {skipped && song && (
          <span className="np-tap" role="note">
            {SKIPPED}
          </span>
        )}
        {noSong && !song && (
          <span className="np-tap" role="note">
            YouTube often won't play on a board opened from a Wi-Fi address like this one. Open the board from the online link to hear your playlist.
          </span>
        )}
        {off && (
          <span className="np-tap" role="status">
            Music is off, so this plays without sound.
          </span>
        )}
        {needsTap && !off ? (
          <span className="np-tap" role="status">
            Playing muted. Tap the board to hear it.
          </span>
        ) : (
          <span className="np-buttons">
            <button type="button" aria-label="Previous song" disabled={!p && !away} onClick={() => skip(-1)}>
              <Icon name="previous" /> <span className="np-word">Back</span>
            </button>
            <button type="button" aria-label={playing ? "Pause" : "Play"} disabled={!p && !away} onClick={() => ask(!playing)}>
              <Icon name={playing ? "pause" : "play"} /> <span className="np-word">{playing ? "Pause" : "Play"}</span>
            </button>
            <button type="button" aria-label="Next song" disabled={!p && !away} onClick={() => skip(1)}>
              <Icon name="next" /> <span className="np-word">Next</span>
            </button>
          </span>
        )}
      </div>
    </section>
  );
}
