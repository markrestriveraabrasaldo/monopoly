import { Die } from "../components/Die";
import { Buildings } from "../components/Buildings";
import { FullscreenButton } from "../components/FullscreenButton";
import { useConfirm } from "../components/ConfirmDialog";
import { fromLevel, shownLevel, Volume } from "../components/Volume";
import { setEffectsLevel, setOverYouTube } from "../sound/volume";
import { NewGameButton } from "../components/NewGameButton";
import { BoardMusic, forgetPlace } from "./BoardMusic";
import { useSkippedSongs } from "./songLog";
import { TitleSign } from "./TitleSign";
import { startNewGame } from "../lib/newGame";
import { beforeFirstRoll, boardHint, noteText, oneAway, openingOrder, ordinal } from "../lib/explain";
import { manilaContent as C, MAX_PLAYERS, NORMAL_LEVEL, type InvitedPlayer, type PublicView } from "@mte/engine";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Drawn, SquareArt, TokenArt } from "../art";
import { sleepyTv } from "../art/moments";
import { textOn } from "../art/palette";
import { fromPublic, type MotionLevel, type Note, type Shown } from "../anim/plan";
import { formatClock, useCountdown } from "../components/Countdown";
import { Qr } from "../components/Qr";
import { debtHoldsTurnTimer, gameClockRunning, turnTimerRunning } from "../lib/clocks";
import { money, nameOf, owedTo, PRESINTO, reasonText, setColor, tokenOf, tradingLine, nameLength } from "../lib/format";
import { joinLink } from "../lib/routes";
import { useRoom } from "../lib/useRoom";
import { Celebration, LobbyFlags, MomentLayer, Nudge, TopFlags } from "./Moments";
import { Board } from "./Board";
import { AuctionStage, SoldStage } from "./AuctionStage";
import { PingLayer } from "./PingLayer";
import { History, useHistory } from "./History";
import { ScreenCheck } from "./ScreenCheck";
import { PlayerList } from "./PlayerList";
import { useAnimatedBoard } from "./useAnimatedBoard";
import { useNudge } from "./useNudge";
import { TutorialBoard } from "./Tutorial";
import { useTold } from "../lib/inStep";
import { useKeepAwake } from "../lib/keepAwake";
import { useTips } from "./useTips";
import { forgetGame, rememberGame } from "../lib/lastGame";
import { boardStore } from "../lib/storage";
import { boardHash, go, goInstead } from "../lib/routes";
import { Icon } from "../components/Icon";
import { Opening } from "../components/Opening";
import { listNames } from "../phone/Rematch";

