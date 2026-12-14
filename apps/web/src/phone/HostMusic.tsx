import { useState } from "react";
import type { MusicCommand, NowPlaying } from "@mte/engine";
import { PLAYLIST_TITLE } from "../board/BoardMusic";
import { playlistId } from "../lib/playlist";

export interface HostMusicProps {
  music: { on: boolean; playlist: string | null } | null;
  send: (m: { on?: boolean; playlist?: string | null }) => void;
  /** What the board's playlist plays now, as the board says. */
  nowPlaying?: NowPlaying | null;
  /** Play, pause or skip on the board. */
  control?: (cmd: MusicCommand) => void;
}

/** Host only: the board's music switch and the YouTube playlist the board plays instead of the game's own music. */
export function HostMusic({ music, send, nowPlaying = null, control }: HostMusicProps) {
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!music) return null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = playlistId(link);
    if (!id) {
      const shown = link.trim().length > 80 ? `${link.trim().slice(0, 80)}…` : link.trim();
      return setError(`No YouTube playlist or song found in "${shown}". Paste a YouTube playlist or song link.`);
    }
    setError(null);
    setLink("");
    send({ playlist: id, on: true });
  };
  return (
    <section className="host-music" aria-label="Board music">
      <h3>Board music</h3>
      <div className="row wrap">
        <button type="button" aria-pressed={music.on} onClick={() => send({ on: !music.on })}>
          {music.on ? "Board music on" : "Board music off"}
        </button>
      </div>
      {music.playlist ? (
        <>
          <p className="muted" role="status">
            The board is playing your YouTube playlist.
          </p>
          {music.on && (
            <div className="host-now-playing" aria-label="Now playing on the board">
              <span className="np-label">{PLAYLIST_TITLE}</span>
              <span className="np-title">{nowPlaying?.title || "Starting on the board…"}</span>
              {nowPlaying?.artist && <span className="np-artist">{nowPlaying.artist}</span>}
              {nowPlaying?.needsTap && <p className="note">The board's browser started it muted. Tap the board once to hear it.</p>}
              {control && (
                <div className="np-controls">
                  <button type="button" aria-label="Previous song" onClick={() => control("previous")}>
                    ⏮ Back
                  </button>
                  <button type="button" aria-label={nowPlaying?.playing ? "Pause" : "Play"} onClick={() => control(nowPlaying?.playing ? "pause" : "play")}>
                    {nowPlaying?.playing ? "⏸ Pause" : "▶ Play"}
                  </button>
                  <button type="button" aria-label="Next song" onClick={() => control("next")}>
                    Next ⏭
                  </button>
                </div>
              )}
            </div>
          )}
          <button type="button" onClick={() => send({ playlist: null })}>
            Use the game's music instead
          </button>
        </>
      ) : (
        <p className="muted">The board plays the game's own music. Paste a YouTube playlist link to play your own songs instead, or a song's link to play a mix that starts with it. Only you, the host, can change it.</p>
      )}
      <form className="row wrap" onSubmit={submit}>
        <label className="sr-only" htmlFor="playlist-link">
          YouTube playlist link
        </label>
        <input id="playlist-link" type="url" inputMode="url" placeholder="YouTube playlist link" value={link} onChange={(e) => setLink(e.target.value)} />
        <button type="submit" disabled={!link.trim()}>
          {music.playlist ? "Change playlist" : "Play on the board"}
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
