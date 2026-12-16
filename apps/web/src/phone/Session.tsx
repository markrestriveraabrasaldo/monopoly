import { HelpButton, HelpTopics } from "../help/HelpTopics";
import { HostMusic, type HostMusicProps } from "./HostMusic";
import { useState } from "react";
import { KICK_AFTER_AUTO_TURNS, type MotionLevel, type TutorialLang } from "@mte/engine";
import { SettingRow } from "../components/SettingRow";
import { fromLevel, shownLevel, Volume } from "../components/Volume";
import { useConfirm } from "../components/ConfirmDialog";
import { Qr } from "../components/Qr";
import { moveLink } from "../lib/routes";
import type { PhoneProps } from "./types";
import { reasonText } from "../lib/format";
import type { Ack } from "../lib/net";
import { useSamePlayers } from "./Rematch";
import { useAction } from "./useAction";
import { Icon } from "../components/Icon";
import { PassHost } from "./PassHost";

export interface SessionProps extends PhoneProps {
  /** This phone's own short sounds. */
  phoneSounds?: { on: boolean; set: (on: boolean) => void };
  roomId: string;
  /** The last seat-move code the server sent to this (host) phone. */
  transfer: { seat: string; code: string; expiresAt: number } | null;
  requestTransfer: (seat: string) => void;
  origin?: string;
  /** The room's sound setting, which the host may change. It only affects the board's speakers. */
  sound?: boolean | null;
  /** Its level, 1 to 10. */
  soundLevel?: number;
  setSound?: (s: { on: boolean; level?: number }) => void;
  /** The board's music and the host's playlist. */
  music?: HostMusicProps;
  /** How much the board animates, which the host may change. */
  motion?: MotionLevel | null;
  setMotion?: (level: MotionLevel) => void;
  /** The language the host picked for the tutorial: help starts in it. */
  hostLang?: TutorialLang | null;
  /** Calls everyone to a new game. */
  rematch?: (confirmed: boolean) => Promise<Ack>;
}

const MOTION_CHOICES: { level: MotionLevel; label: string }[] = [
  { level: "full", label: "Full" },
  { level: "simple", label: "Simple" },
  { level: "off", label: "Off" },
];

/** Host moderation plus everyone's own session actions (leave, bankruptcy). */
/** What the host is told before closing the game for a new one. */
export const NEWGAME_BODY =
  "Everyone's phone will say the host started a new game. The board shows a new QR code, and everyone joins again from it. This game can't be continued.";

