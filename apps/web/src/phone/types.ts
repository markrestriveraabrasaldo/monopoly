import type { Action, PointAt, PrivateView, PublicView } from "@mte/engine";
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
  /** Switches to another section of the phone. */
  goTo?: (tab: Tab) => void;
}

export type Tab = "hand" | "manage" | "trade" | "options";