export function BoardApp({ roomId, boardSecret, joinSecret, origin = location.origin }: { roomId: string; boardSecret: string; joinSecret: string | null; origin?: string }) {
  const hello = useMemo(() => ({ board: boardSecret }), [boardSecret]);
  const room = useRoom(roomId, hello);
  const latestPub = room.snap?.public ?? null;
  const anim = useAnimatedBoard(room.snap, room.sound);
  // The host's phone (or this board) set how much the board animates.
  const { setLevel } = anim;
  useEffect(() => {
    if (room.motion) setLevel(room.motion, room.motionChosen > 0);
  }, [room.motion, room.motionChosen, setLevel]);
  // So the start page can offer this game again, and name its winner afterwards.
  useEffect(() => {
    if (joinSecret && !boardStore.get(roomId)) boardStore.set(roomId, { boardSecret, joinSecret });
  }, [roomId, boardSecret, joinSecret]);
  useEffect(() => {
    if (latestPub) rememberGame(roomId, latestPub);
  }, [roomId, latestPub]);
  useEffect(() => {
    if (room.fatal === "room_not_found" || room.fatal === "game_cancelled") forgetGame(roomId);
    // This screen asked for it, so there is nothing to explain here.
    if (room.fatal === "game_cancelled") goInstead("#/");
  }, [roomId, room.fatal]);
  // What the board says in words or by voice waits until the token has got there.
  const told = useTold(room.snap, anim.whenIdle);
  const lines = useHistory(told?.events, told?.public ?? null);
  const nudge = useNudge(latestPub);
  const tip = useTips(told, room.tutorial, room.sound !== false, (t) => room.conn?.send({ t: "tutorialTipPlayed", tip: t }), undefined, undefined, latestPub);
  // YouTube's player keeps a TV awake by itself; without it the silent video does.
  const [videoPlays, setVideoPlays] = useState(false);
  const youtube = !!room.music?.playlist;
  useEffect(() => {
    setEffectsLevel(room.soundLevel);
    return () => setEffectsLevel(NORMAL_LEVEL);
  }, [room.soundLevel]);
  const overYouTube = youtube && videoPlays && !!room.music?.on;
  useEffect(() => {
    setOverYouTube(overYouTube);
    return () => setOverYouTube(false);
  }, [overYouTube]);
  useEffect(() => {
    if (room.music && !room.music.playlist) forgetPlace();
  }, [room.music]);
  useKeepAwake(!!latestPub && !room.fatal, youtube ? (videoPlays ? "playing" : "waiting") : "none", room.snap?.events.length ? room.snap : room.tutorial);
  const receivedAt = room.snap?.receivedAt ?? Date.now();
  // The clocks count down inside their own small parts, so a passing second redraws only their numbers.
  const turnClock: LiveClock = { ms: latestPub?.clocks.turnRemainingMs ?? null, at: receivedAt, running: latestPub ? turnTimerRunning(latestPub) : false, hold: latestPub?.clocks.holdMs ?? 0 };
  const gameClock: LiveClock = { ms: latestPub?.clocks.gameRemainingMs ?? null, at: receivedAt, running: latestPub ? gameClockRunning(latestPub) : false, hold: 0 };
  const [soon, setSoon] = useState(false);
  const { tick: playTick } = anim;
  // The host closed this game from their phone: this screen opens the new game and shows its QR code.
  const hostClosed = latestPub?.endReason === "newGame" && latestPub.closedBy !== "board";
  // The host called everyone to a rematch: this screen opens its lobby.
  const { rematchBoard } = room;
  useEffect(() => {
    if (!rematchBoard) return;
    const { roomId: id, boardSecret: b, joinSecret: j } = rematchBoard;
    boardStore.set(id, { boardSecret: b, joinSecret: j });
    goInstead(boardHash(id, b, j));
  }, [rematchBoard]);
  const [checking, setChecking] = useState(false);
  const closeCheck = useCallback(() => setChecking(false), []);
  const [followFailed, setFollowFailed] = useState(false);
  useEffect(() => {
    if (!hostClosed || rematchBoard) return;
    let live = true;
    startNewGame().catch(() => live && setFollowFailed(true));
    return () => {
      live = false;
    };
  }, [hostClosed, rematchBoard]);

  if (room.fatal)
    return (
      <main className="board-page">
        <div className="panel center closed-game">
          <h2>{reasonText(room.fatal)}</h2>
          <button type="button" className="primary big" onClick={() => go("")}>
            Go to the start page
          </button>
        </div>
      </main>
    );
  // Until the room's state arrives: the opening screen, past "connecting" once this screen is let in.
  if (!latestPub) return <Opening step={room.status === "open" ? 2 : 1} trying={room.conn?.attempts ?? 0} />;

  if (latestPub.endReason === "newGame")
    return (
      <main className="board-page">
        <div className="panel center closed-game">
          <h2>{latestPub.closedBy === "board" ? "Starting a new game…" : `${nameOf(latestPub)(latestPub.closedBy)} (host) started a new game`}</h2>
          {followFailed ? <NewGameButton confirmFirst={false} className="primary big" /> : <p>{rematchBoard ? "Opening the rematch…" : "Opening the new game's QR code…"}</p>}
        </div>
      </main>
    );

  const link = joinSecret ? joinLink(origin, roomId, joinSecret) : null;
  const music: NonNullable<typeof room.music> = room.music ?? { on: true, playlist: null, song: undefined, level: undefined };
  const musicCard = (
    <BoardMusic
      on={music.on}
      playlist={music.playlist}
      song={music.song}
      level={music.level}
      command={room.musicCommand}
      onReport={(np) => {
        setVideoPlays(np.playing);
        room.conn?.send({ t: "nowPlaying", ...np });
      }}
    />
  );
  const setMusic = (on: boolean) => room.conn?.send({ t: "music", on });
  if (latestPub.phase === "lobby" && room.tutorial?.playing)
    return (
      <TutorialBoard
        t={room.tutorial}
        sound={room.sound !== false}
        onStep={(n) => room.conn?.send({ t: "tutorialStep", ...n })}
        onUnlockSound={anim.unlockSound}
        side={musicCard}
      />
    );
  if (latestPub.phase === "lobby")
    return (
      <LobbyBoard
        pub={latestPub}
        link={link}
        invited={room.invited}
        online={room.status === "open"}
        onCancel={() => room.conn?.send({ t: "cancelLobby" })}
        corner={
          <button type="button" className="lobby-music" aria-pressed={music.on} onClick={() => setMusic(!music.on)}>
            {music.on ? "Music on" : "Music off"}
          </button>
        }
      >
        {musicCard}
      </LobbyBoard>
    );

  const shown = anim.shown ?? fromPublic(latestPub);
  const pub = shown.pub;
  // The flags and the strip they hang in are for play only: the winner celebration has its own banner and the full-size board.
  const gameFlags = anim.level === "full" && pub.phase === "playing";
  const controls = (
    <BoardControls
      sound={shownLevel({ on: room.sound !== false, level: room.soundLevel })}
      onSound={(n) => room.conn?.send({ t: "sound", ...fromLevel(n) })}
      level={anim.level}
      onLevel={(l) => {
        anim.setLevel(l);
        room.conn?.send({ t: "motion", level: l });
      }}
      soundBlocked={anim.soundBlocked && room.sound !== false}
      onUnlock={anim.unlockSound}
      host={latestPub.players.find((p) => p.id === latestPub.host) ?? null}
      onSamePlayers={() => room.conn?.send({ t: "askRematch" })}
      samePlayersAsked={room.rematchAsk.waiting}
      onNewGame={() => room.conn?.send({ t: "closeForNewGame" })}
      music={shownLevel(music)}
      onMusic={(n) => room.conn?.send({ t: "music", ...fromLevel(n) })}
      onScreenCheck={() => setChecking(true)}
    />
  );

  return (
    <main className={`board-page motion-${anim.level}${gameFlags ? " has-flags" : ""}${anim.trimmed ? " trimmed" : ""}${latestPub.paused ? " paused" : ""}${anim.shown?.moment?.kind === "celebrate" || anim.shown?.pub.phase === "ended" ? " celebrating" : ""}`} ref={(el) => void (anim.rootRef.current = el)}>
      {room.status !== "open" && <p className="banner warn">Reconnecting…</p>}
      {anim.slowNotice && <p className="banner">This screen was struggling, so the board switched to simple motion. You can choose Full again in Settings.</p>}
      {gameFlags && <TopFlags />}
      <div className="board-layout">
        <Board
          pub={pub}
          lit={shown.note?.kind === "fullColour" ? shown.note.squares : undefined}
          overlay={
            <>
              <MomentLayer shown={shown} level={anim.level} />
              {pub.phase === "playing" && <PingLayer ping={room.pointed} pub={pub} onPing={anim.honk} />}
              {nudge && !shown.moment && (
                <Nudge text={nudge} name={nameOf(latestPub)(latestPub.turn?.player ?? null)} />
              )}
            </>
          }
        >
          <CenterPanel
            soon={soon && !shown.pub.auction}
            pub={{ ...(told?.public ?? latestPub), paused: latestPub.paused }}
            shown={shown}
            latest={lines[0]?.text ?? null}
            auctionClock={latestPub.auction && latestPub.auction.square === shown.pub.auction?.square ? { ms: latestPub.auction.endsInMs, at: receivedAt, running: !latestPub.paused, hold: 0 } : { ms: 0, at: receivedAt, running: false, hold: 0 }}
            turnClock={turnClock}
          />
        </Board>
        <aside className="sidebar">
          <LiveSideHeader turn={turnClock} game={gameClock} onSoon={setSoon} onTick={playTick} />
          <PlayerList pub={pub} latest={told?.public ?? latestPub} moving={rolledSince(told?.public.turn, latestPub.turn)} />
          <div className="side-row">
            <History lines={lines} pub={latestPub} />
            {link && pub.phase === "playing" && <RejoinQr link={link} />}
          </div>
          {musicCard}
          {controls}
        </aside>
      </div>
      {tip && (
        <div className="tip-caption" role="status" aria-label="Tip">
          <span className="tip-label">Tip</span> {tip[room.tutorial?.lang ?? "en"]}
        </div>
      )}
      <div className="route-stripe" aria-hidden="true" />
      <div className="fx-layer" data-fx aria-hidden="true" />
      {checking && <ScreenCheck anim={anim} onClose={closeCheck} />}
      {latestPub.phase === "ended" && (
        <Celebration shown={shown} pub={latestPub} level={anim.level}>
          <p className="rematch-hint">
            <strong>Rematch?</strong> {nameOf(latestPub)(latestPub.host)}, tap Play again on your phone. Nobody scans again.
          </p>
          <NewGameButton confirmFirst={false} className="primary big" onLeave={() => room.conn?.send({ t: "closeForNewGame" })} />
        </Celebration>
      )}
    </main>
  );
}

