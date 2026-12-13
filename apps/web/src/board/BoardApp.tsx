import { manilaContent as C, type PublicView } from "@mte/engine";
import { useMemo, type CSSProperties } from "react";
import { SquareArt } from "../art";
import { fromPublic, type MotionLevel, type Shown } from "../anim/plan";
import { formatClock, useCountdown } from "../components/Countdown";
import { Qr } from "../components/Qr";
import { gameClockRunning, turnTimerRunning } from "../lib/clocks";
import { money, nameOf, reasonText, setColor } from "../lib/format";
import { joinLink } from "../lib/routes";
import { useRoom } from "../lib/useRoom";
import { Results } from "../phone/Results";
import { Board } from "./Board";
import { History, useHistory } from "./History";
import { PlayerList } from "./PlayerList";
import { useAnimatedBoard } from "./useAnimatedBoard";

export function BoardApp({ roomId, boardSecret, joinSecret, origin = location.origin }: { roomId: string; boardSecret: string; joinSecret: string | null; origin?: string }) {
  const hello = useMemo(() => ({ board: boardSecret }), [boardSecret]);
  const room = useRoom(roomId, hello);
  const latestPub = room.snap?.public ?? null;
  const anim = useAnimatedBoard(room.snap, room.sound);
  const lines = useHistory(room.snap?.events, latestPub);
  const receivedAt = room.snap?.receivedAt ?? Date.now();
  const turnMs = useCountdown(latestPub?.clocks.turnRemainingMs ?? null, receivedAt, latestPub ? turnTimerRunning(latestPub) : false);
  const gameMs = useCountdown(latestPub?.clocks.gameRemainingMs ?? null, receivedAt, latestPub ? gameClockRunning(latestPub) : false);

  if (room.fatal) return <main className="board-page"><p className="panel center">{reasonText(room.fatal)}</p></main>;
  if (!latestPub) return <main className="board-page"><p className="panel center">Connecting…</p></main>;

  const link = joinSecret ? joinLink(origin, roomId, joinSecret) : null;
  if (latestPub.phase === "lobby") return <LobbyBoard pub={latestPub} link={link} />;

  const shown = anim.shown ?? fromPublic(latestPub);
  const pub = shown.pub;
  const controls = (
    <BoardControls
      sound={room.sound !== false}
      onSound={(on) => room.conn?.send({ t: "sound", on })}
      level={anim.level}
      onLevel={anim.setLevel}
      soundBlocked={anim.soundBlocked && room.sound !== false}
      onUnlock={anim.unlockSound}
    />
  );

  return (
    <main className={`board-page${latestPub.paused ? " paused" : ""}`} ref={(el) => void (anim.rootRef.current = el)}>
      {room.status !== "open" && <p className="banner warn">Reconnecting…</p>}
      {anim.slowNotice && <p className="banner">This screen was struggling, so the board switched to simple motion.</p>}
      <div className="board-layout">
        <Board pub={pub}>
          <CenterPanel pub={latestPub} shown={shown} turnMs={turnMs} gameMs={gameMs} latest={lines[0] ?? null} />
        </Board>
        <aside className="sidebar">
          <PlayerList pub={pub} />
          <div className="side-row">
            {link && pub.phase === "playing" && <RejoinQr link={link} />}
            <History lines={lines} />
          </div>
          {controls}
        </aside>
      </div>
      <div className="fx-layer" data-fx aria-hidden="true" />
    </main>
  );
}

export function BoardControls(props: {
  sound: boolean;
  onSound: (on: boolean) => void;
  level: MotionLevel;
  onLevel: (l: MotionLevel) => void;
  soundBlocked: boolean;
  onUnlock: () => void;
}) {
  return (
    <div className="board-controls" role="group" aria-label="Board settings">
      {props.soundBlocked && (
        <button type="button" className="primary" onClick={props.onUnlock}>
          Tap for sound
        </button>
      )}
      <button type="button" aria-pressed={props.sound} onClick={() => props.onSound(!props.sound)}>
        {props.sound ? "Sound on" : "Sound off"}
      </button>
      <label className="motion-pick">
        Motion
        <select value={props.level} onChange={(e) => props.onLevel(e.target.value as MotionLevel)} aria-label="Motion">
          <option value="full">Full</option>
          <option value="simple">Simple</option>
          <option value="off">Off</option>
        </select>
      </label>
    </div>
  );
}

export function LobbyBoard({ pub, link }: { pub: PublicView; link: string | null }) {
  return (
    <main className="board-page lobby-board">
      <h1 className="script-title">{C.title}</h1>
      <div className="lobby-cols">
        <div className="panel center">
          <h2>Scan to join</h2>
          {link ? <Qr text={link} label="Join QR code" size={320} /> : <p>Open this board from the device that created the room to show the join code.</p>}
          <p className="muted">2 to 8 players. The first player to join is the host.</p>
        </div>
        <div className="panel">
          <h2>Players ({pub.players.length}/8)</h2>
          <PlayerList pub={pub} />
          <p className="muted">
            Turn timer: {pub.settings.turnSeconds ? `${pub.settings.turnSeconds} s` : "off"} · Time limit:{" "}
            {pub.settings.timeLimitMinutes ? `${pub.settings.timeLimitMinutes} min` : "none"}
          </p>
        </div>
      </div>
    </main>
  );
}

