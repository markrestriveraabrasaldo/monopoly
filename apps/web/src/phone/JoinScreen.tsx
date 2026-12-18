import { useState } from "react";
import { manilaContent as C, MAX_PLAYERS, NICKNAME_MAX, type PublicView } from "@mte/engine";
import { TokenArt } from "../art";
import { reasonText } from "../lib/format";

export function validateNickname(raw: string): string | null {
  const n = raw.trim();
  if (n.length === 0) return "Enter a name.";
  if ([...n].length > NICKNAME_MAX) return `Use at most ${NICKNAME_MAX} characters.`;
  return null;
}

export function JoinScreen({
  pub,
  serverError,
  onJoin,
  taken: alsoTaken = [],
  initialName = "",
  initialToken = null,
  title = C.title,
  submitLabel = "Join game",
  onCancel,
  next,
}: {
  pub: PublicView | null;
  serverError: string | null;
  onJoin: (nickname: string, token: string) => void;
  /** Tokens that can't be picked although nobody seated has them. */
  taken?: string[];
  initialName?: string;
  initialToken?: string | null;
  title?: string;
  submitLabel?: string;
  onCancel?: () => void;
  /** What happens after the button, in one line. */
  next?: string;
}) {
  const [nickname, setNickname] = useState(initialName);
  const [token, setToken] = useState<string | null>(initialToken);
  const [error, setError] = useState<string | null>(null);
  const holder = new Map(pub?.players.map((p) => [p.token, p.nickname]));
  const taken = new Set([...holder.keys(), ...alsoTaken]);
  // Someone else can take it while this player is still typing.
  const lost = token !== null && token !== initialToken && taken.has(token);
  const full = (pub?.players.length ?? 0) >= MAX_PLAYERS;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateNickname(nickname) ?? (lost ? reasonText("token_taken") : token ? null : "Pick your ride.");
    setError(problem);
    if (!problem && token) onJoin(nickname.trim(), token);
  };

  return (
    <form className="panel join" onSubmit={submit}>
      <h1>{title}</h1>
      {full ? (
        <>
          <p className="error">{reasonText("room_full")}</p>
          <p>Ask the host to start a new game if more of you want to play.</p>
        </>
      ) : (
        <>
          <label>
            Your name
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={32} autoComplete="off" />
          </label>
          <fieldset>
            <legend>Pick your ride</legend>
            <div className="tokens">
              {C.tokens.map((t) => {
                const picked = token === t.id && !lost;
                return (
                <button
                  key={t.id}
                  type="button"
                  className={`token-pick${picked ? " selected" : ""}`}
                  disabled={taken.has(t.id)}
                  aria-pressed={picked}
                  onClick={() => {
                    setToken(t.id);
                    setError(null);
                  }}
                  style={{ borderColor: t.color }}
                >
                  <TokenArt id={t.id} color={t.color} />
                  <span className="token-name">{t.name}</span>
                  {taken.has(t.id) && <small className="token-by">{holder.has(t.id) ? `${holder.get(t.id)} has it` : "Taken"}</small>}
                </button>
                );
              })}
            </div>
          </fieldset>
          {(error || serverError || lost) && <p className="error" role="alert">{lost ? reasonText("token_taken") : (error ?? reasonText(serverError ?? undefined))}</p>}
          <button className="primary big" type="submit">
            {submitLabel}
          </button>
          {next && <p className="join-next">{next}</p>}
          {onCancel && (
            <button className="big" type="button" onClick={onCancel}>
              Cancel
            </button>
          )}
        </>
      )}
    </form>
  );
}