/** The last stretch of a turn, when the clock turns red and ticks. */
export const SOON_MS = 10_000;

/** The QR page once every seat is taken. */
const FULL_LINE = (host?: string) => `The game is full: six players is the most. ${host} starts the game on their phone.`;

/** Letters in the longest word, which can't wrap. */
const longestWord = (s: string): number => Math.max(...s.split(/\s+/).map((w) => w.length));

/** Whether the player on turn has rolled since the state the board still talks about. */
const rolledSince = (told: PublicView["turn"] | undefined, now: PublicView["turn"]): boolean =>
  !!told && (told.player !== now?.player || told.rolled !== now.rolled || told.doubles !== now.doubles);

const MOTION_WHY: Record<MotionLevel, string> = {
  full: "Full: vehicles drive, coins fly and the winner gets a fiesta.",
  simple: "Simple: vehicles drive, a few coins fly and the winner gets confetti. Best for a slow TV.",
  off: "Off: nothing moves. Words say what happened.",
};

export function BoardControls(props: {
  /** Levels: 0 is off. */
  sound: number;
  onSound: (level: number) => void;
  level: MotionLevel;
  onLevel: (l: MotionLevel) => void;
  soundBlocked: boolean;
  onUnlock: () => void;
  onNewGame?: () => void;
  host?: { nickname: string; connected: boolean } | null;
  onSamePlayers?: () => void;
  /** The host has not answered the question about the same players yet. */
  samePlayersAsked?: boolean;
  music?: number;
  onMusic?: (level: number) => void;
  onScreenCheck?: () => void;
}) {
  // Everything but the sound prompt sits behind one Settings button, so the sidebar stays calm.
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="board-controls" ref={wrap}>
      {props.soundBlocked && (
        <button type="button" className="primary" onClick={props.onUnlock}>
          Tap for sound
        </button>
      )}
      <button type="button" className="settings-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="gear" /> Settings
      </button>
      {open && (
        <div className="settings-pop" role="group" aria-label="Board settings">
          <div className="settings-grid">
            <span className="settings-label">Game sounds</span>
            <Volume label="Game sounds volume" level={props.sound} onChange={props.onSound} />
            {props.onMusic && (
              <>
                <span className="settings-label">Music</span>
                <Volume label="Music volume" level={props.music ?? 0} onChange={props.onMusic} />
              </>
            )}
            {props.onMusic && (
              <>
                <span className="settings-label">Songs skipped</span>
                <SkippedSongs />
              </>
            )}
            <span className="settings-label">Motion</span>
            <span className="segmented" role="radiogroup" aria-label="Motion">
              {(["full", "simple", "off"] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={props.level === l} onClick={() => props.onLevel(l)}>
                  {{ full: "Full", simple: "Simple", off: "Off" }[l]}
                </button>
              ))}
            </span>
            <p className="settings-why">{MOTION_WHY[props.level]}</p>
            <span className="settings-label">Screen</span>
            <FullscreenButton />
            {props.onScreenCheck && (
              <>
                <span className="settings-label">Slow or jumpy?</span>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    props.onScreenCheck!();
                  }}
                >
                  Screen check
                </button>
              </>
            )}
          </div>
          <div className="settings-new">
            {props.host && props.onSamePlayers && <SamePlayersButton host={props.host} waiting={!!props.samePlayersAsked} onAsk={props.onSamePlayers} />}
            <NewGameButton confirmFirst label="New game with a new QR code" onLeave={props.onNewGame} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Songs YouTube skipped or cut short on this board, so a slow TV can be told apart from the playlist. */
