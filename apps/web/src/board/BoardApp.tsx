import { manilaContent as C, type PublicView } from "@mte/engine";
import { formatClock, useCountdown } from "../components/Countdown";
import { Qr } from "../components/Qr";
import { gameClockRunning, turnTimerRunning } from "../lib/clocks";
import { nameOf, reasonText } from "../lib/format";
import { joinLink } from "../lib/routes";
import { useRoom } from "../lib/useRoom";
import { Results } from "../phone/Results";
import { Board } from "./Board";
import { History, useHistory } from "./History";
import { PlayerList } from "./PlayerList";
import { useMemo } from "react";

export function BoardApp({ roomId, boardSecret, joinSecret, origin = location.origin }: { roomId: string; boardSecret: string; joinSecret: string | null; origin?: string }) {
  const hello = useMemo(() => ({ board: boardSecret }), [boardSecret]);
  const room = useRoom(roomId, hello);
  const pub = room.snap?.public ?? null;
  const lines = useHistory(room.snap?.events, pub);
  const receivedAt = room.snap?.receivedAt ?? Date.now();
  const turnMs = useCountdown(pub?.clocks.turnRemainingMs ?? null, receivedAt, pub ? turnTimerRunning(pub) : false);
  const gameMs = useCountdown(pub?.clocks.gameRemainingMs ?? null, receivedAt, pub ? gameClockRunning(pub) : false);

  if (room.fatal) return <main className="board-page"><p className="panel center">{reasonText(room.fatal)}</p></main>;
  if (!pub) return <main className="board-page"><p className="panel center">Connecting…</p></main>;

  const link = joinSecret ? joinLink(origin, roomId, joinSecret) : null;
  if (pub.phase === "lobby") return <LobbyBoard pub={pub} link={link} />;

  return (
    <main className="board-page">
      {room.status !== "open" && <p className="banner warn">Reconnecting…</p>}
      <div className="board-layout">
        <Board pub={pub}>
          <CenterPanel pub={pub} turnMs={turnMs} gameMs={gameMs} />
        </Board>
        <aside>
          <PlayerList pub={pub} />
          {link && pub.phase === "playing" && <RejoinQr link={link} />}
          <History lines={lines} />
        </aside>
      </div>
    </main>
  );
}

export function LobbyBoard({ pub, link }: { pub: PublicView; link: string | null }) {
  return (
    <main className="board-page lobby-board">
      <h1>{C.title}</h1>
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

export function CenterPanel({ pub, turnMs, gameMs }: { pub: PublicView; turnMs: number | null; gameMs: number | null }) {
  const name = nameOf(pub);
  const current = pub.players.find((p) => p.id === pub.turn?.player);
  if (pub.phase === "ended") return <Results pub={pub} />;
  return (
    <div className="center-panel">
      <h1>{C.title}</h1>
      {pub.paused && <p className="banner">Paused by the host</p>}
      {pub.finalTurn && <p className="banner">Final turn</p>}
      {current && !current.connected && !pub.paused && <p className="banner warn">Waiting for {current.nickname} to reconnect</p>}
      {current && (
        <p className="now-playing">
          Now playing: <strong>{current.nickname}</strong>
        </p>
      )}
      {pub.turn?.lastDice && (
        <div className="dice-big" aria-label="Dice">
          <span>{pub.turn.lastDice[0]}</span>
          <span>{pub.turn.lastDice[1]}</span>
        </div>
      )}
      {pub.turn?.debt && <p className="notice">{current?.nickname} must raise {pub.turn.debt.amount.toLocaleString()} for {name(pub.turn.debt.creditor)}</p>}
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
