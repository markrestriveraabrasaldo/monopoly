import type { Action, PrivateView, PublicView } from "@mte/engine";
import type { Ack } from "../lib/net";

export interface PhoneProps {
  pub: PublicView;
  priv: PrivateView;
  /** Sends an action; resolves with the server's answer. */
  act: (a: Action) => Promise<Ack>;
}
