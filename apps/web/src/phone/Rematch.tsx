import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ConfirmBox, useConfirm } from "../components/ConfirmDialog";
import { vibrate } from "../lib/vibrate";
import { manilaContent as C, type InvitedPlayer, type PublicView, type RematchAnswer, type SeatId, type ServerError } from "@mte/engine";
import { Drawn, TokenArt } from "../art";
import { bunting } from "../art/moments";
import { myResult, money, nameOf, reasonText, tokenOf } from "../lib/format";
import type { Ack } from "../lib/net";
import { JoinScreen } from "./JoinScreen";

/** "Ana", "Ana and Ben", "Ana, Ben and Carla". */
export const listNames = (names: string[]): string => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

const Vehicle = ({ token, className }: { token: string; className?: string }) => <TokenArt id={token} color={tokenOf(token)?.color ?? "#888"} className={className} />;

/** Everyone who can be called back: still in the game at the end, or bankrupt and watching. */
const comrades = (pub: PublicView) => pub.players.filter((p) => p.inGame || p.outReason === "bankrupt");

/** The blue sign every rematch screen has. */
export function RematchSign({ top, sub }: { top: string; sub: string }) {
  return (
    <>
      <div className="rm-flags" aria-hidden="true">
        <Drawn d={bunting({ w: 400, h: 56, n: 12, sag: 14, top: 5, half: 12, drop: 30 })} stretch />
      </div>
      <header className="rm-sign">
        <span className="rm-top">{top}</span>
        <h2>REMATCH!</h2>
        <span className="rm-sub">{sub}</span>
      </header>
    </>
  );
}

/** The players' vehicles lined up on the road; `dim` ones are not in (yet). */
export function VehicleRoad({ players }: { players: { token: string; dim?: boolean }[] }) {
  return (
    <div className="rm-road" aria-hidden="true">
      {players.map((p) => (
        <Vehicle key={p.token} token={p.token} className={p.dim ? "dim" : undefined} />
      ))}
    </div>
  );
}

/** One line about the game that just ended, with a way to its full results. */
function ResultLine({ pub, seat, onResults }: { pub: PublicView; seat: SeatId; onResults: () => void }) {
  const mine = pub.endReason === "newGame" ? null : myResult(pub, seat);
  if (!mine) return null;
  return (
    <div className="rm-card rm-result">
      <div>
        <b>{mine.place.startsWith("You share") ? "You tied for 1st" : mine.place}</b>
        {mine.worth !== null && <span>You were worth {money(mine.worth)}</span>}
      </div>
      <button type="button" onClick={onResults}>
        See results
      </button>
    </div>
  );
}

/** The question before a running game ends for a new one with the same players. */
function samePlayersQuestion(pub: PublicView, seat: SeatId, fromTv = false) {
  const everyone = comrades(pub);
  const called = everyone.filter((p) => p.id !== seat).map((p) => p.nickname);
  return {
    title: "New game with the same players?",
    art: <VehicleRoad players={everyone} />,
    body: `${fromTv ? "Someone asked for this on the TV. " : ""}This game ends now and nobody wins. ${listNames(called)} ${called.length > 1 ? "choose on their phones if they join" : "chooses on their phone whether to join"} the next one.`,
    cancelLabel: "Keep playing",
    confirmLabel: "End and play again",
  };
}

const CARRIES_ON = "This game carries on.";

