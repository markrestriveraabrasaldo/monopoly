import { HostMusic, type HostMusicProps } from "./HostMusic";
import { useState, type ReactNode } from "react";
import { TIME_LIMIT_OPTIONS, type Action, type InvitedPlayer, type PublicView } from "@mte/engine";
import { tokenOf } from "../lib/format";
import { useConfirm } from "../components/ConfirmDialog";
import type { Ack } from "../lib/net";
import { RematchAnswers } from "./Rematch";

interface Props {
  pub: PublicView;
  seat: string;
  act: (a: Action) => Promise<Ack>;
  music?: HostMusicProps;
  invited?: InvitedPlayer[] | null;
  /** The tutorial is on, playing or paused. */
  touring?: boolean;
  /** The host's tutorial box, shown right above Start game. */
  tutorial?: ReactNode;
}

export function Lobby({ pub, seat, act, music, invited = null, touring = false, tutorial }: Props) {
  const confirm = useConfirm();
  const isHost = pub.host === seat;
  const [renaming, setRenaming] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  /** Starting ends the tutorial at once and it can't play during a game, so the host is asked first. */
  const start = async () => {
    const ok =
      !touring ||
      (await confirm("Stop the tutorial and start the game?", {
        body: "The tutorial can't be played again once the game starts.",
        confirmLabel: "Start game",
        cancelLabel: "Keep watching",
      }));
    if (ok) await act({ type: "start" });
  };
  const people = (
    <>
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
    </>
  );
  const settings = (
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
  );
  if (invited)
    return (
      <>
        <RematchAnswers pub={pub} seat={seat} invited={invited} start={() => void start()} touring={touring} tutorial={isHost ? tutorial : null} change={(nickname, token) => act({ type: "changeMe", nickname, token })} />
        <div className="panel rematch-settings">
          <h2>Game settings</h2>
          <p>{isHost ? "Kept from the last game. Change them here if you like." : "Kept from the last game. The host can change them."}</p>
          {settings}
          {isHost && pub.players.length > 1 && (
            <details>
              <summary>Change a name or remove someone</summary>
              {people}
            </details>
          )}
          {isHost && music && <HostMusic {...music} />}
        </div>
      </>
    );
  return (
    <div className="panel">
      <h2>Lobby</h2>
      <p>{isHost ? "You're the host. Start when everyone has joined." : "Waiting for the host to start the game."}</p>
      {people}
      {settings}
      {isHost && music && <HostMusic {...music} />}
      {isHost && tutorial}
      {isHost && (
        <button className={touring ? "big" : "primary big"} type="button" disabled={pub.players.length < 2} onClick={() => void start()}>
          Start game ({pub.players.length} players)
        </button>
      )}
    </div>
  );
}
