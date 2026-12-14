import { HostMusic, type HostMusicProps } from "./HostMusic";
import { useState } from "react";
import { TIME_LIMIT_OPTIONS, type Action, type PublicView } from "@mte/engine";
import { tokenOf } from "../lib/format";
import type { Ack } from "../lib/net";

export function Lobby({ pub, seat, act, music }: { pub: PublicView; seat: string; act: (a: Action) => Promise<Ack>; music?: HostMusicProps }) {
  const isHost = pub.host === seat;
  const [renaming, setRenaming] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  return (
    <div className="panel">
      <h2>Lobby</h2>
      <p>{isHost ? "You're the host. Start when everyone has joined." : "Waiting for the host to start the game."}</p>
      <ul className="players">
        {pub.players.map((p) => (
          <li key={p.id}>
            <span className="pl-name">
              <span className="dot" style={{ background: tokenOf(p.token)?.color }} />
              {p.nickname}
              {p.id === pub.host && <span className="tag">host</span>}
              {p.id === seat && <span className="tag">you</span>}
            </span>
            {isHost && p.id !== seat && (
              <span className="row small">
                <button type="button" onClick={() => (setRenaming(p.id), setNewName(p.nickname))}>
                  Rename
                </button>
                <button type="button" onClick={() => act({ type: "kick", seat: p.id })}>
                  Kick
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {renaming && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            act({ type: "rename", seat: renaming, nickname: newName }).then(() => setRenaming(null));
          }}
        >
          <input aria-label="New name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button type="submit">Save</button>
        </form>
      )}
      <div className="settings">
        <label>
          Turn timer
          <select
            disabled={!isHost}
            value={pub.settings.turnSeconds}
            onChange={(e) => act({ type: "setSettings", turnSeconds: Number(e.target.value) })}
          >
            <option value={0}>Off</option>
            {[30, 60, 90, 120, 180].map((s) => (
              <option key={s} value={s}>
                {s} seconds
              </option>
            ))}
          </select>
        </label>
        <label>
          Game time limit
          <select
            disabled={!isHost}
            value={pub.settings.timeLimitMinutes}
            onChange={(e) => act({ type: "setSettings", timeLimitMinutes: Number(e.target.value) })}
          >
            {TIME_LIMIT_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "No limit" : `${m} minutes`}
              </option>
            ))}
          </select>
        </label>
      </div>
      {isHost && music && <HostMusic {...music} />}
      {isHost && (
        <button className="primary big" type="button" disabled={pub.players.length < 2} onClick={() => act({ type: "start" })}>
          Start game ({pub.players.length} players)
        </button>
      )}
    </div>
  );
}
