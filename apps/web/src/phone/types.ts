import type { Action, PointAt, PrivateView, PublicView } from "@mte/engine";
import type { Moving } from "../lib/inStep";
import type { Ack } from "../lib/net";

export interface PhoneProps {
  pub: PublicView;
  priv: PrivateView;
  /** Sends an action; resolves with the server's answer. */
  act: (a: Action) => Promise<Ack>;
  /** Pings the board: the player's own token, or a property. */
  point?: (at: PointAt) => Promise<Ack>;
  /** Opens a property's card on this phone only. */
  openCard?: (square: number) => void;
  /** A token on its way on the board. Until it arrives, `pub` and `priv` are from before that roll. */
  moving?: Moving | null;
  /** Switches to another section of the phone. */
  goTo?: (tab: Tab) => void;
  /** What is left of the turn, counting down, when the turn timer runs. */
  turnMs?: number | null;
}

export type Tab = "hand" | "manage" | "trade" | "options";