function SkippedSongs() {
  const songs = useSkippedSongs();
  if (!songs.length) return <span className="settings-why">No songs were skipped</span>;
  return (
    <ul className="skipped-songs">
      {songs.map((s, i) => (
        <li key={i}>
          <b>{s.title}</b> stopped at {formatClock(s.at * 1000)}. {s.why}.
        </li>
      ))}
    </ul>
  );
}

/** How long the room may take to take the question over before the board says that it got lost. */
export const ASK_WAIT_MS = 4000;

/** The host decides about a rematch, so the board only asks them on their phone. The question waits there for them. */
function SamePlayersButton({ host, waiting, onAsk }: { host: { nickname: string; connected: boolean }; waiting: boolean; onAsk: () => void }) {
  // What became of a press here: on its way, with the room, or lost. Every press says something at once.
  const [press, setPress] = useState<{ is: "sending" | "sent" | "lost"; n: number } | null>(null);
  const sending = press?.is === "sending" ? press.n : 0;
  useEffect(() => {
    if (waiting) setPress((p) => ({ is: "sent", n: p?.n ?? 0 }));
  }, [waiting]);
  useEffect(() => {
    if (!sending) return;
    const t = setTimeout(() => setPress((p) => (p?.is === "sending" ? { ...p, is: "lost" } : p)), ASK_WAIT_MS);
    return () => clearTimeout(t);
  }, [sending]);
  let note: string | null = null;
  if (waiting)
    note = host.connected
      ? `${host.nickname}, answer on your phone. This game goes on until you say yes.`
      : `${host.nickname}'s phone is away. The question is waiting there for when they open the game again.`;
  else if (press?.is === "sending") note = `Asking ${host.nickname}…`;
  else if (press?.is === "lost") note = `The question didn't reach ${host.nickname}. Wait a moment and press again.`;
  // Answered with no while these settings were open.
  else if (press) note = `${host.nickname} wants to keep playing.`;
  return (
    <>
      <button
        type="button"
        className="primary"
        onClick={() => {
          if (!waiting) setPress((p) => ({ is: "sending", n: (p?.n ?? 0) + 1 }));
          onAsk();
        }}
      >
        New game with same players
      </button>
      {note && (
        <span className="new-game-note" role="status">
          {note}
        </span>
      )}
    </>
  );
}

/** Leaves the QR page. Players who already joined are not left waiting: the board asks first, and their phones are told. */
function BackToStart({ n, online, onCancel }: { n: number; online: boolean; onCancel: () => void }) {
  const ask = useConfirm();
  const [failed, setFailed] = useState(false);
  const live = useRef(online);
  live.current = online;
  useEffect(() => {
    if (online) setFailed(false);
  }, [online]);
  const press = async () => {
    if (!n) {
      // Nobody is waiting. Without a connection the empty room goes away by itself.
      if (online) onCancel();
      else go("");
      return;
    }
    const body = `${n === 1 ? "1 player has joined. Their phone" : `${n} players have joined. Their phones`} will say the game was cancelled, and this QR code stops working.`;
    if (!(await ask("Cancel this game?", { body, confirmLabel: "Cancel game", cancelLabel: "Keep waiting", keep: true }))) return;
    if (live.current) onCancel();
    else setFailed(true);
  };
  return (
    <div className="lobby-back">
      <button type="button" onClick={() => void press()}>
        Back to start page
      </button>
      {failed && (
        <p className="error" role="alert">
          Couldn't cancel: this screen is offline. Try again when it reconnects.
        </p>
      )}
    </div>
  );
}

