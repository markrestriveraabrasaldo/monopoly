import { useCallback, useEffect, useMemo, useState } from "react";
import type { MusicCommand } from "@mte/engine";
import { ConfirmProvider } from "../components/ConfirmDialog";
import { formatClock, useCountdown } from "../components/Countdown";
import { gameClockRunning, turnTimerRunning } from "../lib/clocks";
import { describeEvent, nameOf, reasonText } from "../lib/format";
import type { Hello } from "../lib/net";
import { go } from "../lib/routes";
import { seatStore } from "../lib/storage";
import { useReducedMotion } from "../lib/useReducedMotion";
import { useRoom } from "../lib/useRoom";
import { Hand } from "./Hand";
import { OpeningRoll } from "./OpeningRoll";
import { JoinScreen } from "./JoinScreen";
import { Lobby } from "./Lobby";
import { Manage } from "./Manage";
import { RejoinPrompt } from "./RejoinPrompt";
import { RejoinScreen } from "./RejoinScreen";
import { GoingOut, PhoneMomentCard, ResultScreen, usePhoneMoment } from "./Moments";
import { Session } from "./Session";
import { PHONE_TABS } from "./tabs";
import { TutorialCard } from "./TutorialCard";
import { Trade } from "./Trade";
import { PropertyCard } from "./PropertyCard";
import type { Tab } from "./types";
import { OfferNotice, useOfferArrivals } from "./OfferNotice";
import { TurnSign } from "./TurnSign";
import { useTurnPulse } from "./useTurnPulse";
import { Icon } from "../components/Icon";

