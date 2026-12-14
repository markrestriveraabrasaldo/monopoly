import { useState } from "react";
import { playlistId } from "../lib/playlist";

export interface HostMusicProps {
  music: { on: boolean; playlist: string | null } | null;
  send: (m: { on?: boolean; playlist?: string | null }) => void;
}

/** Host only: the board's music switch and the YouTube playlist the board plays instead of the game's own music. */
export function HostMusic({ music, send }: HostMusicProps) {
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