/** The screen everyone looks at while joining: the code, the eight seats and what happens next. */
export function LobbyBoard({ pub, link, invited = null, online = true, onCancel, corner, children }: { pub: PublicView; link: string | null; invited?: InvitedPlayer[] | null; online?: boolean; onCancel?: () => void; corner?: React.ReactNode; children?: React.ReactNode }) {
  const n = pub.players.length;
  const host = pub.players.find((p) => p.id === pub.host)?.nickname;
  return (
    <main className="board-page lobby-board">
      <LobbyFlags />
      <div className="lobby-corner">
        {onCancel && <BackToStart n={n} online={online} onCancel={onCancel} />}
        {corner}
        <FullscreenButton className="lobby-fullscreen" first />
      </div>
      <TitleSign />
      <section className="lobby-join">
        <h2>{invited ? "New player? Scan" : "Scan to join"}</h2>
        {link ? <Qr text={link} label="Join QR code" size={320} /> : <p>Open this board from the device that created the room to show the join code.</p>}
        <p>Point your phone's camera at the code</p>
      </section>
      <section className="lobby-side">
        <header>
          <h2>
            {invited ? (
              <>
                <span className="rematch-word">Rematch!</span> {n} {n === 1 ? "is" : "are"} in
              </>
            ) : (
              `Players (${n}/${MAX_PLAYERS})`
            )}
          </h2>
          <p>
            Turn timer: {pub.settings.turnSeconds ? `${pub.settings.turnSeconds} s` : "off"} · Time limit:{" "}
            {pub.settings.timeLimitMinutes ? `${pub.settings.timeLimitMinutes} min` : "none"} · Auctions: {pub.settings.auctions ? "on" : "off"}
          </p>
        </header>
        <SeatList pub={pub} invited={invited} />
        {children}
        <p className="lobby-next" role="status">
          {invited ? rematchLine(n, host, invited) : n === 0 ? "The first player to join is the host." : n === 1 ? `${host} is the host. One more player and you can start.` : n >= MAX_PLAYERS ? FULL_LINE(host) : `Ready when you are! ${host} starts the game on their phone.`}
        </p>
      </section>
      <aside className="tv-reminder" aria-label="Keep the TV on">
        <Drawn d={sleepyTv} />
        <div>
          <b>Playing on a TV? Turn off its screen saver first.</b>
          <span>In the TV's settings, look for screen saver, sleep timer or auto power off. If the TV still goes idle while you play, wake it with the remote.</span>
        </div>
      </aside>
      <div className="route-stripe" aria-hidden="true" />
    </main>
  );
}

/** The eight seats: who has joined, in their colour, and the ones still free. */
/** Who still has to answer, and what the host can do now. */
function rematchLine(n: number, host: string | undefined, invited: InvitedPlayer[]): string {
  const deciding = invited.filter((i) => i.answer === "deciding").map((i) => i.nickname);
  // Long lists would not fit on one line on the TV; the seats above name everyone.
  const who = deciding.length > 3 ? "Everyone still deciding" : listNames(deciding);
  const ask = deciding.length && n < MAX_PLAYERS ? `${who}, answer on your phone. ` : "";
  if (n >= MAX_PLAYERS) return FULL_LINE(host);
  if (n < 2) return `${ask}One more player and ${host} can start.`;
  return ask ? `${ask}${host} can start now, or wait.` : `Ready when you are! ${host} starts the game on their phone.`;
}


function SeatList({ pub, invited }: { pub: PublicView; invited: InvitedPlayer[] | null }) {
  // Invited players show on the free seats until those run out; an undecided one before one who said no.
  const waiting = [...(invited ?? [])].sort((a, b) => Number(a.answer === "no") - Number(b.answer === "no")).slice(0, Math.max(0, MAX_PLAYERS - pub.players.length));
  return (
    <ul className="seats" aria-label="Players">
      {pub.players.map((p) => {
        const color = tokenOf(p.token)?.color ?? "#888";
        // Names stay on one line and whole: a long one is written smaller, and a tag beside it takes its share.
        const len = nameLength(p.nickname);
        const room = 64 - (pub.host === p.id ? 14 : invited ? 12 : 0) - (p.connected ? 0 : 20);
        return (
          <li key={p.id} className="seat" style={{ "--who": color, "--name": `${(room / Math.max(1, len)).toFixed(2)}cqi` } as CSSProperties}>
            <TokenArt id={p.token} color={color} className="seat-token" />
            <span className="seat-text">
              <span className="pname">{p.nickname}</span>
              {pub.host === p.id ? <span className="tag">host</span> : invited && <span className="rm-chip yes">In</span>}
              {!p.connected && <span className="tag warn">offline</span>}
            </span>
          </li>
        );
      })}
      {waiting.map((i) => (
        <li key={`invited-${i.nickname}`} className={`seat ${i.answer === "no" ? "nope" : "asked"}${nameLength(i.nickname) > 6 ? " long" : ""}`} style={{ "--name": `${(60 / Math.max(1, nameLength(i.nickname))).toFixed(2)}cqi` } as CSSProperties}>
          <TokenArt id={i.token} color={tokenOf(i.token)?.color ?? "#888"} className="seat-token" />
          <span className="seat-text">
            <span className="pname">{i.nickname}</span>
            <span className={`rm-chip ${i.answer === "no" ? "no" : "wait"}`}>{i.answer === "no" ? "Not this time" : "Deciding"}</span>
          </span>
        </li>
      ))}
      {Array.from({ length: Math.max(0, MAX_PLAYERS - pub.players.length - waiting.length) }, (_, i) => (
        <li key={`free-${i}`} className="seat free">
          Free seat
        </li>
      ))}
    </ul>
  );
}

