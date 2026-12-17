import { TIME_LIMIT_OPTIONS, type Action, type PublicView } from "@mte/engine";
import { SettingRow } from "../components/SettingRow";

/** What each setting means at the value it has now, for the host and for everyone else. */
export const turnTimerText = (seconds: number): string =>
  seconds ? `Each turn lasts up to ${seconds} seconds. After that the game finishes it, without buying anything.` : "Players can take as long as they want.";
export const timeLimitText = (minutes: number): string =>
  minutes ? `The richest player wins when ${minutes} minutes are over.` : "Play until only one player is left.";
export const auctionsText = (on: boolean): string => (on ? "When a player doesn't buy a place, everyone can bid for it." : "When a player doesn't buy a place, it stays unowned.");

/** The game's settings before it starts: menus for the host, and the same lines without menus for the others. */
export function GameSettings({ pub, isHost, act }: { pub: PublicView; isHost: boolean; act: (a: Action) => void }) {
  const { turnSeconds, timeLimitMinutes, auctions } = pub.settings;
  return (
    <div className="game-settings">
      <SettingRow title="Turn timer" hint={turnTimerText(turnSeconds)}>
        {isHost && (
          <select aria-label="Turn timer" value={turnSeconds} onChange={(e) => act({ type: "setSettings", turnSeconds: Number(e.target.value) })}>
            <option value={0}>Off</option>
            {[30, 60, 90, 120, 180].map((s) => (
              <option key={s} value={s}>
                {s} seconds
              </option>
            ))}
          </select>
        )}
      </SettingRow>
      <SettingRow title="Game time limit" hint={timeLimitText(timeLimitMinutes)}>
        {isHost && (
          <select aria-label="Game time limit" value={timeLimitMinutes} onChange={(e) => act({ type: "setSettings", timeLimitMinutes: Number(e.target.value) })}>
            {TIME_LIMIT_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "No limit" : `${m} minutes`}
              </option>
            ))}
          </select>
        )}
      </SettingRow>
      <SettingRow title="Auctions" hint={auctionsText(auctions)}>
        {isHost && (
          <select aria-label="Auctions" value={auctions ? "on" : "off"} onChange={(e) => act({ type: "setSettings", auctions: e.target.value === "on" })}>
            <option value="on">On</option>
            <option value="off">Off</option>
          </select>
        )}
      </SettingRow>
    </div>
  );
}
