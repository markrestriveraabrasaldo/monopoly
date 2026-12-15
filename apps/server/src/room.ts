import { DurableObject } from "cloudflare:workers";
import {
  apply,
  clocksRunning,
  createGame,
  findPlayer,
  HOST_HANDOVER_MS,
  MAX_MESSAGE_BYTES,
  privateView,
  PROTOCOL_VERSION,
  publicView,
  isOwnable,
  manilaContent,
  POINT_GAP_MS,
  REJOIN_TTL_MS,
  ROOM_TTL_MS,
  TICK_MS,
  TIP_IDS,
  TRANSFER_TTL_MS,
  upgradeState,
  TUTORIAL_CHAPTER_STEPS,
  TUTORIAL_DEFAULT,
  type Action,
  type ClientMessage,
  type MotionLevel,
  type MusicCommand,
  type GameEvent,
  type GameState,
  type SeatId,
  type ServerError,
  type ServerMessage,
  type TipId,
  type TutorialCommand,
  type TutorialState,
} from "@mte/engine";
import { randomId, randomSecret, sameHash, secureRandom, sha256 } from "./crypto";
import { logError, logWarn } from "./log";
import { parseClientMessage } from "./schema";

const STATE_VERSION = 1;

/** Who a socket has proven to be. Stored on the socket so it survives hibernation. */
type Attachment =
  | { role: "pending"; client: string }
  | { role: "joiner"; client: string; request?: string }
  | { role: "board"; client: string }
  | { role: "seat"; client: string; seat: SeatId };

interface Snapshot {
  state: GameState;
  lastActivity: number;
}

interface JournalRow {
  ok: boolean;
  reason?: ServerError;
}

/**
 * One game room. Processes one message at a time, saves after every accepted
 * action, and sends each socket only what it is allowed to see.
 */
export class RoomObject extends DurableObject<Env> {
  /** Injected for tests. */
  now: () => number = () => Date.now() + this.clockOffset;
  /** Only moved by the local end-to-end test hook. */
  private clockOffset = 0;
  random: () => number = secureRandom;