/** Above the placards: a greeting and the clocks. */
/** Each digit gets the same width, so a ticking clock never changes size and nothing around it moves. */
function ClockTime({ text }: { text: string }) {
  return (
    <span className="clock-time">
      {[...text].map((ch, i) => (
        <span key={i} className={/\d/.test(ch) ? "digit" : "sep"}>
          {ch}
        </span>
      ))}
    </span>
  );
}

/** A clock as the server last sent it: what was left at `at`, and whether it is counting. */
export interface LiveClock {
  ms: number | null;
  at: number;
  running: boolean;
  /** It stands still this long first. */
  hold: number;
}

const useLive = (c: LiveClock | undefined): number | null => useCountdown(c?.ms ?? null, c?.at ?? 0, c?.running ?? false, c?.hold ?? 0);

/** The clocks at the top of the side, counting on their own. Says when the turn's last seconds start, and ticks. */
export function LiveSideHeader({ turn, game, onSoon, onTick }: { turn: LiveClock; game: LiveClock; onSoon: (soon: boolean) => void; onTick: () => void }) {
  const turnMs = useLive(turn);
  const gameMs = useLive(game);
  const soon = turn.running && turnMs !== null && turnMs > 0 && turnMs <= SOON_MS;
  const tick = soon ? Math.ceil(turnMs / 1000) : 0;
  useEffect(() => onSoon(soon), [soon, onSoon]);
  useEffect(() => {
    if (tick) onTick();
  }, [tick, onTick]);
  return <SideHeader turnMs={turnMs} gameMs={gameMs} soon={soon} />;
}