/** Asks the host, then ends the running game and calls the same players to a new one. */
export function useSamePlayers(pub: PublicView, seat: SeatId, rematch?: (confirmed: boolean) => Promise<Ack>) {
  const confirm = useConfirm();
  const [calling, setCalling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef({ pub, rematch });
  latest.current = { pub, rematch };
  const call = useCallback(async () => {
    const { title, ...question } = samePlayersQuestion(latest.current.pub, seat);
    if (!(await confirm(title, question)) || !latest.current.rematch) return;
    setCalling(true);
    setError(null);
    const r = await latest.current.rematch(true);
    // On success the phone moves to the new lobby, so it stays busy until then.
    if (r.ok) return;
    setCalling(false);
    setError(`${reasonText(r.reason)} ${CARRIES_ON}`);
  }, [confirm, seat]);
  return { call, calling, error };
}

const ASK_VIBRATION = [160, 90, 160];
/** What the browser's list of tabs says while the host has a question to answer. */
const ASK_TITLE = "Answer the TV: new game?";

/**
 * On the host's phone during a game: "New game with same players" was pressed on the TV. The room keeps the
 * question until it is answered, so it stays over every tab, and is back after a reload or a phone that slept.
 */
export function TvAsk({ ask, pub, seat, rematch, keepPlaying }: { ask: { waiting: boolean; n: number }; pub: PublicView; seat: SeatId; rematch: (confirmed: boolean) => Promise<Ack>; keepPlaying: () => void }) {
  // The message this phone has answered; a newer one means the room still waits, for example after a lost connection.
  const [answered, setAnswered] = useState<number | null>(null);
  const [calling, setCalling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = ask.waiting && (calling || answered !== ask.n);
  useEffect(() => {
    if (!open) return;
    vibrate(ASK_VIBRATION);
    const before = document.title;
    document.title = ASK_TITLE;
    return () => {
      document.title = before;
      setError(null);
    };
  }, [open]);
  if (!open) return null;
  const { title, art, body, cancelLabel, confirmLabel } = samePlayersQuestion(pub, seat, true);
  return (
    <ConfirmBox title={title} art={art} body={body} error={error}>
      <button
        type="button"
        disabled={calling}
        onClick={() => {
          setAnswered(ask.n);
          keepPlaying();
        }}
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        className="primary"
        disabled={calling}
        onClick={async () => {
          setCalling(true);
          setError(null);
          const r = await rematch(true);
          // On success the phone moves to the new lobby, so it stays busy until then.
          if (r.ok) return;
          setCalling(false);
          setError(`${reasonText(r.reason)} ${CARRIES_ON}`);
        }}
      >
        {calling ? "Calling everyone…" : confirmLabel}
      </button>
    </ConfirmBox>
  );
}

/** The host's phone after a game: call everyone back with one tap. */
export function RematchAsk({ pub, seat, start, onResults }: { pub: PublicView; seat: SeatId; start: () => Promise<Ack>; onResults: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const others = comrades(pub).filter((p) => p.id !== seat);
  const press = async () => {
    setBusy(true);
    setError(null);
    const r = await start();
    // On success the phone moves to the new lobby, so the button stays busy until then.
    if (!r.ok) {
      setBusy(false);
      setError(reasonText(r.reason));
    }
  };
  return (
    <section className="rematch" aria-label="Rematch">
      <RematchSign top="Good game!" sub="One more round?" />
      <VehicleRoad players={comrades(pub)} />
      <div className="rm-card">
        <h3>Play again?</h3>
        <p>
          {others.length ? `${listNames(others.map((p) => p.nickname))} ${others.length > 1 ? "get" : "gets"} an invitation on ${others.length > 1 ? "their phones" : "their phone"}. Nobody scans again.` : "The TV opens a new lobby, and new players scan its code."}
        </p>
        <button type="button" className="primary big" disabled={busy} onClick={press}>
          {busy ? "Calling everyone…" : "Play again with everyone"}
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <ResultLine pub={pub} seat={seat} onResults={onResults} />
    </section>
  );
}

export interface Invite {
  from: string;
  answer: RematchAnswer;
  started: boolean;
  cancelled?: boolean;
}
export interface Refused {
  reason: ServerError;
  taken: { nicknames: string[]; tokens: string[] };
  n: number;
}

const PICK_AGAIN = new Set<ServerError>(["nickname_taken", "token_taken", "nickname_invalid", "token_invalid"]);

/** An invited player's phone: join with one tap, say no, or change their mind. */
export function RematchInvite({ pub, seat, invite, refused, answer, onResults }: { pub: PublicView; seat: SeatId; invite: Invite; refused: Refused | null; answer: (a: { yes: boolean; nickname?: string; token?: string }) => void; onResults: () => void }) {
  const me = pub.players.find((p) => p.id === seat);
  // Waiting for the room: until the answer it gave shows, or a refusal newer than the tap arrives.
  const [sent, setSent] = useState<{ answer: RematchAnswer; n: number } | null>(null);
  const seen = refused?.n ?? 0;
  const busy = sent !== null && sent.n === seen && sent.answer !== invite.answer;
  const say = (a: { yes: boolean; nickname?: string; token?: string }) => {
    setSent({ answer: a.yes ? "in" : "no", n: seen });
    answer(a);
  };
  if (!me) return null;
  const error = refused && (sent === null || sent.n !== seen) ? refused : null;
  const { from, started, cancelled } = invite;

  if (!started && !cancelled && refused && PICK_AGAIN.has(refused.reason) && invite.answer !== "in") {
    return (
      <section className="rematch" aria-label="Rematch">
        <RematchSign top={`${from} is calling`} sub="Sama ka ba?" />
        <JoinScreen
          pub={null}
          taken={refused.taken.tokens}
          initialName={me.nickname}
          initialToken={refused.taken.tokens.includes(me.token) ? null : me.token}
          title="Pick again to join"
          submitLabel="Join the rematch"
          serverError={busy ? null : refused.reason}
          onJoin={(nickname, token) => say({ yes: true, nickname, token })}
        />
      </section>
    );
  }

  const road = comrades(pub).map((p) => ({ token: p.token, dim: p.id !== seat && p.nickname !== from }));
  const no = invite.answer === "no";
  let body: ReactNode;
  if (cancelled)
    body = (
      <>
        <h3>The rematch was cancelled</h3>
        <p>It was cancelled on the TV before it started. When the next game is ready, scan its QR code.</p>
      </>
    );
  else if (invite.answer === "in")
    body = (
      <>
        <h3>You're in the rematch</h3>
        <p>Your seat is waiting for you.</p>
        <button type="button" className="primary big" onClick={() => say({ yes: true })}>
          Go to the rematch
        </button>
      </>
    );
  else if (started)
    body = (
      <>
        <h3>The rematch has started</h3>
        <p>{from}'s game began without you, so you can't join this one. You can watch on the TV, and join the next game.</p>
      </>
    );
  else if (no)
    body = (
      <>
        <h3>You're sitting this one out</h3>
        <p>The TV now shows that you're not joining, so nobody waits for you. You can still change your mind until {from} starts.</p>
        <button type="button" className="primary big" disabled={busy} onClick={() => say({ yes: true })}>
          Join after all
        </button>
      </>
    );
  else
    body = (
      <>
        <h3>Want to play again?</h3>
        <p>No need to scan. You keep your name and ride, and can change them after you join.</p>
        <div className="rm-me">
          <Vehicle token={me.token} />
          <div>
            You play as <strong>{me.nickname}</strong>
          </div>
        </div>
        <button type="button" className="primary big" disabled={busy} onClick={() => say({ yes: true })}>
          Yes, I'm in!
        </button>
        <button type="button" className="big" disabled={busy} onClick={() => say({ yes: false })}>
          Not this time
        </button>
      </>
    );
  return (
    <section className="rematch" aria-label="Rematch">
      <RematchSign top={no || started || cancelled ? `${from}'s game` : `${from} is calling`} sub={no || started || cancelled ? "Next time!" : "Sama ka ba?"} />
      <VehicleRoad players={road} />
      <div className="rm-card" role="status">
        {body}
        {error && (
          <p className="error" role="alert">
            {reasonText(error.reason)}
          </p>
        )}
      </div>
      <ResultLine pub={pub} seat={seat} onResults={onResults} />
    </section>
  );
}

/** In a rematch's lobby: who is in, who is deciding and who said no, and whether the host can start. */
export function RematchAnswers({
  pub,
  seat,
  invited,
  start,
  change,
  touring = false,
  tutorial,
}: {
  pub: PublicView;
  seat: SeatId;
  invited: InvitedPlayer[];
  start: () => void;
  change: (nickname: string, token: string) => Promise<Ack>;
  touring?: boolean;
  tutorial?: ReactNode;
}) {
  const [changing, setChanging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const me = pub.players.find((p) => p.id === seat);
  const isHost = pub.host === seat;
  const host = nameOf(pub)(pub.host);
  const n = pub.players.length;
  const deciding = invited.filter((i) => i.answer === "deciding").map((i) => i.nickname);
  const waitFor = listNames(deciding);
  const ready = n >= 2;
  if (changing && me)
    return (
      <section className="rematch" aria-label="Rematch">
        <RematchSign top={isHost ? "You're the host" : "You're in!"} sub="New look?" />
        <JoinScreen
          pub={null}
          taken={[...pub.players.map((p) => p.token), ...heldTokens(pub, invited)].filter((t) => t !== me.token)}
          initialName={me.nickname}
          initialToken={me.token}
          title="Change your name or ride"
          submitLabel="Save"
          serverError={problem}
          onCancel={() => setChanging(false)}
          onJoin={async (nickname, token) => {
            setProblem(null);
            const r = await change(nickname, token);
            if (r.ok) setChanging(false);
            else setProblem(r.reason ?? "try_again");
          }}
        />
      </section>
    );
  return (
    <section className="rematch" aria-label="Rematch">
      <RematchSign top={isHost ? "You're the host" : "You're in!"} sub="Who's in?" />
      <div className="rm-card">
        <ul className="rm-answers" aria-label="Answers">
          {pub.players.map((p) => (
            <li key={p.id}>
              <Vehicle token={p.token} />
              <span className="nm">{p.nickname}</span>
              <span className={`rm-chip ${p.id === pub.host && p.id !== seat ? "host" : "yes"}`}>{p.id === seat ? "You're in" : p.id === pub.host ? "Host" : "In"}</span>
            </li>
          ))}
          {[...invited].sort((a, b) => Number(a.answer === "no") - Number(b.answer === "no")).map((i) => (
            <li key={`i-${i.nickname}`} className={i.answer === "no" ? "out" : undefined}>
              <Vehicle token={i.token} />
              <span className="nm">{i.nickname}</span>
              <span className={`rm-chip ${i.answer === "no" ? "no" : "wait"}`}>{i.answer === "no" ? "Not this time" : "Deciding"}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="big rm-change" onClick={() => (setProblem(null), setChanging(true))}>
          Change my name or ride
        </button>
      </div>
      <div className="rm-card">
        <h3>{ready ? `${n} players are ready` : "One more player is needed"}</h3>
        <p role="status">
          {!isHost
            ? `${host} starts the game${deciding.length ? `, with or without ${waitFor}` : ""}. Stay on this page.`
            : ready
              ? deciding.length
                ? `You can start now, or wait for ${waitFor}.`
                : "Everyone has answered. Start when you like."
              : deciding.length
                ? `Waiting for ${waitFor} to answer. New players can scan the code on the TV.`
                : "Ask someone to scan the code on the TV."}
        </p>
        {tutorial}
        {isHost && (
          <button type="button" className={touring ? "big" : "primary big"} disabled={!ready} onClick={start}>
            Start game
          </button>
        )}
      </div>
    </section>
  );
}

/** Tokens a scanning player can't pick in a rematch's lobby: kept for undecided players while others are free. */
export function heldTokens(pub: PublicView, invited: InvitedPlayer[] | null): string[] {
  const held = (invited ?? []).filter((i) => i.answer === "deciding").map((i) => i.token);
  const used = new Set([...pub.players.map((p) => p.token), ...held]);
  return C.tokens.some((t) => !used.has(t.id)) ? held : [];
}
