import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { NORMAL_LEVEL } from "@mte/engine";
import type { CreatedRoom, InvitedPlayer, MotionLevel, MusicCommand, NowPlaying, PointAt, SeatId, ServerError, ServerMessage, TutorialState } from "@mte/engine";
import type { Invite, Refused } from "../phone/Rematch";
import { RoomConnection, type ConnectionStatus, type Hello, type RoomSnapshot, type SocketFactory } from "./net";

export interface RejoinRequest {
  requestId: string;
  seat: SeatId;
  expiresAt: number;
}

export interface RoomHandle {
  conn: RoomConnection | null;
  snap: RoomSnapshot | null;
  status: ConnectionStatus;
  role: "joiner" | "board" | "seat" | null;
  seat: string | null;
  fatal: ServerError | null;
  /** Latest non-fatal error, with a counter so the same reason twice still shows. */
  lastError: { reason: ServerError; n: number } | null;
  messages: ServerMessage[];
  /** After the start, for a join-link device: disconnected players it may ask to rejoin as. */
  rejoinOptions: { seat: SeatId; nickname: string; token: string }[] | null;
  /** This device's own waiting request. */
  rejoinPending: { seat: SeatId; expiresAt: number } | null;
  /** On the host's phone: requests waiting for Allow or Deny. */
  rejoinRequests: RejoinRequest[];
  /** Whether the board plays sound effects (the room's setting), once the server has said. */
  sound: boolean | null;
  /** How loud the board plays them, 1 to 10. */
  soundLevel: number;
  /** The room's music: on or off, and the host's YouTube playlist id (null for the game's own music). */
  music: { on: boolean; playlist: string | null; song?: string; level?: number } | null;
  /** How much the board animates, as the room sets it (null: the board's own choice). */
  motion: MotionLevel | null;
  /** Counts the times someone chose a level while this screen was connected, even the level it already had. */
  motionChosen: number;
  /** Where the voice tutorial is, its language and whether tips are on (null until the room says). */
  tutorial: TutorialState | null;
  /** On the board: the host's last play, pause or next, numbered so the same command twice is seen twice. */
  musicCommand: { cmd: MusicCommand; n: number } | null;
  /** On the host's phone: what the board's playlist plays now. */
  nowPlaying: NowPlaying | null;
  /** On the board: the last place a player pointed at, numbered so the same place twice is seen twice. */
  pointed: { seat: SeatId; at: PointAt; n: number } | null;
  /** On an invited phone: the rematch it is asked to join. */
  rematchInvite: (Invite & { roomId: string }) | null;
  /** On the host's phone, or one that said yes: its seat in the rematch. */
  rematchSeat: { roomId: string; seatSecret: string } | null;
  /** The board's question to the host, whether to play again with the same players. `n` goes up with every message about it. */
  rematchAsk: { waiting: boolean; n: number };
  /** Why a yes could not be used, numbered so the same reason twice is seen twice. */
  rematchRefused: Refused | null;
  /** On the board: the rematch's room. */
  rematchBoard: CreatedRoom | null;
  /** In a rematch's lobby: invited players who are not seated. Null in any other room. */
  invited: InvitedPlayer[] | null;
}

