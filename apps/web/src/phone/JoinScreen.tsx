import { useState } from "react";
import { manilaContent as C, NICKNAME_MAX, type PublicView } from "@mte/engine";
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
}) {
  const [nickname, setNickname] = useState(initialName);
  const [token, setToken] = useState<string | null>(initialToken);
  const [error, setError] = useState<string | null>(null);
  const taken = new Set([...(pub?.players.map((p) => p.token) ?? []), ...alsoTaken]);
  const full = (pub?.players.length ?? 0) >= 8;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateNickname(nickname) ?? (token ? null : "Pick a token.");
    setError(problem);
    if (!problem && token) onJoin(nickname.trim(), token);
  };

  return (
    <form className="panel join" onSubmit={submit}>
      <h1>{title}</h1>
      {full ? (
        <p className="error">{reasonText("room_full")}</p>
      ) : (
        <>
          <label>
            Your name
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={32} autoComplete="off" />
          </label>
          <fieldset>
            <legend>Pick your ride</legend>
            <div className="tokens">
              {C.tokens.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`token-pick${token === t.id ? " selected" : ""}`}
                  disabled={taken.has(t.id)}
                  aria-pressed={token === t.id}
                  onClick={() => setToken(t.id)}
                  style={{ borderColor: t.color }}
                >
                  <span className="dot" style={{ background: t.color }} />
                  {t.name}
                </button>
              ))}
            </div>
          </fieldset>
          {(error || serverError) && <p className="error" role="alert">{error ?? reasonText(serverError ?? undefined)}</p>}
          <button className="primary big" type="submit">
            {submitLabel}
          </button>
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