export function SideHeader({ turnMs, gameMs, soon = false }: { turnMs: number | null; gameMs: number | null; soon?: boolean }) {
  return (
    <div className="side-header">
      <span className="script-hello">Sakay na!</span>
      <span className="clocks">
        {turnMs !== null && (
          <span className={`clock${soon ? " soon" : ""}`} aria-label="Turn timer">
            <span className="clock-label">Turn</span> <ClockTime text={formatClock(turnMs)} />
          </span>
        )}
        {gameMs !== null && (
          <span className="clock" aria-label="Game clock">
            <span className="clock-label">Game ends in</span> <ClockTime text={formatClock(gameMs)} />
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * The middle of the board: whose turn it is, the dice, the square just landed on, a drawn card and
 * the latest public payment. Built from the public view only.
 */
export function CenterPanel({ pub, shown, latest = null, auctionClock, turnClock, soon = false }: { /** The last seconds of the turn. */ soon?: boolean; pub: PublicView; shown?: Shown; latest?: string | null; /** What is left of the auction's time. */ auctionClock?: LiveClock; /** The turn clock, for the time left to raise cash. */ turnClock?: LiveClock }) {
  const view = shown ?? fromPublic(pub);
  const stagePub = view.pub;
  const current = stagePub.players.find((p) => p.id === stagePub.turn?.player);
  // The celebration, then the results, are drawn over the whole screen (see Celebration).
  if (view.pub.phase === "ended")
    return (
      <div className="center-panel">
        <TitleSign />
      </div>
    );
  // An auction takes the whole middle: it is the only thing anyone can do.
  if (stagePub.auction || view.sold)
    return (
      <div className="center-panel">
        <TitleSign />
        {pub.paused && <p className="banner">Paused by the host</p>}
        {pub.finalTurn && <FinalTurn />}
        {stagePub.auction ? <LiveAuction pub={stagePub} clock={auctionClock} /> : <SoldStage pub={stagePub} sold={view.sold!} />}
      </div>
    );
  const dice = stagePub.turn?.lastDice ?? null;
  const tok = current ? tokenOf(current.token) : undefined;
  // The Presinto sign beside it says it itself. After "Not sold", a double still needs its "rolls again".
  const cell = view.note?.kind === "freed" || view.note?.kind === "stayed";
  const hint = cell ? null : boardHint(stagePub);
  const trading = tradingLine(pub);
  const t = stagePub.turn;
  const away = t && !t.rolled && !dice && !stagePub.opening && !beforeFirstRoll(stagePub) ? oneAway(stagePub) : [];
  return (
    <div className="center-panel">
      <TitleSign />
      {pub.paused && <p className="banner">Paused by the host</p>}
      {pub.finalTurn && <FinalTurn />}
      {current && !current.connected && !pub.paused && <p className="banner warn">Waiting for {current.nickname} to reconnect</p>}
      <div className="stage-row">
        {view.note?.kind === "freed" || view.note?.kind === "stayed" ? (
          <CellSign note={view.note} pub={stagePub} />
        ) : view.landed !== null ? (
          <LandedSign index={view.landed} pub={stagePub} payment={view.payment} unsold={view.note?.kind === "notSold" && view.note.square === view.landed ? noteText(view.note, stagePub) : null} />
        ) : view.card ? (
          <CardFace card={view.card} />
        ) : (
          beforeFirstRoll(stagePub) && <OpeningRolls pub={stagePub} />
        )}
        <div className="stage-right">
          {current && (
            <p className="turn-banner" data-turn-banner style={{ "--who": tok?.color ?? "#2980b9", "--word": longestWord(`${current.nickname}'s`) } as CSSProperties}>
              <TokenArt id={current.token} color={tok?.color ?? "#888"} className="banner-token" />
              <span className="turn-text">
                <strong>{current.nickname}</strong>'s turn
              </span>
            </p>
          )}
          {soon && current && (
            <p className="turn-hint time-low" role="status">
              Hurry, {current.nickname}! Time is almost up.
            </p>
          )}
          {away.length > 0 && !hint && !soon && (
            <ul className="one-away" aria-label="One place away">
              {away.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          {hint && !soon && (
            <p className="turn-hint" role="status" aria-label="What is happening">
              {hint}
            </p>
          )}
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
              <span className="dice-wait">{stagePub.opening ? "Roll on your phones" : "Ready to roll"}</span>
            )}
          </div>
        </div>
      </div>
      {view.card && view.landed !== null && <CardFace card={view.card} />}
      {view.payment && <PaymentRibbon payment={view.payment} pub={stagePub} />}
      {latest && !view.payment && <p className="latest-event">{latest}</p>}
      {pub.turn?.debt && <RaiseNotice pub={pub} clock={turnClock} />}
      {trading && <p className="trading-line">{trading}</p>}
    </div>
  );
}

/** The auction's own countdown, so the rest of the board is not redrawn every half second. */
function LiveAuction({ pub, clock }: { pub: PublicView; clock?: LiveClock }) {
  const ms = useLive(clock);
  return <AuctionStage pub={pub} ms={clock ? (ms ?? 0) : pub.auction!.endsInMs} />;
}

/** Who must raise how much for whom, and with the turn timer on, how long they have. */
function RaiseNotice({ pub, clock }: { pub: PublicView; clock?: LiveClock }) {
  const name = nameOf(pub);
  const ms = useLive(clock);
  const debt = pub.turn!.debt!;
  const who = name(pub.turn!.player);
  return <p className="notice">{clock?.running && ms !== null ? `${who} has ${formatClock(ms)} to raise ${money(debt.amount)} for ${owedTo(debt, name)}` : `${who} must raise ${money(debt.amount)} for ${owedTo(debt, name)}${debtHoldsTurnTimer(pub) ? ". The turn clock waits until it's done." : ""}`}</p>;
}

function CardFace({ card }: { card: NonNullable<Shown["card"]> }) {
  return (
    <div className={`card-face deck-${card.deck}`} data-card aria-label={`${C.decks[card.deck].name} card`}>
      <span className="deck-name">{C.decks[card.deck].name}</span>
      <span className="card-text">{card.text}</span>
    </div>
  );
}

/** Who paid whom, on a yellow ribbon. Only the amount of this one payment, never a balance. */
function PaymentRibbon({ payment, pub }: { payment: NonNullable<Shown["payment"]>; pub: PublicView }) {
  const name = nameOf(pub);
  const text =
    payment.from === "bank"
      ? `${name(payment.to)} collects ${money(payment.amount)}`
      : payment.to === "bank"
        ? `${name(payment.from)} pays ${money(payment.amount)}`
        : payment.each?.side === "from"
          ? `${name(payment.to)} gets ${money(payment.amount)} ${payment.each.all ? "from each player" : `each from ${payment.each.ids.length} ${payment.each.ids.length === 1 ? "player" : "players"}`}`
          : payment.each
            ? `${name(payment.from)} pays ${money(payment.amount)} to each player`
            : `${name(payment.from)} pays ${name(payment.to)} ${money(payment.amount)}`;
  return (
    <div className="payment-ribbon">
      <span className="payment" data-payment>
        {text}
      </span>
      <span className="ribbon-script" aria-hidden="true">
        {payment.from === "bank" || payment.each?.side === "from" ? "Ayos!" : "Bayad po!"}
      </span>
    </div>
  );
}

/** Big enough to read from the couch, small enough that the longest word fits on the sign. */
export function nameSize(name: string): number {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  return Math.min(4.4, 20.8 / (longest * 0.8));
}

export const KIND_BAND: Record<string, string> = { transit: "#14378a", utility: "#16a085", tax: "#c81e1e", card: "#e8518d", start: "#f2c230", detention: "#cfd6da", rest: "#7fc08a", goToDetention: "#c81e1e" };

/** Stays up for the whole last turn, with what decides the game. */
function FinalTurn() {
  return (
    <p className="banner final">
      <b>Final turn</b> <span>The richest player wins after it</span>
    </p>
  );
}

/** Presinto, with the player behind its bars: they slide apart when the player gets out, and stay shut after a miss. */
function CellSign({ note, pub }: { note: Extract<Note, { kind: "freed" | "stayed" }>; pub: PublicView }) {
  const p = pub.players.find((q) => q.id === note.player);
  const t = noteText(note, pub);
  return (
    <div className={`landed cell-sign ${note.kind}`} role="status" style={{ "--band": KIND_BAND.detention } as CSSProperties}>
      <div className="landed-band" aria-hidden="true" />
      <div className="landed-name" style={{ fontSize: `clamp(14px, ${nameSize(PRESINTO)}cqw, 88px)` }}>
        {PRESINTO}
      </div>
      <div className="cell" aria-hidden="true">
        {p && <TokenArt id={p.token} color={tokenOf(p.token)?.color ?? "#888"} />}
        <span className="cell-bars" data-cell-bars>
          <i />
          <i />
        </span>
      </div>
      <div className="cell-head">{t.head}</div>
      <p className="cell-why">{t.why}</p>
    </div>
  );
}

function LandedSign({ index, pub, payment, unsold = null }: { index: number; pub: PublicView; payment: Shown["payment"]; /** Nobody bought it, and no auction follows. */ unsold?: { head: string; why: string } | null }) {
  const sq = C.squares[index];
  if (!sq) return null;
  const prop = pub.properties[index];
  const owner = prop?.owner ? pub.players.find((p) => p.id === prop.owner) : undefined;
  const ownerColor = owner ? (tokenOf(owner.token)?.color ?? "#555") : null;
  const band = setColor(index) ?? KIND_BAND[sq.kind] ?? "#5b5346";
  const level = prop?.level ?? 0;
  const rent = payment && owner && payment.to === owner.id ? payment.amount : null;
  const price = !owner && "price" in sq ? sq.price : null;
  return (
    <div className="landed" data-landed aria-label={`Landed on ${sq.name}`} style={{ "--band": band } as CSSProperties}>
      <div className="landed-band" aria-hidden="true">
        <Buildings level={level} />
      </div>
      <div className="landed-name" style={{ fontSize: `clamp(14px, ${nameSize(sq.name)}cqw, 88px)` }}>
        {sq.name}
      </div>
      <SquareArt index={index} className="landed-art" />
      {owner && ownerColor && (
        <div className="landed-owner">
          <span className="owner-chip" style={{ background: ownerColor, color: textOn(ownerColor) }} aria-hidden="true">
            {owner.nickname.slice(0, 1).toUpperCase()}
          </span>
          {owner.nickname}'s{level > 0 && `, ${level === 5 ? "tower" : `${level} house${level > 1 ? "s" : ""}`}`}
        </div>
      )}
      {rent !== null && (
        <div className="landed-amount">
          <span className="amount-label">{payment?.why ?? "Rent"}</span> <span className="amount">{money(rent)}</span>
        </div>
      )}
      {unsold && price !== null && (
        <div className="not-sold" role="status" data-not-sold>
          <b>{unsold.head}</b>
          <span>{unsold.why}</span>
        </div>
      )}
      {price !== null && !unsold && (
        <div className="landed-amount">
          <span className="amount-label">Price</span> <span className="amount">{money(price)}</span>
        </div>
      )}
    </div>
  );
}


/** Who goes first: each player's roll at the start, live while players roll, then highest first until the first move. */
function OpeningRolls({ pub }: { pub: PublicView }) {
  const rows = openingOrder(pub);
  const o = pub.opening;
  if (!rows.length && !o) return null;
  const name = nameOf(pub);
  const tieRound = !!o && o.round > 1;
  return (
    <section className={`opening${rows.length > 4 ? " many" : ""}`} aria-label="Who goes first">
      <h2 className="opening-title">Who goes first</h2>
      <p className="opening-sub">
        {!o
          ? "Everyone rolled. Highest goes first."
          : tieRound
            ? "A tie! Tied players roll again on their phones."
            : "Everyone rolls on their phone. Highest goes first."}
      </p>
      <ol className="opening-list">
        {(rows.length ? rows : pub.order.map((id) => ({ player: id, dice: null, total: null, place: null, reRolls: [], waiting: true, tied: false }))).map((r) => {
          const p = pub.players.find((q) => q.id === r.player);
          const tok = p ? tokenOf(p.token) : undefined;
          return (
            <li key={r.player} className={`${r.place === 1 && !o ? "first" : ""}${r.tied ? " tied" : ""}`.trim() || undefined}>
              <span className="opening-place">{r.place !== null ? ordinal(r.place) : r.tied ? "Tie" : "–"}</span>
              {p && <TokenArt id={p.token} color={tok?.color ?? "#888"} className="opening-token" />}
              <span className="opening-name">{name(r.player)}</span>
              {r.dice ? (
                <span className="opening-dice" aria-label={`rolled ${r.dice[0]} and ${r.dice[1]}`}>
                  <Die n={r.dice[0]} />
                  <Die n={r.dice[1]} />
                  <span className="opening-total">{r.total}</span>
                </span>
              ) : (
                <span className="opening-wait">Rolling…</span>
              )}
              {(r.reRolls.length > 0 || (r.tied && r.waiting)) && (
                <span className="opening-reroll">{r.reRolls.length ? `Tied, re-rolled ${r.reRolls.join(", then ")}` : "Tied, rolling again…"}</span>
              )}
            </li>
          );
        })}
      </ol>
      {o && o.waiting.length > 0 && <p className="opening-timer">Waiting for {o.waiting.map((id) => name(id)).join(", ")} to roll</p>}
    </section>
  );
}


/** During the game the join code only lets original players ask the host to let them back in. */
export function RejoinQr({ link }: { link: string }) {
  return (
    <div className="panel rejoin-qr">
      <Qr text={link} label="Rejoin QR code" size={140} />
      <div>
        <h3>Lost connection?</h3>
        <span className="scan">Scan to rejoin</span>
      </div>
    </div>
  );
}
