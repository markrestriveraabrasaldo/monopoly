import { useCallback, useState } from "react";
import type { Action } from "@mte/engine";
import { reasonText } from "../lib/format";
import type { Ack } from "../lib/net";

/** Wraps act() so a button can't be tapped twice while waiting, and shows the refusal reason. */
export function useAction(act: (a: Action) => Promise<Ack>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(
    async (a: Action): Promise<boolean> => {
      if (busy) return false;
      setBusy(true);
      setError(null);
      try {
        const r = await act(a);
        if (!r.ok) setError(reasonText(r.reason));
        return r.ok;
      } finally {
        setBusy(false);
      }
    },
    [act, busy],
  );
  return { run, busy, error, setError };
}
