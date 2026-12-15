import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface Pending {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  art?: ReactNode;
  resolve: (ok: boolean) => void;
}

type Ask = (title: string, opts?: { body?: string; confirmLabel?: string; cancelLabel?: string; art?: ReactNode }) => Promise<boolean>;

const Ctx = createContext<Ask>(async () => false);

/** One shared confirm step for every action that cannot be taken back. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const ask = useCallback<Ask>(
    (title, opts) =>
      new Promise<boolean>((resolve) => setPending((old) => (old?.resolve(false), { title, body: opts?.body, confirmLabel: opts?.confirmLabel ?? "Confirm", cancelLabel: opts?.cancelLabel ?? "Cancel", art: opts?.art, resolve }))),
    [],
  );
  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  return (
    <Ctx.Provider value={ask}>
      {children}
      {pending && (
        <div className="modal-backdrop" role="presentation">
          <div className={pending.art ? "modal with-art" : "modal"} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">{pending.title}</h2>
            {pending.art}
            {pending.body && <p>{pending.body}</p>}
            <div className="row">
              <button type="button" onClick={() => close(false)}>
                {pending.cancelLabel}
              </button>
              <button type="button" className="primary" onClick={() => close(true)}>
                {pending.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export const useConfirm = (): Ask => useContext(Ctx);