export function PhoneApp({ roomId, joinSecret, moveCode }: { roomId: string; joinSecret?: string; moveCode?: string }) {
  const hello: Hello | null = useMemo(() => {
    const stored = seatStore.get(roomId);
    if (moveCode) return { transfer: moveCode };
    if (stored) return { seat: stored };
    if (joinSecret) return { join: joinSecret };
    return null;
    // Decided once, when the page opens.
  }, [roomId, joinSecret, moveCode]);
  const room = useRoom(roomId, hello);
  const [tab, setTab] = useState<Tab>("hand");
  const [card, setCard] = useState<number | null>(null);
  const closeCard = useCallback(() => setCard(null), []);
  const [joinError, setJoinError] = useState<string | null>(null);

  // A new seat secret (after joining or moving phones) is saved on this device only.
  const seated = room.messages.filter((m) => m.t === "seated").at(-1);
  useEffect(() => {
    if (seated && seated.t === "seated") {
      seatStore.set(roomId, seated.seatSecret);
      room.conn?.setHello({ seat: seated.seatSecret });
      go(`#/play/${encodeURIComponent(roomId)}`);
    }
  }, [seated, roomId, room.conn]);

  useEffect(() => {
    if (room.fatal === "seat_invalid") seatStore.clear(roomId);
  }, [room.fatal, roomId]);

  useEffect(() => {
    if (room.lastError) setJoinError(room.lastError.reason);
  }, [room.lastError]);

  const transferMsg = room.messages.filter((m) => m.t === "transferCode").at(-1);
  const transfer = transferMsg && transferMsg.t === "transferCode" ? { seat: transferMsg.seat, code: transferMsg.code, expiresAt: transferMsg.expiresAt } : null;

  const pub = room.snap?.public ?? null;
  const priv = room.snap?.private ?? null;
  const receivedAt = room.snap?.receivedAt ?? Date.now();
  const turnMs = useCountdown(pub?.clocks.turnRemainingMs ?? null, receivedAt, pub ? turnTimerRunning(pub) : false);
  const gameMs = useCountdown(pub?.clocks.gameRemainingMs ?? null, receivedAt, pub ? gameClockRunning(pub) : false);
  const reduce = useReducedMotion();
  const [moment, closeMoment] = usePhoneMoment(room.snap);
  // Confetti on the result screen only for a phone that saw the game end live, not one opened afterwards.
  const phase = pub?.phase;
  const [sawEnd, setSawEnd] = useState<"live" | "late" | null>(null);
  if (phase === "ended" && sawEnd === null) setSawEnd(room.snap?.fresh ? "late" : "live");
  if (phase && phase !== "ended" && sawEnd !== null) setSawEnd(null);

  // When the last opening roll settles who goes first, this phone keeps the dice up until they land, then shows
  // the turn order before the game screen. Tracked during render so the dice screen is never unmounted mid-roll.
  const inOpening = !!pub?.opening;
  const [wasOpening, setWasOpening] = useState(inOpening);
  const [showOrder, setShowOrder] = useState(false);
  if (wasOpening !== inOpening) {
    setWasOpening(inOpening);
    setShowOrder(!inOpening && pub?.phase === "playing");
  }

  // The first turn starts for its player once the turn order has been shown.
  const myTurn = pub && priv ? pub.phase === "playing" && pub.turn?.player === priv.seat && !inOpening && !showOrder : null;
  const { pulse, sign } = useTurnPulse(myTurn, reduce);
  const { arrivals, shield } = useOfferArrivals(priv, sign);

  if (!hello) return <Message text="Scan the QR code on the board to join." />;
  if (room.fatal) return <Message text={reasonText(room.fatal)} />;
  if (room.status === "unreachable" && !pub && !room.rejoinOptions) return <Message text={UNREACHABLE} />;

  if (room.conn && room.role === "joiner" && room.rejoinOptions) {
    return (
      <main className="phone">
        <RejoinScreen
          options={room.rejoinOptions}
          pending={room.rejoinPending}
          error={room.rejoinPending ? null : joinError}
          onPick={(seat) => {
            setJoinError(null);
            room.conn!.send({ t: "rejoin", seat });
          }}
        />
      </main>
    );
  }

  if (!room.conn || room.status === "connecting" || !pub)
    return <Message text={room.conn && room.conn.attempts > 1 ? `Connecting… (try ${room.conn.attempts})` : "Connecting…"} />;

  const act = room.conn.act.bind(room.conn);
  const hostMusic = {
    music: room.music,
    send: (m: { on?: boolean; playlist?: string | null }) => room.conn!.send({ t: "music", ...m }),
    nowPlaying: room.nowPlaying,
    control: (cmd: MusicCommand) => room.conn!.send({ t: "musicControl", cmd }),
  };
  const name = nameOf(pub);

  if (room.role === "joiner" || !priv) {
    return (
      <main className="phone">
        <JoinScreen pub={pub} serverError={joinError} onJoin={(nickname, token) => room.conn!.send({ t: "join", nickname, token })} />
      </main>
    );
  }

  if (pub.phase === "lobby") {
    return (
      <main className="phone">
        <ConnectionBar status={room.status} />
        <Lobby pub={pub} seat={priv.seat} act={act} music={hostMusic} />
        {room.tutorial && <TutorialCard t={room.tutorial} isHost={pub.host === priv.seat} send={(m) => room.conn!.send(m)} />}
      </main>
    );
  }

  const me = pub.players.find((p) => p.id === priv.seat);
  const waiting = priv.offers.filter((o) => o.to === priv.seat).length;
  const props = { pub, priv, act, point: room.conn.point.bind(room.conn), openCard: setCard, goTo: setTab };
  // The result and going-out screens fill the phone, with nothing above them.
  const fullScreen = (pub.phase === "ended" && pub.endReason !== "newGame") || (pub.phase === "playing" && !!me && !me.inGame);
  return (
    <ConfirmProvider>
      <main className={`phone${pulse ? " my-turn" : ""}`}>
        <ConnectionBar status={room.status} />
        {pub.host === priv.seat && (
          <RejoinPrompt pub={pub} requests={room.rejoinRequests} answer={(requestId, allow) => room.conn!.send({ t: "rejoinAnswer", requestId, allow })} />
        )}
        {!fullScreen && (
          <header className="phone-top">
            <span>{me?.nickname}</span>
            {turnMs !== null && pub.phase === "playing" && <span aria-label="Turn timer"><Icon name="timer" /> {formatClock(turnMs)}</span>}
            {gameMs !== null && pub.phase === "playing" && <span aria-label="Game clock">{formatClock(gameMs)} left</span>}
          </header>
        )}
        {pub.paused && <p className="banner">The host paused the game.</p>}
        {pub.finalTurn && pub.phase === "playing" && <p className="banner">Time's up: this is the final turn.</p>}
        {moment && pub.phase === "playing" && <PhoneMomentCard moment={moment} onClose={closeMoment} />}
        {room.snap?.events
          .filter((e) => e.type === "cardDrawn" && e.player === priv.seat)
          .map((e, i) => (
            <p className="banner" key={i}>
              {describeEvent(e, name)}
            </p>
          ))}
        {pub.phase === "ended" && pub.endReason === "newGame" ? (
          <section className="panel closed-game" role="alert">
            <h2>{pub.closedBy === "board" ? "The board started a new game" : `${name(pub.closedBy)} (host) started a new game`}</h2>
            <p>This game is over. Scan the new QR code on the board to join the next one.</p>
          </section>
        ) : pub.phase === "ended" ? (
          <ResultScreen pub={pub} seat={priv.seat} celebrate={sawEnd === "live"} reduce={reduce} />
        ) : me && !me.inGame ? (
          <GoingOut pub={pub} seat={priv.seat} />
        ) : pub.opening || showOrder ? (
          <OpeningRoll {...props} onDone={() => setShowOrder(false)} />
        ) : (
          <>
            {tab !== "trade" && !sign && <OfferNotice pub={pub} priv={priv} arrivals={arrivals} reduce={reduce} onOpen={() => setTab("trade")} />}
            {tab === "hand" && <Hand {...props} />}
            {tab === "manage" && <Manage {...props} />}
            {tab === "trade" && <Trade {...props} />}
            {tab === "options" && (
              <Session
                {...props}
                roomId={roomId}
                transfer={transfer}
                requestTransfer={(seat) => room.conn!.send({ t: "transfer", seat })}
                sound={room.sound}
                setSound={(on) => room.conn!.send({ t: "sound", on })}
                motion={room.motion}
                setMotion={(level) => room.conn!.send({ t: "motion", level })}
                music={hostMusic}
                hostLang={room.tutorial?.langChosen ? room.tutorial.lang : null}
              />
            )}
            <nav className="tabs" aria-label="Phone sections">
              {PHONE_TABS.map(([id, label]) => (
                <button key={id} type="button" aria-current={tab === id} onClick={() => setTab(id)}>
                  {label}
                  {id === "trade" && waiting > 0 && (
                    <>
                      {" "}
                      <span className="tab-count" aria-label={`${waiting} waiting`}>{waiting}</span>
                    </>
                  )}
                </button>
              ))}
            </nav>
            {sign && me && <TurnSign token={me.token} reduce={reduce} />}
            {shield && tab !== "trade" && <div className="tap-shield" aria-hidden="true" />}
            {card !== null && <PropertyCard index={card} {...props} onClose={closeCard} />}
          </>
        )}
      </main>
    </ConfirmProvider>
  );
}

const UNREACHABLE = "Can't reach the game. Check that this phone is on the same Wi-Fi as the board. This page keeps trying on its own.";

function ConnectionBar({ status }: { status: string }) {
  if (status === "open") return null;
  return (
    <p className="banner warn" role="status">
      {status === "unreachable" ? UNREACHABLE : "Reconnecting…"}
    </p>
  );
}

function Message({ text }: { text: string }) {
  return (
    <main className="phone">
      <p className="panel center">{text}</p>
    </main>
  );
}
