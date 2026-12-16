import { useState } from "react";
import type { MusicCommand, NowPlaying } from "@mte/engine";
import { PLAYLIST_TITLE, SKIPPED } from "../board/BoardMusic";
import { youtubeLink } from "../lib/playlist";
import { SettingRow } from "../components/SettingRow";
import { fromLevel, shownLevel, Volume } from "../components/Volume";
import { Icon } from "../components/Icon";

export interface HostMusicProps {
  music: { on: boolean; playlist: string | null; level?: number } | null;
  send: (m: { on?: boolean; level?: number; playlist?: string | null; song?: string }) => void;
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
    const found = youtubeLink(link);
    if (!found) {
      const shown = link.trim().length > 80 ? `${link.trim().slice(0, 80)}…` : link.trim();
      return setError(`No YouTube playlist or song found in "${shown}". Paste a YouTube playlist or song link.`);
    }
    setError(null);
    setLink("");
    send({ ...found, on: true });
  };
  return (
    <section className="settings-card host-music" aria-label="Board music">
      <h3 className="settings-card-title">
        <Icon name="music" /> Music
      </h3>
      <SettingRow title="Music on the board" hint={music.playlist ? "Your YouTube songs" : "The game's own tune"} wide>
        <Volume label="Music volume" level={shownLevel(music)} onChange={(n) => send(fromLevel(n))} />
      </SettingRow>
      {music.playlist && (
        <div className="host-now-playing" aria-label="Now playing on the board">
          <span className="np-label">{PLAYLIST_TITLE}</span>
          <span className="np-title">{nowPlaying?.title || "Starting on the board…"}</span>
          {nowPlaying?.artist && <span className="np-artist">{nowPlaying.artist}</span>}
          {nowPlaying?.skipped && <p className="note">{SKIPPED}</p>}
          {!music.on && <p className="note">Music is off, so the board plays this without sound.</p>}
          {music.on && nowPlaying?.needsTap && <p className="note">The board's browser started it muted. Tap the board once to hear it.</p>}
          {control && (
            <div className="np-controls">
              <button type="button" aria-label="Previous song" onClick={() => control("previous")}>
                <Icon name="previous" /> Back
              </button>
              <button type="button" aria-label={nowPlaying?.playing ? "Pause" : "Play"} onClick={() => control(nowPlaying?.playing ? "pause" : "play")}>
                {nowPlaying?.playing ? (
                  <>
                    <Icon name="pause" /> Pause
                  </>
                ) : (
                  <>
                    <Icon name="play" /> Play
                  </>
                )}
              </button>
              <button type="button" aria-label="Next song" onClick={() => control("next")}>
                <Icon name="next" /> Next
              </button>
            </div>
          )}
        </div>
      )}
      {music.playlist ? (
        <p className="setting-hint" role="status">
          The board is playing your YouTube playlist.
        </p>
      ) : (
        <p className="setting-hint">Paste a YouTube playlist link, or one song's link for a mix that starts with it. Only you, the host, can change it.</p>
      )}
      <form className="playlist-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="playlist-link">
          YouTube playlist link
        </label>
        <input id="playlist-link" type="url" inputMode="url" placeholder="Paste a YouTube link" value={link} onChange={(e) => setLink(e.target.value)} />
        <button type="submit" className="primary" disabled={!link.trim()}>
          {music.playlist ? "Change playlist" : "Play on the board"}
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {music.playlist && (
        <button type="button" className="link-button" onClick={() => send({ playlist: null })}>
          Use the game's music instead
        </button>
      )}
    </section>
  );
}