export function Session({ pub, priv, act, roomId, transfer, requestTransfer, origin = location.origin, sound = null, soundLevel, setSound, music, motion = null, setMotion, goTo, hostLang = null, rematch, phoneSounds }: SessionProps) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const isHost = pub.host === priv.seat;
  const turn = pub.turn;
  const current = pub.players.find((p) => p.id === turn?.player);
  const [showTransfer, setShowTransfer] = useState(false);
  const [help, setHelp] = useState(false);
  // A player can owe money off their own turn too (the fee on inherited mortgaged properties).
  const debt = pub.players.find((p) => p.id === priv.seat)?.debt ?? null;
  const inDebt = debt !== null;
  const canPay = debt?.for === "rent" && priv.cash >= debt.amount;
  const others = pub.players.filter((p) => p.inGame && p.id !== priv.seat);

  const { call: samePlayers, calling, error: callError } = useSamePlayers(pub, priv.seat, rematch);

  if (help) return <HelpTopics auctions={pub.settings.auctions} myTurn={turn?.player === priv.seat} hostLang={hostLang} onClose={() => setHelp(false)} goToHand={() => goTo?.("hand")} />;

  return (
    <section className="panel" aria-label="Game options">
      <HelpButton onClick={() => setHelp(true)} />
      {phoneSounds && (
        <section className="settings-card" aria-label="This phone">
          <h3 className="settings-card-title">This phone</h3>
          <SettingRow title="Phone sounds" hint="For your turn, a trade offer and rent you get. Only on your phone.">
            <div className="segmented" role="radiogroup" aria-label="Phone sounds">
              {[true, false].map((on) => (
                <button key={String(on)} type="button" role="radio" aria-checked={phoneSounds.on === on} onClick={() => phoneSounds.set(on)}>
                  {on ? "On" : "Off"}
                </button>
              ))}
            </div>
          </SettingRow>
        </section>
      )}
      {isHost && (
        <>
          <h2>Host controls</h2>
          <section className="settings-card" aria-label="Game">
            <h3 className="settings-card-title">
              <Icon name="dice" /> Game
            </h3>
            <SettingRow title={pub.paused ? "The game is paused" : "The game is running"} hint={pub.paused ? "Clocks are stopped." : "Pause stops every clock."}>
              {pub.paused ? (
                <button type="button" className="primary" disabled={busy} onClick={() => run({ type: "resume" })}>
                  Resume game
                </button>
              ) : (
                <button type="button" disabled={busy} onClick={() => run({ type: "pause" })}>
                  Pause game
                </button>
              )}
            </SettingRow>
            {current && !current.connected && !pub.auction && (
              <SettingRow title={`${current.nickname} is offline`} hint="Skip so the game goes on.">
                <button type="button" disabled={busy} onClick={() => run({ type: "skipTurn" })}>
                  Skip {current.nickname}'s turn
                </button>
              </SettingRow>
            )}
          </section>
          <section className="settings-card start-over" aria-label="Start over">
            <h3 className="settings-card-title">Start over</h3>
            <p>Ends this game for everyone, with no winner.</p>
            {rematch && (
              <>
                <button type="button" className="primary big" disabled={busy || calling} onClick={() => samePlayers()}>
                  {calling ? "Calling everyone…" : "New game with same players"}
                </button>
                <p className="start-over-hint">Each one gets an invitation, no scanning.</p>
                {callError && (
                  <p className="error" role="alert">
                    {callError}
                  </p>
                )}
              </>
            )}
            <button
              type="button"
              className="big"
              disabled={busy || calling}
              onClick={async () => {
                if (await confirm("Start a new game?", { body: NEWGAME_BODY, confirmLabel: "Start a new game" })) await run({ type: "newGame", confirmed: true });
              }}
            >
              New game with a new QR code
            </button>
            <p className="start-over-hint">For a different group. Everyone scans.</p>
          </section>
          <section className="settings-card" aria-label="Board screen">
            <h3 className="settings-card-title">
              <Icon name="tv" /> Board screen
            </h3>
            {setSound && sound !== null && (
              <SettingRow title="Game sounds" hint="Dice, coins and the voice on the board." wide>
                <Volume label="Game sounds volume" level={shownLevel({ on: sound, level: soundLevel })} onChange={(n) => setSound(fromLevel(n))} />
              </SettingRow>
            )}
            {setMotion && (
              <SettingRow title="Motion" hint="Less motion is easier on some eyes.">
                <div className="segmented" role="radiogroup" aria-label="Board motion">
                  {MOTION_CHOICES.map((c) => (
                    <button key={c.level} type="button" role="radio" aria-checked={(motion ?? "full") === c.level} onClick={() => setMotion(c.level)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </SettingRow>
            )}
          </section>
          {music && <HostMusic {...music} />}
          <PassHost pub={pub} seat={priv.seat} busy={busy} pass={(seat) => run({ type: "handHost", seat })} />
          {others.length > 0 && (
            <h3 className="settings-section-title">Players</h3>
          )}
          <ul className="players settings-card">
            {others.map((p) => (
              <li key={p.id}>
                <span className="pl-name">
                  {p.nickname} {!p.connected && <span className="tag warn">offline</span>}
                  {p.autoPlayedTurns > 0 && <span className="tag">{p.autoPlayedTurns} timed-out</span>}
                </span>
                <span className="pl-actions">
                  {!p.connected && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (await confirm(`Remove ${p.nickname} from the game?`, { body: "Their properties go back to the bank. This can't be undone.", confirmLabel: "Remove" }))
                          await run({ type: "remove", seat: p.id, confirmed: true });
                      }}
                    >
                      Remove
                    </button>
                  )}
                  {p.connected && p.autoPlayedTurns >= KICK_AFTER_AUTO_TURNS && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (await confirm(`Kick ${p.nickname}?`, { body: "Their properties go back to the bank. This can't be undone.", confirmLabel: "Kick" }))
                          await run({ type: "kick", seat: p.id, confirmed: true });
                      }}
                    >
                      Kick
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setShowTransfer(true);
                      requestTransfer(p.id);
                    }}
                  >
                    Move to new phone
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {showTransfer && transfer && (
            <div className="transfer">
              <p>Scan this with {pub.players.find((p) => p.id === transfer.seat)?.nickname}'s new phone. It works once, for 2 minutes.</p>
              <Qr text={moveLink(origin, roomId, transfer.code)} label="Seat move code" size={200} />
              <button type="button" onClick={() => setShowTransfer(false)}>
                Done
              </button>
            </div>
          )}
        </>
      )}
      {!isHost && (
        <section className="settings-card" aria-label="Board settings">
          <h3 className="settings-card-title">
            <Icon name="tv" /> Board settings
          </h3>
          <p className="setting-hint">Only the host, {pub.players.find((p) => p.id === pub.host)?.nickname ?? "the host"}, can change the board's sound, music and motion, pause the game or start a new one.</p>
        </section>
      )}
      <h2>You</h2>
      <div className="settings-card you-actions">
        {canPay && <p className="setting-hint">{reasonText("can_pay")} Press Pay rent in Hand.</p>}
        {inDebt && !canPay && (
          <button
            type="button"
            className="danger"
            disabled={busy || !!pub.auction}
            onClick={async () => {
              if (await confirm("Declare bankruptcy?", { body: "Everything you own goes to who you owe. You're out of the game.", confirmLabel: "Declare bankruptcy" }))
                await run({ type: "declareBankruptcy", confirmed: true });
            }}
          >
            Declare bankruptcy
          </button>
        )}
        <button
          type="button"
          className="danger"
          disabled={busy}
          onClick={async () => {
            if (await confirm("Leave the game?", { body: "Your properties go back to the bank and you can't rejoin.", confirmLabel: "Leave" })) await run({ type: "leave", confirmed: true });
          }}
        >
          Leave game
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
