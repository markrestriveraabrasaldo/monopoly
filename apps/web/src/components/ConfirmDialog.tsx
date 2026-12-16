import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

interface Pending {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  art?: ReactNode;
  keep?: boolean;
  resolve: (ok: boolean) => void;
}

/** With `keep`, going on as before is the highlighted answer and is already chosen for a remote or keyboard. */
type Ask = (title: string, opts?: { body?: string; confirmLabel?: string; cancelLabel?: string; art?: ReactNode; keep?: boolean }) => Promise<boolean>;

const Ctx = createContext<Ask>(async () => false);

/** The box every question is shown in. */
export function ConfirmBox({ title, art, body, error, tv = false, children }: { title: string; art?: ReactNode; body?: string; error?: string | null; tv?: boolean; children: ReactNode }) {
  return (
    <div className={tv ? "modal-backdrop modal-tv" : "modal-backdrop"} role="presentation">
      <div className={art ? "modal with-art" : "modal"} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{title}</h2>
        {art}
        {body && <p>{body}</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="row">{children}</div>
      </div>
    </div>
  );
}

/** One shared confirm step for every action that cannot be taken back. */
/** `tv` makes the questions large enough to read from across a room. */
export function ConfirmProvider({ tv = false, children }: { tv?: boolean; children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const ask = useCallback<Ask>(
    (title, opts) =>
      new Promise<boolean>((resolve) => setPending((old) => (old?.resolve(false), { title, body: opts?.body, confirmLabel: opts?.confirmLabel ?? "Confirm", cancelLabel: opts?.cancelLabel ?? "Cancel", art: opts?.art, keep: opts?.keep, resolve }))),
    [],
  );
  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  // Escape, or Back on a TV remote, answers nothing and leaves everything as it was.
  useEffect(() => {
    if (!pending) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      pending.resolve(false);
      setPending(null);
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [pending]);
  const yes = (
    <button key="yes" type="button" className={pending?.keep ? undefined : "primary"} onClick={() => close(true)}>
      {pending?.confirmLabel}
    </button>
  );
  const no = (
    <button key="no" type="button" className={pending?.keep ? "primary" : undefined} autoFocus={pending?.keep} onClick={() => close(false)}>
      {pending?.cancelLabel}
    </button>
  );
  return (
    <Ctx.Provider value={ask}>
      {children}
      {pending && (
        <ConfirmBox title={pending.title} art={pending.art} body={pending.body} tv={tv}>
          {pending.keep ? [yes, no] : [no, yes]}
        </ConfirmBox>
      )}
    </Ctx.Provider>
  );
}

export const useConfirm = (): Ask => useContext(Ctx);