/** Opens (and owns) one room connection for the lifetime of the component. */
export function useRoom(roomId: string, hello: Hello | null, factory?: SocketFactory): RoomHandle {
  const [snap, setSnap] = useState<RoomSnapshot | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [role, setRole] = useState<RoomHandle["role"]>(null);
  const [seat, setSeat] = useState<string | null>(null);
  const [fatal, setFatal] = useState<ServerError | null>(null);
  const [lastError, setLastError] = useState<RoomHandle["lastError"]>(null);
  const [messages, setMessages] = useState<ServerMessage[]>([]);
  const [conn, setConn] = useState<RoomConnection | null>(null);
  const [rejoinOptions, setRejoinOptions] = useState<RoomHandle["rejoinOptions"]>(null);
  const [rejoinPending, setRejoinPending] = useState<RoomHandle["rejoinPending"]>(null);
  const [rejoinRequests, setRejoinRequests] = useState<RejoinRequest[]>([]);
  const [sound, setSound] = useState<boolean | null>(null);
  const [soundLevel, setSoundLevel] = useState(NORMAL_LEVEL);
  const [music, setMusic] = useState<{ on: boolean; playlist: string | null; song?: string; level?: number } | null>(null);
  const [motion, setMotion] = useState<MotionLevel | null>(null);
  const [motionChosen, setMotionChosen] = useState(0);
  // The first motion message after each welcome is the saved level. It is only news if it changed while we were away.
  const motionSaved = useRef<{ next: boolean; known: MotionLevel | null | undefined }>({ next: false, known: undefined });
  const [tutorial, setTutorial] = useState<TutorialState | null>(null);
  const [musicCommand, setMusicCommand] = useState<RoomHandle["musicCommand"]>(null);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [pointed, setPointed] = useState<RoomHandle["pointed"]>(null);
  const [rematchInvite, setRematchInvite] = useState<RoomHandle["rematchInvite"]>(null);
  const [rematchSeat, setRematchSeat] = useState<RoomHandle["rematchSeat"]>(null);
  const [rematchAsk, setRematchAsk] = useState({ waiting: false, n: 0 });
  const [rematchRefused, setRematchRefused] = useState<Refused | null>(null);
  const [rematchBoard, setRematchBoard] = useState<CreatedRoom | null>(null);
  const [invited, setInvited] = useState<InvitedPlayer[] | null>(null);
  const helloRef = useRef(hello);

  useEffect(() => {
    if (!helloRef.current) return;
    const c = new RoomConnection(roomId, helloRef.current, factory);
    const off = c.subscribe({
      // Each state is drawn on its own. Two that arrive while a slow screen is busy would otherwise become one, and what
      // the first one told (a roll, a card) would be lost.
      state: (s) => flushSync(() => setSnap(s)),
      status: setStatus,
      fatal: setFatal,
      message: (m) => {
        switch (m.t) {
          case "welcome":
            motionSaved.current.next = true;
            setRole(m.role);
            setSeat(m.seat ?? null);
            if (m.role !== "joiner") {
              setRejoinOptions(null);
              setRejoinPending(null);
            }
            return;
          case "error":
            if (!m.fatal) {
              setLastError((e) => ({ reason: m.reason, n: (e?.n ?? 0) + 1 }));
              if (m.reason === "rejoin_denied" || m.reason === "rejoin_expired" || m.reason === "player_connected") setRejoinPending(null);
            }
            return;
          case "seated":
          case "transferCode":
            setMessages((xs) => [...xs, m]);
            return;
          case "rejoinOptions":
            setRejoinOptions(m.players);
            return;
          case "rejoinPending":
            setRejoinPending({ seat: m.seat, expiresAt: m.expiresAt });
            return;
          case "rejoinRequest":
            setRejoinRequests((xs) => [...xs.filter((x) => x.requestId !== m.requestId), { requestId: m.requestId, seat: m.seat, expiresAt: m.expiresAt }]);
            return;
          case "sound":
            setSound(m.on);
            setSoundLevel(m.level ?? NORMAL_LEVEL);
            return;
          case "music":
            setMusic({ on: m.on, playlist: m.playlist, song: m.song, level: m.level });
            return;
          case "motion":
            {
              const { next, known } = motionSaved.current;
              motionSaved.current = { next: false, known: m.level };
              if (!next || (known !== undefined && known !== m.level)) setMotionChosen((n) => n + 1);
            }
            setMotion(m.level);
            return;
          case "tutorial":
            setTutorial(m.state);
            return;
          case "musicControl":
            setMusicCommand((c) => ({ cmd: m.cmd, n: (c?.n ?? 0) + 1 }));
            return;
          case "nowPlaying":
            setNowPlaying({ title: m.title, artist: m.artist, playing: m.playing, needsTap: m.needsTap, skipped: m.skipped });
            return;
          case "pointed":
            setPointed((p) => ({ seat: m.seat, at: m.at, n: (p?.n ?? 0) + 1 }));
            return;
          case "rematchInvite":
            setRematchInvite({ roomId: m.roomId, from: m.from, answer: m.answer, started: m.started, cancelled: m.cancelled });
            return;
          case "rematchSeat":
            setRematchSeat({ roomId: m.roomId, seatSecret: m.seatSecret });
            return;
          case "rematchAsked":
            setRematchAsk((a) => ({ waiting: m.waiting, n: a.n + 1 }));
            return;
          case "rematchRefused":
            setRematchRefused((r) => ({ reason: m.reason, taken: m.taken, n: (r?.n ?? 0) + 1 }));
            return;
          case "rematchBoard":
            setRematchBoard({ roomId: m.roomId, boardSecret: m.boardSecret, joinSecret: m.joinSecret });
            return;
          case "rematchLobby":
            setInvited(m.invited);
            return;
          case "rejoinClosed":
            setRejoinRequests((xs) => xs.filter((x) => x.requestId !== m.requestId));
            return;
          default:
            return;
        }
      },
    });
    setConn(c);
    return () => {
      off();
      c.close();
    };
  }, [roomId, factory]);

  return { conn, snap, status, role, seat, fatal, lastError, messages, rejoinOptions, rejoinPending, rejoinRequests, sound, soundLevel, music, motion, motionChosen, tutorial, musicCommand, nowPlaying, pointed, rematchInvite, rematchSeat, rematchAsk, rematchRefused, rematchBoard, invited };
}
