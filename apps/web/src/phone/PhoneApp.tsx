import { useCallback, useEffect, useMemo, useState } from "react";
import type { ClientMessage, MusicCommand } from "@mte/engine";
import { ConfirmProvider } from "../components/ConfirmDialog";
import { formatClock, useCountdown } from "../components/Countdown";
import { gameClockRunning, turnTimerRunning } from "../lib/clocks";
import { nameOf, reasonText } from "../lib/format";
import type { Hello } from "../lib/net";
import { go, goInstead } from "../lib/routes";
import { seatStore } from "../lib/storage";
import { useReducedMotion } from "../lib/useReducedMotion";
import { useInStep } from "../lib/inStep";
import { useRoom } from "../lib/useRoom";
import { Hand } from "./Hand";
import { OpeningRoll } from "./OpeningRoll";
import { JoinScreen } from "./JoinScreen";
import { Lobby } from "./Lobby";
import { Manage } from "./Manage";
import { RejoinPrompt } from "./RejoinPrompt";
import { RejoinScreen } from "./RejoinScreen";
import { GoingOut, PhoneMomentCard, ResultScreen, usePhoneMoment } from "./Moments";
import { heldTokens, RematchAsk, RematchInvite, TvAsk } from "./Rematch";
import { Session } from "./Session";
import { AuctionCard } from "./AuctionCard";
import { PHONE_TABS } from "./tabs";
import { TutorialBox, TutorialCard } from "./TutorialCard";
import { Trade } from "./Trade";
import type { Draft } from "./TradeForm";
import { PropertyCard } from "./PropertyCard";
import type { Tab } from "./types";
import { NewsPops } from "./News";
import { useNews } from "../lib/news";
import { useDrawnCard } from "../lib/drawnCard";
import { usePhoneAwake } from "../lib/keepAwake";
import { usePhoneSounds } from "./usePhoneSounds";
import { OfferNotice, useOfferArrivals } from "./OfferNotice";
import { TurnSign } from "./TurnSign";
import { isApplePhone, pageByName } from "../lib/lanName";
import { useTurnPulse } from "./useTurnPulse";
import { HelpDesk } from "../help/HelpDesk";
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
  // Counts presses, so pressing the tab they are on also closes help.
  const [pressed, setPressed] = useState(0);
  const [card, setCard] = useState<number | null>(null);
  // An offer being written stays here, so another tab, help or a lost connection doesn't lose it.
  const [draft, setDraft] = useState<Draft | null>(null);
  const closeCard = useCallback(() => setCard(null), []);
  const [joinError, setJoinError] = useState<string | null>(null);

  // An iPhone that can't open a live connection to a laptop's number address tries the laptop's name instead.
  // Only while joining: a saved seat belongs to the address it was saved on.
  const cantConnect = !!hello?.join && !room.snap && (room.status === "reconnecting" || room.status === "unreachable");
  useEffect(() => {
    if (!cantConnect || !isApplePhone()) return;
    let live = true;
    void pageByName(location).then((url) => {
      if (live && url) location.replace(url);
    });
    return () => {
      live = false;
    };
  }, [cantConnect]);

  // A new seat secret (after joining or moving phones) is saved on this device only.
  const seated = room.messages.filter((m) => m.t === "seated").at(-1);
  useEffect(() => {
    if (seated && seated.t === "seated") {
      seatStore.set(roomId, seated.seatSecret);
      room.conn?.setHello({ seat: seated.seatSecret });
      go(`#/play/${encodeURIComponent(roomId)}`);
    }
  }, [seated, roomId, room.conn]);

  // The host's phone, or one that said yes, moves to the rematch in this same tab.
  const { rematchSeat, rematchInvite } = room;
  useEffect(() => {
    if (!rematchSeat) return;
    seatStore.set(rematchSeat.roomId, rematchSeat.seatSecret);
    goInstead(`#/play/${encodeURIComponent(rematchSeat.roomId)}`);
  }, [rematchSeat]);
  // Back on the old game's page after joining: straight on to the seat this phone already has.
  const joinedRoom = rematchInvite?.answer === "in" && seatStore.get(rematchInvite.roomId) ? rematchInvite.roomId : null;
  useEffect(() => {
    if (joinedRoom) goInstead(`#/play/${encodeURIComponent(joinedRoom)}`);
  }, [joinedRoom]);
  // After a game the host and the invited players can switch between the rematch and the results.
  const [view, setView] = useState<"results" | "rematch">("results");
  const invitedHere = rematchInvite !== null;
  const [wasInvited, setWasInvited] = useState(false);
  if (invitedHere !== wasInvited) {
    setWasInvited(invitedHere);
    if (invitedHere) setView("rematch");
  }

  // After a game, "New game with same players" on the TV opens the host's rematch screen, where they say yes.
  const { waiting: tvWaits, n: tvAsk } = room.rematchAsk;
  const [tvAsked, setTvAsked] = useState(tvAsk);
  if (tvAsked !== tvAsk && room.snap) {
    setTvAsked(tvAsk);
    if (tvWaits && room.snap.public.phase === "ended") setView("rematch");
  }

  useEffect(() => {
    if (room.fatal === "seat_invalid" || room.fatal === "game_cancelled") seatStore.clear(roomId);
  }, [room.fatal, roomId]);

  useEffect(() => {
    if (room.lastError) setJoinError(room.lastError.reason);
  }, [room.lastError]);

  const transferMsg = room.messages.filter((m) => m.t === "transferCode").at(-1);
  const transfer = transferMsg && transferMsg.t === "transferCode" ? { seat: transferMsg.seat, code: transferMsg.code, expiresAt: transferMsg.expiresAt } : null;

  // After a roll the phone waits for the token on the board, so it does not say where it lands first. The clocks don't wait.
  const { snap, moving } = useInStep(room.snap, room.motion ?? "full");
  const now = room.snap?.public ?? null;
  const pub = snap?.public ?? null;
  const priv = snap?.private ?? null;
  const receivedAt = room.snap?.receivedAt ?? Date.now();
  const turnMs = useCountdown(now?.clocks.turnRemainingMs ?? null, receivedAt, now ? turnTimerRunning(now) : false, now?.clocks.holdMs);
  const gameMs = useCountdown(now?.clocks.gameRemainingMs ?? null, receivedAt, now ? gameClockRunning(now) : false);
  const auctionMs = useCountdown(now?.auction?.endsInMs ?? null, receivedAt, !!now?.auction && !now.paused);
  const reduce = useReducedMotion();
  const [moment, closeMoment] = usePhoneMoment(snap);
  const news = useNews(snap);
  const [drawn, closeDrawn] = useDrawnCard(snap);
  usePhoneAwake(now?.phase === "playing");
  // Confetti on the result screen only for a phone that saw the game end live, not one opened afterwards.
  const phase = pub?.phase;
  const [sawEnd, setSawEnd] = useState<"live" | "late" | null>(null);
  if (phase === "ended" && sawEnd === null) setSawEnd(snap?.fresh ? "late" : "live");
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
  const { arrivals, shield } = useOfferArrivals(priv, !!myTurn);
  const sounds = usePhoneSounds({ turn: sign, offers: arrivals, snap });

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
    send: (m: { on?: boolean; level?: number; playlist?: string | null; song?: string }) => room.conn!.send({ t: "music", ...m }),
    nowPlaying: room.nowPlaying,
    control: (cmd: MusicCommand) => room.conn!.send({ t: "musicControl", cmd }),
  };
  const name = nameOf(pub);

  if (room.role === "joiner" || !priv) {
    return (
      <main className="phone">
        <JoinScreen pub={pub} taken={heldTokens(pub, room.invited)} serverError={joinError} next="The host starts the game when everyone is in." onJoin={(nickname, token) => room.conn!.send({ t: "join", nickname, token })} />
      </main>
    );
  }

  if (pub.phase === "lobby") {
    const tut = room.tutorial;
    // The tutorial's buttons have no answer, so a press made while the phone is offline waits until it is back.
    const send = (m: ClientMessage) => void room.conn!.sendWhenBack(m);
    const offline = room.status !== "open";
    return (
      <ConfirmProvider>
        <main className="phone">
          <ConnectionBar status={room.status} />
          <Lobby pub={pub} seat={priv.seat} act={act} music={hostMusic} invited={room.invited} touring={!!tut?.playing} tutorial={tut && <TutorialBox t={tut} send={send} offline={offline} />} />
          {tut && <TutorialCard t={tut} isHost={pub.host === priv.seat} send={send} />}
        </main>
      </ConfirmProvider>
    );
  }

  const me = pub.players.find((p) => p.id === priv.seat);
  const waiting = priv.offers.filter((o) => o.to === priv.seat).length;
  const props = { pub, priv, act, point: room.conn.point.bind(room.conn), openCard: setCard, goTo: setTab, turnMs };
  // The result and going-out screens fill the phone, with nothing above them.
  const isHost = pub.host === priv.seat;
  const fullScreen = (pub.phase === "ended" && (pub.endReason !== "newGame" || invitedHere)) || (pub.phase === "playing" && !!me && !me.inGame);
  const resultNext = rematchInvite
    ? { title: rematchInvite.cancelled ? "The rematch was cancelled" : `${rematchInvite.from} wants a rematch!`, text: rematchInvite.cancelled ? "Scan the QR code of the next game." : "No need to scan again.", button: rematchInvite.started || rematchInvite.cancelled ? "See" : "Answer", onOpen: () => setView("rematch") }
    : isHost
      ? { title: "One more round?", text: "Call everyone back. Nobody scans again.", button: "Play again", onOpen: () => setView("rematch") }
      : undefined;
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
        {isHost && pub.phase === "playing" && <TvAsk ask={room.rematchAsk} pub={pub} seat={priv.seat} rematch={(confirmed) => room.conn!.rematch(confirmed)} keepPlaying={() => room.conn!.send({ t: "keepPlaying" })} />}
        {pub.paused && <p className="banner">The host paused the game.</p>}
        {pub.finalTurn && pub.phase === "playing" && <p className="banner">Time's up: this is the final turn.</p>}
        {moment && pub.phase === "playing" && <PhoneMomentCard moment={moment} onClose={closeMoment} />}
        {pub.phase === "ended" && rematchInvite && (view === "rematch" || pub.endReason === "newGame") ? (
          <RematchInvite pub={pub} seat={priv.seat} invite={rematchInvite} refused={room.rematchRefused} answer={(a) => room.conn!.send({ t: "rematchAnswer", ...a })} onResults={() => setView("results")} />
        ) : pub.phase === "ended" && rematchSeat ? (
          <p className="panel center" role="status">
            Opening the rematch…
          </p>
        ) : pub.phase === "ended" && pub.endReason !== "newGame" && isHost && view === "rematch" ? (
          <RematchAsk pub={pub} seat={priv.seat} start={() => room.conn!.rematch()} onResults={() => setView("results")} />
        ) : pub.phase === "ended" && pub.endReason === "newGame" ? (
          <section className="panel closed-game" role="alert">
            <h2>{pub.closedBy === "board" ? "The board started a new game" : `${name(pub.closedBy)} (host) started a new game`}</h2>
            <p>This game is over. Scan the new QR code on the board to join the next one.</p>
          </section>
        ) : pub.phase === "ended" ? (
          <ResultScreen pub={pub} seat={priv.seat} celebrate={sawEnd === "live"} reduce={reduce} next={resultNext} />
        ) : me && !me.inGame ? (
          <GoingOut pub={pub} seat={priv.seat} />
        ) : pub.opening || showOrder ? (
          <OpeningRoll {...props} onDone={() => setShowOrder(false)} />
        ) : (
          <>
            {pub.auction && <AuctionCard key={`${pub.auction.square}-${pub.auction.number}`} pub={pub} priv={priv} act={act} openCard={setCard} ms={now?.auction?.square === pub.auction.square ? (auctionMs ?? 0) : 0} />}
            {tab !== "trade" && !myTurn && <OfferNotice pub={pub} priv={priv} arrivals={arrivals} reduce={reduce} onOpen={() => setTab("trade")} />}
            <HelpDesk
              at={`${tab}-${pressed}`}
              auctions={pub.settings.auctions}
              myTurn={pub.turn?.player === priv.seat}
              hostLang={room.tutorial?.langChosen ? room.tutorial.lang : null}
              goToHand={() => setTab("hand")}
            >
              {tab === "hand" && <Hand {...props} moving={moving} news={news.list} card={drawn} onCloseCard={closeDrawn} />}
              {tab === "manage" && <Manage {...props} />}
              {tab === "trade" && <Trade {...props} draft={draft} setDraft={setDraft} />}
              {tab === "options" && (
                <Session
                  {...props}
                  phoneSounds={sounds}
                  roomId={roomId}
                  transfer={transfer}
                  requestTransfer={(seat) => room.conn!.send({ t: "transfer", seat })}
                  sound={room.sound}
                  soundLevel={room.soundLevel}
                  setSound={(s) => room.conn!.send({ t: "sound", ...s })}
                  motion={room.motion}
                  setMotion={(level) => room.conn!.send({ t: "motion", level })}
                  music={hostMusic}
                  rematch={(confirmed) => room.conn!.rematch(confirmed)}
                />
              )}
            </HelpDesk>
            <nav className="tabs" aria-label="Phone sections">
              {PHONE_TABS.map(([id, label]) => (
                <button key={id} type="button" aria-current={tab === id} onClick={() => { setTab(id); setPressed((n) => n + 1); }}>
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
            {/* Elsewhere a player is busy with something, so only what happened to them pops up. */}
            <NewsPops items={tab === "hand" ? news.pops.filter((i) => !i.onHand) : news.pops.filter((i) => i.mine)} reduce={reduce} />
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