  private snap: Snapshot | null = null;
  /** What the board's playlist plays now, as the board last said. Not saved: the board says it again after a restart. */
  private nowPlaying: Extract<ServerMessage, { t: "nowPlaying" }> | null = null;
  private roomId: string | null = null;
  private alarmAt: number | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL, last_activity INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS seats (seat TEXT PRIMARY KEY, secret_hash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS journal (key TEXT PRIMARY KEY, result TEXT NOT NULL, events TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS transfers (code_hash TEXT PRIMARY KEY, seat TEXT NOT NULL, expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS rejoins (id TEXT PRIMARY KEY, seat TEXT NOT NULL, expires_at INTEGER NOT NULL);
    `);
    const row = ctx.storage.sql.exec<{ state: string; last_activity: number }>("SELECT state, last_activity FROM snapshot WHERE id = 1").toArray()[0];
    if (row) this.snap = { state: upgradeState(JSON.parse(row.state) as GameState), lastActivity: row.last_activity };
    this.roomId = this.meta("room_id");
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  // ------------------------------------------------------------ storage helpers

  private meta(key: string): string | null {
    const r = this.ctx.storage.sql.exec<{ value: string }>("SELECT value FROM meta WHERE key = ?", key).toArray()[0];
    return r?.value ?? null;
  }

  /** Writes the snapshot (1 row) and, when given, the journal row (1 row) in one transaction. */
  persist(snap: Snapshot, journal?: { key: string; result: JournalRow; events: GameEvent[] }): void {
    this.ctx.storage.transactionSync(() => this.writeRows(snap, journal));
  }

  private writeRows(snap: Snapshot, journal?: { key: string; result: JournalRow; events: GameEvent[] }): void {
    {
      this.ctx.storage.sql.exec(
        "INSERT INTO snapshot (id, state, last_activity) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET state = excluded.state, last_activity = excluded.last_activity",
        JSON.stringify(snap.state),
        snap.lastActivity,
      );
      if (journal) {
        this.ctx.storage.sql.exec(
          "INSERT INTO journal (key, result, events, at) VALUES (?, ?, ?, ?)",
          journal.key,
          JSON.stringify(journal.result),
          JSON.stringify(journal.events),
          this.now(),
        );
      }
    }
  }

  // ------------------------------------------------------------ RPC from the Worker

  /** Creates the room. Returns false if this id is already in use. */
  async create(roomId: string, joinSecret: string, boardSecret: string): Promise<boolean> {
    if (this.snap) return false;
    const now = this.now();
    const [joinHash, boardHash] = await Promise.all([sha256(joinSecret), sha256(boardSecret)]);
    const snap: Snapshot = { state: createGame(now), lastActivity: now };
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec("INSERT INTO meta (key, value) VALUES ('room_id', ?), ('join_hash', ?), ('board_hash', ?), ('version', ?)", roomId, joinHash, boardHash, String(STATE_VERSION));
      this.writeRows(snap);
    });
    this.snap = snap;
    this.roomId = roomId;
    await this.scheduleAlarm();
    return true;
  }

  /**
   * Local end-to-end tests only (the Worker refuses this unless TEST_HOOKS is set):
   * moves the room clock forward in 10 s ticks, as if that time had passed.
   */
  async advanceForTest(ms: number): Promise<void> {
    for (let left = ms; left > 0 && this.snap; left -= TICK_MS) {
      this.clockOffset += Math.min(TICK_MS, left);
      if (this.snap.state.phase === "ended") break;
      await this.system({ type: "tick" });
    }
  }

  /** Local end-to-end tests only: the next dice faces to roll, then back to secure random. */
  setDiceForTest(faces: number[]): void {
    const queue = [...faces];
    this.random = () => {
      const f = queue.shift();
      if (f === undefined) {
        this.random = secureRandom;
        return secureRandom();
      }
      return (f - 1) / 6 + 0.01;
    };
  }

  /**
   * Local end-to-end tests only: sets players' cash and release cards (by nickname), who owns which
   * squares and the next card of a deck, so a test can reach a bankruptcy, a mortgaged trade or a release
   * card without playing for an hour.
   */
  setupForTest(setup: { cash?: Record<string, number>; owners?: Record<string, string | null>; levels?: Record<string, number>; mortgaged?: number[]; releaseCards?: Record<string, string[]>; nextCard?: string }): void {
    if (!this.snap) return;
    const state = structuredClone(this.snap.state);
    const byName = (n: string) => state.players.find((p) => p.nickname === n);
    for (const [n, cash] of Object.entries(setup.cash ?? {})) {
      const p = byName(n);
      if (p) p.cash = cash;
    }
    for (const [sq, n] of Object.entries(setup.owners ?? {})) {
      const prop = state.properties[Number(sq)];
      if (prop) prop.owner = n === null ? null : (byName(n)?.id ?? null);
    }
    for (const [sq, level] of Object.entries(setup.levels ?? {})) {
      const prop = state.properties[Number(sq)];
      if (prop) prop.level = level;
    }
    for (const sq of setup.mortgaged ?? []) {
      const prop = state.properties[sq];
      if (prop) prop.mortgaged = true;
    }
    for (const [n, ids] of Object.entries(setup.releaseCards ?? {})) {
      for (const deck of Object.values(state.decks)) deck.splice(0, deck.length, ...deck.filter((c) => !ids.includes(c)));
      for (const p of state.players) p.releaseCards = p.nickname === n ? [...ids] : p.releaseCards.filter((c) => !ids.includes(c));
    }
    const next = setup.nextCard;
    if (next) for (const deck of Object.values(state.decks)) if (deck.includes(next)) deck.unshift(...deck.splice(deck.indexOf(next), 1));
    this.snap = { state, lastActivity: this.snap.lastActivity };
    this.persist(this.snap);
    this.broadcast([]);
  }

  /** Upgrades a request to a room WebSocket. */
  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    const attachment: Attachment = { role: "pending", client: request.headers.get("x-client-key") ?? "unknown" };
    server.serializeAttachment(attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  // ------------------------------------------------------------ socket events

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string" || raw.length > MAX_MESSAGE_BYTES) {
      this.send(ws, { t: "error", reason: "bad_message" });
      return;
    }
    const msg = parseClientMessage(raw);
    if (!msg) {
      this.send(ws, { t: "error", reason: "bad_message" });
      return;
    }
    const att = ws.deserializeAttachment() as Attachment;
    try {
      await this.handle(ws, att, msg);
    } catch (err) {
      logError({ room: this.roomId ?? undefined, event: "message_failed" }, err);
      this.send(ws, { t: "error", reason: "try_again" });
    }
  }

  override async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    const att = ws.deserializeAttachment() as Attachment;
    if (att.role === "joiner" && att.request && this.snap) this.closeRejoin(att.request);
    try {
      ws.close(code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code) ? code : 1000, reason);
    } catch {
      // already closed
    }
    if (att.role === "seat") await this.seatSocketGone(att.seat, ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as Attachment;
    if (att.role === "joiner" && att.request && this.snap) this.closeRejoin(att.request);
    if (att.role === "seat") await this.seatSocketGone(att.seat, ws);
  }

  private async seatSocketGone(seat: SeatId, closing: WebSocket): Promise<void> {
    const others = this.socketsFor(seat).filter((w) => w !== closing && w.readyState === WebSocket.OPEN);
    if (others.length > 0) return;
    await this.system({ type: "disconnect", seat });
  }

  // ------------------------------------------------------------ message handling

  private async handle(ws: WebSocket, att: Attachment, msg: ClientMessage): Promise<void> {
    if (msg.t === "ping") {
      this.send(ws, { t: "pong" });
      return;
    }
    if (!this.snap) {
      await this.recordFailure(att.client);
      this.send(ws, { t: "error", reason: "room_not_found", fatal: true });
      ws.close(4004, "room_not_found");
      return;
    }
    if (this.meta("version") !== String(STATE_VERSION) || this.snap.state.version !== STATE_VERSION) {
      this.send(ws, { t: "error", reason: "old_version", fatal: true });
      ws.close(4009, "old_version");
      return;
    }
    if (msg.t === "hello") return this.hello(ws, att, msg);
    if (att.role === "pending") {
      this.send(ws, { t: "error", reason: "not_authenticated" });
      return;
    }
    if (msg.t === "sound") return this.setSound(ws, att, msg.on);
    if (msg.t === "motion") return this.setMotion(ws, att, msg.level);
    if (msg.t === "music") return this.setMusic(ws, att, msg);
    if (msg.t === "musicControl") return this.musicControl(ws, att, msg.cmd);
    if (msg.t === "nowPlaying") return this.reportNowPlaying(ws, att, msg);
    if (msg.t === "tutorial") return this.tutorialCommand(ws, att, msg.cmd);
    if (msg.t === "tutorialLang") return this.tutorialHostSet(ws, att, { lang: msg.lang, langChosen: true });
    if (msg.t === "tutorialTips") return this.tutorialHostSet(ws, att, { tips: msg.on });
    if (msg.t === "tutorialStep") return this.tutorialStep(ws, att, msg.chapter, msg.step);
    if (msg.t === "tutorialTipPlayed") return this.tutorialTipPlayed(ws, att, msg.tip);
    if (msg.t === "closeForNewGame") {
      if (att.role !== "board") return this.send(ws, { t: "error", reason: "not_allowed" });
      // Only a game in progress needs closing; a lobby or finished game is simply left behind.
      if (this.snap?.state.phase === "playing") await this.system({ type: "newGame" });
      return;
    }
    if (msg.t === "join") return this.join(ws, att, msg.nickname, msg.token);
    if (msg.t === "rejoin" && att.role === "joiner") return this.requestRejoin(ws, att, msg.seat);
    if (att.role === "board" || att.role === "joiner") {
      if (msg.t === "act") this.send(ws, { t: "ack", id: msg.id, ok: false, reason: "not_allowed" });
      else this.send(ws, { t: "error", reason: "not_allowed" });
      return;
    }
    if (msg.t === "act") return this.act(ws, att.seat, msg.id, msg.action);
    if (msg.t === "point") return this.point(ws, att.seat, msg);
    if (msg.t === "transfer") return this.issueTransfer(ws, att.seat, msg.seat);
    if (msg.t === "rejoinAnswer") return this.answerRejoin(ws, att.seat, msg.requestId, msg.allow);
    this.send(ws, { t: "error", reason: "not_allowed" });
  }

  private async hello(ws: WebSocket, att: Attachment, msg: Extract<ClientMessage, { t: "hello" }>): Promise<void> {
    if (att.role !== "pending") {
      this.send(ws, { t: "error", reason: "not_allowed" });
      return;
    }
    if (msg.v !== PROTOCOL_VERSION) {
      this.send(ws, { t: "error", reason: "old_version", fatal: true });
      ws.close(4009, "old_version");
      return;
    }
    if (await this.isBlocked(att.client)) {
      this.send(ws, { t: "error", reason: "too_many_attempts", fatal: true });
      ws.close(4029, "too_many_attempts");
      return;
    }
    const state = this.snap!.state;
    const roomId = this.roomId!;

    if (msg.board) {
      if (sameHash(await sha256(msg.board), this.meta("board_hash") ?? "")) {
        ws.serializeAttachment({ role: "board", client: att.client } satisfies Attachment);
        this.send(ws, { t: "welcome", role: "board", roomId });
        this.send(ws, { t: "sound", on: this.soundOn() });
    this.send(ws, this.musicMessage());
    this.send(ws, this.motionMessage());
        this.send(ws, this.tutorialMessage());
        this.sendState(ws, []);
        return;
      }
      return this.reject(ws, att.client, "room_not_found");
    }

    if (msg.seat) {
      const seat = await this.seatForSecret(msg.seat);
      const p = seat ? findPlayer(state, seat) : undefined;
      if (!seat || !p || (!p.inGame && p.outReason !== "bankrupt")) return this.reject(ws, att.client, "seat_invalid");
      return this.authenticateSeat(ws, att.client, seat);
    }

    if (msg.transfer) {
      const seat = await this.consumeTransfer(msg.transfer);
      if (!seat) return this.reject(ws, att.client, "transfer_invalid");
      const secret = randomSecret();
      this.ctx.storage.sql.exec("UPDATE seats SET secret_hash = ? WHERE seat = ?", await sha256(secret), seat);
      for (const old of this.socketsFor(seat)) {
        this.send(old, { t: "error", reason: "seat_invalid", fatal: true });
        old.serializeAttachment({ role: "pending", client: att.client } satisfies Attachment);
        old.close(4001, "seat_moved");
      }
      this.send(ws, { t: "seated", seat, seatSecret: secret });
      return this.authenticateSeat(ws, att.client, seat);
    }

    if (msg.join) {
      if (!sameHash(await sha256(msg.join), this.meta("join_hash") ?? "")) return this.reject(ws, att.client, "room_not_found");
      if (state.phase === "ended") {
        this.send(ws, { t: "error", reason: "game_over", fatal: true });
        ws.close(4003, "game_over");
        return;
      }
      ws.serializeAttachment({ role: "joiner", client: att.client } satisfies Attachment);
      this.send(ws, { t: "welcome", role: "joiner", roomId });
      this.sendState(ws, []);
      return;
    }
    return this.reject(ws, att.client, "not_authenticated");
  }

  private async reject(ws: WebSocket, client: string, reason: ServerError): Promise<void> {
    await this.recordFailure(client);
    logWarn({ room: this.roomId ?? undefined, event: "hello_rejected", reason });
    this.send(ws, { t: "error", reason, fatal: true });
    ws.close(4001, reason);
  }

  private async authenticateSeat(ws: WebSocket, client: string, seat: SeatId): Promise<void> {
    ws.serializeAttachment({ role: "seat", client, seat } satisfies Attachment);
    this.send(ws, { t: "welcome", role: "seat", seat, roomId: this.roomId! });
    this.send(ws, { t: "sound", on: this.soundOn() });
    this.send(ws, this.musicMessage());
    this.send(ws, this.motionMessage());
    this.send(ws, this.tutorialMessage());
    this.sendNowPlaying(ws, seat);
    const p = findPlayer(this.snap!.state, seat);
    // A reconnecting phone always gets the game, even if marking it connected could not be saved.
    if (!(p && !p.connected && p.inGame && (await this.system({ type: "connect", seat })))) this.sendState(ws, []);
    if (this.snap!.state.host === seat) {
      for (const r of this.openRejoins()) this.send(ws, { t: "rejoinRequest", requestId: r.id, seat: r.seat, expiresAt: r.expires_at });
    }
  }

  // ------------------------------------------------------------ sound setting (a display preference, kept outside the game state)

  /** Sound effects on the board are on until the board or the host turns them off. */
  private soundOn(): boolean {
    return this.meta("sound") !== "0";
  }

  /** Only the board screen and the current host's phone may change the room's sound setting. */
  private setSound(ws: WebSocket, att: Attachment, on: boolean): void {
    const allowed = att.role === "board" || (att.role === "seat" && this.snap!.state.host === att.seat);
    if (!allowed) {
      this.send(ws, { t: "error", reason: "not_host" });
      return;
    }
    if (on === this.soundOn()) return;
    this.ctx.storage.sql.exec("INSERT INTO meta (key, value) VALUES ('sound', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", on ? "1" : "0");
    for (const other of this.ctx.getWebSockets()) {
      const a = other.deserializeAttachment() as Attachment;
      if (a.role === "board" || a.role === "seat") this.send(other, { t: "sound", on });
    }
  }

  // ------------------------------------------------------------ pinging the board (shown once, never part of the game)

  /** When each seat last pinged. Only in memory: losing it on a restart is harmless. */
  private lastPoint = new Map<SeatId, number>();

  private point(ws: WebSocket, seat: SeatId, msg: Extract<ClientMessage, { t: "point" }>): void {
    const s = this.snap!.state;
    const refuse = (reason: ServerError) => this.send(ws, { t: "ack", id: msg.id, ok: false, reason });
    if (s.phase !== "playing") return refuse("wrong_phase");
    if (s.paused) return refuse("paused");
    if (s.turn?.player !== seat) return refuse("not_your_turn");
    if (msg.at !== "token" && !isOwnable(manilaContent.squares[msg.at])) return refuse("not_property");
    const now = this.now();
    if (now - (this.lastPoint.get(seat) ?? -Infinity) < POINT_GAP_MS) return refuse("too_fast");
    this.lastPoint.set(seat, now);
    for (const other of this.ctx.getWebSockets()) {
      if ((other.deserializeAttachment() as Attachment).role === "board") this.send(other, { t: "pointed", seat, at: msg.at });
    }
    this.send(ws, { t: "ack", id: msg.id, ok: true });
  }

  // ------------------------------------------------------------ board motion (a display preference, outside the game state)

  private motionMessage(): Extract<ServerMessage, { t: "motion" }> {
    const v = this.meta("motion");
    return { t: "motion", level: v === "full" || v === "simple" || v === "off" ? v : null };
  }

  /** The board or the host may change how much the board animates; everyone is told. */
  private setMotion(ws: WebSocket, att: Attachment, level: MotionLevel): void {
    const allowed = att.role === "board" || (att.role === "seat" && this.snap!.state.host === att.seat);
    if (!allowed) {
      this.send(ws, { t: "error", reason: "not_host" });
      return;
    }
    // Choosing the same level again is still passed on: the board may have reduced its own motion since.
    if (this.motionMessage().level !== level) this.ctx.storage.sql.exec("INSERT INTO meta (key, value) VALUES ('motion', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", level);
    for (const other of this.ctx.getWebSockets()) {
      const a = other.deserializeAttachment() as Attachment;
      if (a.role === "board" || a.role === "seat") this.send(other, this.motionMessage());
    }
  }

  // ------------------------------------------------------------ voice tutorial (outside the game state, kept in the room)

  private tutorialState(): TutorialState {
    try {
      const v = JSON.parse(this.meta("tutorial") ?? "null") as Partial<TutorialState> | null;
      if (!v) return { ...TUTORIAL_DEFAULT, tipsPlayed: [] };
      const chapter = Number.isInteger(v.chapter) && v.chapter! >= 0 && v.chapter! < TUTORIAL_CHAPTER_STEPS.length ? v.chapter! : 0;
      const step = Number.isInteger(v.step) && v.step! >= 0 && v.step! < TUTORIAL_CHAPTER_STEPS[chapter]! ? v.step! : 0;
      return {
        playing: v.playing === true,
        paused: v.paused === true,
        chapter,
        step,
        lang: v.lang === "tl" ? "tl" : "en",
        langChosen: v.langChosen === true,
        tips: v.tips !== false,
        tipsPlayed: Array.isArray(v.tipsPlayed) ? v.tipsPlayed.filter((t): t is TipId => (TIP_IDS as readonly string[]).includes(t)) : [],
      };
    } catch {
      return { ...TUTORIAL_DEFAULT, tipsPlayed: [] };
    }
  }

  private tutorialMessage(): Extract<ServerMessage, { t: "tutorial" }> {
    return { t: "tutorial", state: this.tutorialState() };
  }

  /** Saves the tutorial state and tells the board and every seat, if anything changed. */
  private setTutorial(next: TutorialState): void {
    if (JSON.stringify(next) === JSON.stringify(this.tutorialState())) return;
    this.ctx.storage.sql.exec("INSERT INTO meta (key, value) VALUES ('tutorial', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(next));
    const msg = this.tutorialMessage();
    for (const other of this.ctx.getWebSockets()) {
      const a = other.deserializeAttachment() as Attachment;
      if (a.role === "board" || a.role === "seat") this.send(other, msg);
    }
  }

  private isHost(att: Attachment): boolean {
    return att.role === "seat" && this.snap!.state.host === att.seat;
  }

  /** Host only: start (in the lobby), pause, resume, next or previous chapter, stop. */
  private tutorialCommand(ws: WebSocket, att: Attachment, cmd: TutorialCommand): void {
    if (!this.isHost(att)) return this.send(ws, { t: "error", reason: "not_host" });
    const t = this.tutorialState();
    const last = TUTORIAL_CHAPTER_STEPS.length - 1;
    if (cmd === "start") {
      if (this.snap!.state.phase !== "lobby") return this.send(ws, { t: "error", reason: "wrong_phase" });
      return this.setTutorial({ ...t, playing: true, paused: false, chapter: 0, step: 0 });
    }
    if (!t.playing) return;
    if (cmd === "pause") return this.setTutorial({ ...t, paused: true });
    if (cmd === "resume") return this.setTutorial({ ...t, paused: false });
    if (cmd === "stop") return this.setTutorial({ ...t, playing: false, paused: false, chapter: 0, step: 0 });
    if (cmd === "next") return this.setTutorial(t.chapter >= last ? { ...t, playing: false, paused: false, chapter: 0, step: 0 } : { ...t, chapter: t.chapter + 1, step: 0 });
    return this.setTutorial({ ...t, chapter: Math.max(0, t.chapter - 1), step: 0 });
  }

  private tutorialHostSet(ws: WebSocket, att: Attachment, change: Partial<Pick<TutorialState, "lang" | "langChosen" | "tips">>): void {
    if (!this.isHost(att)) return this.send(ws, { t: "error", reason: "not_host" });
    this.setTutorial({ ...this.tutorialState(), ...change });
  }

  /**
   * Board only: the line it was playing ended. Accepted only for the step right after the current one, so
   * two boards on one room move the tour on once. The step after the last line ends the tour.
   */
  private tutorialStep(ws: WebSocket, att: Attachment, chapter: number, step: number): void {
    if (att.role !== "board") return this.send(ws, { t: "error", reason: "not_allowed" });
    const t = this.tutorialState();
    if (!t.playing || t.paused) return this.send(ws, { t: "error", reason: "not_allowed" });
    const next = t.step + 1 < TUTORIAL_CHAPTER_STEPS[t.chapter]! ? { chapter: t.chapter, step: t.step + 1 } : { chapter: t.chapter + 1, step: 0 };
    if (chapter !== next.chapter || step !== next.step) return this.send(ws, { t: "error", reason: "not_allowed" });
    if (next.chapter >= TUTORIAL_CHAPTER_STEPS.length) return this.setTutorial({ ...t, playing: false, paused: false, chapter: 0, step: 0 });
    this.setTutorial({ ...t, ...next });
  }

  /** Board only: a first-time tip has played; it will not play again this game. */
  private tutorialTipPlayed(ws: WebSocket, att: Attachment, tip: TipId): void {
    if (att.role !== "board") return this.send(ws, { t: "error", reason: "not_allowed" });
    const t = this.tutorialState();
    if (this.snap!.state.phase !== "playing" || !t.tips || t.tipsPlayed.includes(tip)) return;
    this.setTutorial({ ...t, tipsPlayed: [...t.tipsPlayed, tip] });
  }

  /** The tour ends when the game starts (and tips start fresh), and stops when the host changes in the lobby. */
  private tutorialAfter(events: GameEvent[]): void {
    let t = this.tutorialState();
    // The opening roll comes before "started"; the tour ends as soon as the lobby closes.
    if (t.playing && (this.snap!.state.phase !== "lobby" || events.some((e) => e.type === "hostChanged"))) t = { ...t, playing: false, paused: false, chapter: 0, step: 0 };
    if (events.some((e) => e.type === "started")) t = { ...t, tipsPlayed: [] };
    this.setTutorial(t);
  }

  // ------------------------------------------------------------ music setting and the host's playlist (also outside the game state)

  private musicMessage(): Extract<ServerMessage, { t: "music" }> {
    return { t: "music", on: this.meta("music") !== "0", playlist: this.meta("playlist") || null };
  }

  /** The board or the host may turn music on or off; only the host may set the playlist. */
  private setMusic(ws: WebSocket, att: Attachment, msg: Extract<ClientMessage, { t: "music" }>): void {
    const isHost = att.role === "seat" && this.snap!.state.host === att.seat;
    if (!(isHost || att.role === "board") || (msg.playlist !== undefined && !isHost)) {
      this.send(ws, { t: "error", reason: "not_host" });
      return;
    }
    const before = this.musicMessage();
    const set = (key: string, value: string) =>
      this.ctx.storage.sql.exec("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
    if (msg.on !== undefined && msg.on !== before.on) set("music", msg.on ? "1" : "0");
    if (msg.playlist !== undefined && msg.playlist !== before.playlist) set("playlist", msg.playlist ?? "");
    const after = this.musicMessage();
    if (after.on === before.on && after.playlist === before.playlist) return;
    for (const other of this.ctx.getWebSockets()) {
      const a = other.deserializeAttachment() as Attachment;
      if (a.role === "board" || a.role === "seat") this.send(other, after);
    }
  }

  /** Host only: play, pause or skip on the board. The board does it and reports back with nowPlaying. */
  private musicControl(ws: WebSocket, att: Attachment, cmd: MusicCommand): void {
    if (!(att.role === "seat" && this.snap!.state.host === att.seat)) {
      this.send(ws, { t: "error", reason: "not_host" });
      return;
    }
    for (const other of this.ctx.getWebSockets()) {
      if ((other.deserializeAttachment() as Attachment).role === "board") this.send(other, { t: "musicControl", cmd });
    }
  }

  /** Board only: what its playlist plays now. Kept in memory (it is not game state) and passed to the host's phone. */
  private reportNowPlaying(ws: WebSocket, att: Attachment, msg: Extract<ClientMessage, { t: "nowPlaying" }>): void {
    if (att.role !== "board") {
      this.send(ws, { t: "error", reason: "not_allowed" });
      return;
    }
    this.nowPlaying = { t: "nowPlaying", title: msg.title, artist: msg.artist, playing: msg.playing, needsTap: msg.needsTap };
    const host = this.snap?.state.host;
    for (const other of this.ctx.getWebSockets()) {
      const a = other.deserializeAttachment() as Attachment;
      if (a.role === "seat" && a.seat === host) this.send(other, this.nowPlaying);
    }
  }

  /** Sends what the board is playing to a phone that just connected, if it is the host's. */
  private sendNowPlaying(ws: WebSocket, seat: SeatId): void {
    if (this.nowPlaying && this.snap?.state.host === seat) this.send(ws, this.nowPlaying);
  }

  // ------------------------------------------------------------ rejoin requests (after the start, approved by the host)

  /** Seats a join-link device may ask for: players in the game (or bankrupt, watching) who are disconnected. */
  private rejoinable(): { seat: SeatId; nickname: string; token: string }[] {
    const s = this.snap!.state;
    if (s.phase !== "playing") return [];
    return s.players
      .filter((p) => (p.inGame || p.outReason === "bankrupt") && !p.connected)
      .map((p) => ({ seat: p.id, nickname: p.nickname, token: p.token }));
  }

  private openRejoins(): { id: string; seat: string; expires_at: number }[] {
    this.ctx.storage.sql.exec("DELETE FROM rejoins WHERE expires_at < ?", this.now());
    return this.ctx.storage.sql.exec<{ id: string; seat: string; expires_at: number }>("SELECT id, seat, expires_at FROM rejoins").toArray();
  }

  private hostSockets(): WebSocket[] {
    const host = this.snap?.state.host;
    return host ? this.socketsFor(host) : [];
  }

  private requesterOf(id: string): WebSocket | undefined {
    return this.ctx.getWebSockets().find((w) => {
      const a = w.deserializeAttachment() as Attachment;
      return a.role === "joiner" && a.request === id;
    });
  }

  private closeRejoin(id: string): void {
    this.ctx.storage.sql.exec("DELETE FROM rejoins WHERE id = ?", id);
    for (const h of this.hostSockets()) this.send(h, { t: "rejoinClosed", requestId: id });
  }

  private async requestRejoin(ws: WebSocket, att: Extract<Attachment, { role: "joiner" }>, seat: SeatId): Promise<void> {
    if (this.snap!.state.phase !== "playing") {
      this.send(ws, { t: "error", reason: "wrong_phase" });
      return;
    }
    if (!this.rejoinable().some((o) => o.seat === seat)) {
      this.send(ws, { t: "error", reason: "player_connected" });
      return;
    }
    if (att.request) this.closeRejoin(att.request);
    const id = randomId(16);
    const expiresAt = this.now() + REJOIN_TTL_MS;
    this.ctx.storage.sql.exec("INSERT INTO rejoins (id, seat, expires_at) VALUES (?, ?, ?)", id, seat, expiresAt);
    ws.serializeAttachment({ role: "joiner", client: att.client, request: id } satisfies Attachment);
    this.send(ws, { t: "rejoinPending", seat, expiresAt });
    for (const h of this.hostSockets()) this.send(h, { t: "rejoinRequest", requestId: id, seat, expiresAt });
  }

  private async answerRejoin(ws: WebSocket, from: SeatId, id: string, allow: boolean): Promise<void> {
    if (this.snap!.state.host !== from) {
      this.send(ws, { t: "error", reason: "not_host" });
      return;
    }
    const row = this.openRejoins().find((r) => r.id === id);
    const requester = this.requesterOf(id);
    this.closeRejoin(id);
    if (!row || !requester) {
      if (requester) this.send(requester, { t: "error", reason: "rejoin_expired" });
      this.send(ws, { t: "error", reason: "rejoin_expired" });
      return;
    }
    const att = requester.deserializeAttachment() as Extract<Attachment, { role: "joiner" }>;
    requester.serializeAttachment({ role: "joiner", client: att.client } satisfies Attachment);
    if (!allow) {
      this.send(requester, { t: "error", reason: "rejoin_denied" });
      return;
    }
    if (!this.rejoinable().some((o) => o.seat === row.seat)) {
      this.send(requester, { t: "error", reason: "player_connected" });
      this.send(ws, { t: "error", reason: "player_connected" });
      return;
    }
    const secret = randomSecret();
    this.ctx.storage.sql.exec("UPDATE seats SET secret_hash = ? WHERE seat = ?", await sha256(secret), row.seat);
    this.ctx.storage.sql.exec("DELETE FROM transfers WHERE seat = ?", row.seat);
    for (const other of this.openRejoins().filter((r) => r.seat === row.seat)) {
      const asker = this.requesterOf(other.id);
      this.closeRejoin(other.id);
      if (asker) this.send(asker, { t: "error", reason: "rejoin_denied" });
    }
    for (const old of this.socketsFor(row.seat)) {
      this.send(old, { t: "error", reason: "seat_invalid", fatal: true });
      old.serializeAttachment({ role: "pending", client: att.client } satisfies Attachment);
      old.close(4001, "seat_moved");
    }
    this.send(requester, { t: "seated", seat: row.seat, seatSecret: secret });
    await this.authenticateSeat(requester, att.client, row.seat);
  }

  private async join(ws: WebSocket, att: Attachment, nickname: string, token: string): Promise<void> {
    if (att.role !== "joiner") {
      this.send(ws, { t: "error", reason: "not_allowed" });
      return;
    }
    const seat = randomId(16);
    const now = this.now();
    const r = apply(this.snap!.state, { type: "join", seat, nickname, token }, { actor: null, now, random: this.random });
    if (!r.ok) {
      this.send(ws, { t: "error", reason: r.reason });
      return;
    }
    const secret = randomSecret();
    const hash = await sha256(secret);
    const snap: Snapshot = { state: r.state, lastActivity: now };
    try {
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec("INSERT INTO seats (seat, secret_hash) VALUES (?, ?)", seat, hash);
        this.writeRows(snap);
      });
    } catch (err) {
      logError({ room: this.roomId ?? undefined, event: "save_failed" }, err);
      this.send(ws, { t: "error", reason: "try_again" });
      return;
    }
    this.snap = snap;
    this.send(ws, { t: "seated", seat, seatSecret: secret });
    ws.serializeAttachment({ role: "seat", client: att.client, seat } satisfies Attachment);
    this.send(ws, { t: "welcome", role: "seat", seat, roomId: this.roomId! });
    this.send(ws, { t: "sound", on: this.soundOn() });
    this.send(ws, this.musicMessage());
    this.send(ws, this.motionMessage());
    this.send(ws, this.tutorialMessage());
    this.broadcast(r.events);
    await this.scheduleAlarm();
  }

  private async act(ws: WebSocket, seat: SeatId, id: string, action: Action): Promise<void> {
    const key = `${seat}:${id}`;
    const prior = this.ctx.storage.sql.exec<{ result: string }>("SELECT result FROM journal WHERE key = ?", key).toArray()[0];
    if (prior) {
      const res = JSON.parse(prior.result) as JournalRow;
      this.send(ws, { t: "ack", id, ok: res.ok, ...(res.reason ? { reason: res.reason } : {}) });
      return;
    }
    const now = this.now();
    const r = apply(this.snap!.state, action, { actor: seat, now, random: this.random });
    if (!r.ok) {
      this.send(ws, { t: "ack", id, ok: false, reason: r.reason });
      return;
    }
    const snap: Snapshot = { state: r.state, lastActivity: now };
    try {
      this.persist(snap, { key, result: { ok: true }, events: r.events });
    } catch (err) {
      logError({ room: this.roomId ?? undefined, event: "save_failed" }, err);
      this.send(ws, { t: "ack", id, ok: false, reason: "try_again" });
      return;
    }
    this.snap = snap;
    this.send(ws, { t: "ack", id, ok: true });
    this.broadcast(r.events);
    await this.closeRemovedSeats();
    await this.scheduleAlarm();
  }

  /** Applies a server-originated action (connect, disconnect, tick). */
  /** Returns false if the change could not be saved (nothing was broadcast then). */
  private async system(action: Action): Promise<boolean> {
    if (!this.snap) return false;
    const r = apply(this.snap.state, action, { actor: null, now: this.now(), random: this.random });
    if (!r.ok) return false;
    const snap: Snapshot = { state: r.state, lastActivity: this.snap.lastActivity };
    try {
      this.persist(snap);
    } catch (err) {
      logError({ room: this.roomId ?? undefined, event: "save_failed" }, err);
      return false;
    }
    this.snap = snap;
    if (r.events.length > 0 || action.type !== "tick") this.broadcast(r.events);
    await this.closeRemovedSeats();
    await this.scheduleAlarm();
    return true;
  }

  // ------------------------------------------------------------ seat transfer

  private async issueTransfer(ws: WebSocket, from: SeatId, target: SeatId): Promise<void> {
    const state = this.snap!.state;
    if (state.host !== from) {
      this.send(ws, { t: "error", reason: "not_host" });
      return;
    }
    const p = findPlayer(state, target);
    if (!p || !p.inGame) {
      this.send(ws, { t: "error", reason: "unknown_player" });
      return;
    }
    const code = randomSecret();
    const expiresAt = this.now() + TRANSFER_TTL_MS;
    this.ctx.storage.sql.exec("DELETE FROM transfers WHERE seat = ? OR expires_at < ?", target, this.now());
    this.ctx.storage.sql.exec("INSERT INTO transfers (code_hash, seat, expires_at) VALUES (?, ?, ?)", await sha256(code), target, expiresAt);
    this.send(ws, { t: "transferCode", seat: target, code, expiresAt });
  }

  private async consumeTransfer(code: string): Promise<SeatId | null> {
    const hash = await sha256(code);
    const row = this.ctx.storage.sql.exec<{ seat: string; expires_at: number }>("SELECT seat, expires_at FROM transfers WHERE code_hash = ?", hash).toArray()[0];
    if (!row) return null;
    this.ctx.storage.sql.exec("DELETE FROM transfers WHERE code_hash = ?", hash);
    if (row.expires_at < this.now()) return null;
    const p = findPlayer(this.snap!.state, row.seat);
    return p?.inGame ? row.seat : null;
  }

  private async seatForSecret(secret: string): Promise<SeatId | null> {
    const hash = await sha256(secret);
    const rows = this.ctx.storage.sql.exec<{ seat: string; secret_hash: string }>("SELECT seat, secret_hash FROM seats").toArray();
    return rows.find((r) => sameHash(r.secret_hash, hash))?.seat ?? null;
  }

  // ------------------------------------------------------------ alarms: clocks, host handover, expiry

  override async alarm(): Promise<void> {
    this.alarmAt = null;
    if (!this.snap) return;
    const now = this.now();
    if (now - this.snap.lastActivity >= ROOM_TTL_MS) {
      await this.destroy();
      return;
    }
    if (this.snap.state.phase !== "ended") await this.system({ type: "tick" });
    else await this.scheduleAlarm();
  }

  private nextAlarm(): number | null {
    if (!this.snap) return null;
    const now = this.now();
    const s = this.snap.state;
    let next = this.snap.lastActivity + ROOM_TTL_MS;
    if (s.phase !== "ended" && clocksRunning(s)) next = Math.min(next, now + TICK_MS);
    const host = findPlayer(s, s.host);
    if (s.phase !== "ended" && host && !host.connected && host.disconnectedAt !== null) {
      next = Math.min(next, Math.max(now + 1000, host.disconnectedAt + HOST_HANDOVER_MS + 500));
    }
    return next;
  }

  private async scheduleAlarm(): Promise<void> {
    const next = this.nextAlarm();
    if (next === null || next === this.alarmAt) return;
    this.alarmAt = next;
    await this.ctx.storage.setAlarm(next);
  }

  /** Deletes everything this room stored. */
  async destroy(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      this.send(ws, { t: "error", reason: "room_not_found", fatal: true });
      try {
        ws.close(4004, "room_not_found");
      } catch {
        // ignore
      }
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.snap = null;
    this.roomId = null;
    this.alarmAt = null;
  }

  // ------------------------------------------------------------ fan-out

  private socketsFor(seat: SeatId): WebSocket[] {
    return this.ctx.getWebSockets().filter((w) => {
      const a = w.deserializeAttachment() as Attachment;
      return a.role === "seat" && a.seat === seat;
    });
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // socket already gone
    }
  }

  private sendState(ws: WebSocket, events: GameEvent[]): void {
    const att = ws.deserializeAttachment() as Attachment;
    if (att.role === "pending" || !this.snap) return;
    const state = this.snap.state;
    if (att.role === "joiner" && state.phase !== "lobby") {
      if (state.phase === "ended") {
        this.send(ws, { t: "error", reason: "game_over", fatal: true });
        ws.close(4003, "game_over");
        return;
      }
      this.send(ws, { t: "rejoinOptions", players: this.rejoinable() });
      return;
    }
    const priv = att.role === "seat" ? privateView(state, att.seat) : null;
    this.send(ws, { t: "state", public: publicView(state), private: priv, events, serverNow: this.now() });
  }

  private broadcast(events: GameEvent[]): void {
    for (const ws of this.ctx.getWebSockets()) this.sendState(ws, events);
    this.tutorialAfter(events);
    if (events.some((e) => e.type === "hostChanged")) {
      const open = this.openRejoins();
      for (const h of this.hostSockets()) for (const r of open) this.send(h, { t: "rejoinRequest", requestId: r.id, seat: r.seat, expiresAt: r.expires_at });
    }
  }

  /** Disconnects sockets of seats that were kicked in the lobby, removed or left. */
  private async closeRemovedSeats(): Promise<void> {
    const state = this.snap!.state;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Attachment;
      if (a.role !== "seat") continue;
      const p = findPlayer(state, a.seat);
      if (p && (p.inGame || p.outReason === "bankrupt")) continue;
      this.send(ws, { t: "error", reason: "seat_invalid", fatal: true });
      ws.serializeAttachment({ role: "pending", client: a.client } satisfies Attachment);
      ws.close(4001, "removed");
      if (!p) this.ctx.storage.sql.exec("DELETE FROM seats WHERE seat = ?", a.seat);
    }
  }

  // ------------------------------------------------------------ rate limiting

  private limiter(client: string) {
    return this.env.LIMITER.getByName(client);
  }

  private async isBlocked(client: string): Promise<boolean> {
    return this.limiter(client).blocked();
  }

  private async recordFailure(client: string): Promise<void> {
    await this.limiter(client).fail();
  }
}