/**
 * The middle of the board: whose turn it is, the dice, the square just landed on, a drawn card and
 * the latest public payment. Built from the public view only.
 */
export function CenterPanel({ pub, shown, turnMs, gameMs, latest = null }: { pub: PublicView; shown?: Shown; turnMs: number | null; gameMs: number | null; latest?: string | null }) {
  const view = shown ?? fromPublic(pub);
  const stagePub = view.pub;
  const name = nameOf(pub);
  const current = stagePub.players.find((p) => p.id === stagePub.turn?.player);
  if (pub.phase === "ended") return <Results pub={pub} />;
  const dice = stagePub.turn?.lastDice ?? null;
  return (
    <div className="center-panel">
      <h1 className="script-title">{C.title}</h1>
      {pub.paused && <p className="banner">Paused by the host</p>}
      {pub.finalTurn && <p className="banner">Final turn</p>}
      {current && !current.connected && !pub.paused && <p className="banner warn">Waiting for {current.nickname} to reconnect</p>}
      {current && (
        <p className="now-playing turn-banner" data-turn-banner>
          Now playing: <strong>{current.nickname}</strong>
        </p>
      )}
      <div className="stage-row">
        <div className="dice-big" aria-label="Dice" data-dice>
          {dice ? (
            <>
              <Die n={dice[0]} />
              <Die n={dice[1]} />
              <span className="dice-total" aria-label="Dice total">
                {dice[0] + dice[1]}
              </span>
            </>
          ) : (
            <span className="dice-wait">Ready to roll</span>
          )}
        </div>
        {view.landed !== null && <LandedSign index={view.landed} pub={stagePub} payment={view.payment} />}
      </div>
      {view.card && (
        <div className={`card-face deck-${view.card.deck}`} data-card aria-label={`${C.decks[view.card.deck].name} card`}>
          <span className="deck-name">{C.decks[view.card.deck].name}</span>
          <span className="card-text">{view.card.text}</span>
        </div>
      )}
      {view.payment && view.landed === null && <PaymentLine payment={view.payment} pub={stagePub} />}
      {latest && <p className="latest-event">{latest}</p>}
      {pub.turn?.debt && <p className="notice">{name(pub.turn.player)} must raise {money(pub.turn.debt.amount)} for {name(pub.turn.debt.creditor)}</p>}
      <div className="clocks">
        {turnMs !== null && <span aria-label="Turn timer">Turn {formatClock(turnMs)}</span>}
        {gameMs !== null && <span aria-label="Game clock">Game {formatClock(gameMs)}</span>}
      </div>
      {pub.openOffer && (
        <p className="muted">
          {name(pub.openOffer.from)} is negotiating with {name(pub.openOffer.to)}
        </p>
      )}
    </div>
  );
}

function PaymentLine({ payment, pub }: { payment: NonNullable<Shown["payment"]>; pub: PublicView }) {
  const name = nameOf(pub);
  const text = payment.from === "bank" ? `${name(payment.to)} collected ${money(payment.amount)}` : `${name(payment.from)} paid ${money(payment.amount)} to ${name(payment.to)}`;
  return (
    <p className="payment" data-payment>
      {text}
    </p>
  );
}

function LandedSign({ index, pub, payment }: { index: number; pub: PublicView; payment: Shown["payment"] }) {
  const sq = C.squares[index];
  if (!sq) return null;
  const prop = pub.properties[index];
  const owner = prop?.owner ? pub.players.find((p) => p.id === prop.owner) : undefined;
  const color = setColor(index);
  return (
    <div className="landed" data-landed aria-label={`Landed on ${sq.name}`} style={{ "--band": color ?? "transparent" } as CSSProperties}>
      {color && <div className="landed-band" aria-hidden="true" />}
      <div className="landed-name">{sq.name}</div>
      <SquareArt index={index} className="landed-art" />
      {owner && <div className="landed-owner">Owned by {owner.nickname}</div>}
      {payment && <PaymentLine payment={payment} pub={pub} />}
    </div>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function Die({ n }: { n: number }) {
  return (
    <svg className="die" viewBox="0 0 100 100" role="img" aria-label={String(n)}>
      <rect x="4" y="4" width="92" height="92" rx="18" />
      {(PIPS[n] ?? []).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="9" />
      ))}
    </svg>
  );
}

/** During the game the join code only lets original players ask the host to let them back in. */
export function RejoinQr({ link }: { link: string }) {
  return (
    <div className="panel center rejoin-qr">
      <h3>Lost your connection?</h3>
      <Qr text={link} label="Rejoin QR code" size={140} />
      <p className="muted">Scan, tap your name, and the host lets you back in.</p>
    </div>
  );
}
