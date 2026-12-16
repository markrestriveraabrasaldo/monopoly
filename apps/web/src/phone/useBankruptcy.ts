import type { Action } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";

/** Declaring bankruptcy always asks first, wherever its button is. */
export function useBankruptcy(run: (a: Action) => Promise<boolean>): () => Promise<void> {
  const confirm = useConfirm();
  return async () => {
    if (await confirm("Declare bankruptcy?", { body: "Everything you own goes to who you owe. You're out of the game.", confirmLabel: "Declare bankruptcy" })) await run({ type: "declareBankruptcy", confirmed: true });
  };
}
