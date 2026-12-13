import type { CreatedRoom } from "@mte/engine";
import { boardHash, go } from "./routes";
import { boardStore } from "./storage";

/** Creates a fresh room and turns this screen into its board. Throws if the server can't be reached. */
export async function startNewGame(): Promise<void> {
  const res = await fetch("/api/rooms", { method: "POST" });
  if (!res.ok) throw new Error(String(res.status));
  const room = (await res.json()) as CreatedRoom;
  boardStore.set(room.roomId, { boardSecret: room.boardSecret, joinSecret: room.joinSecret });
  go(boardHash(room.roomId, room.boardSecret, room.joinSecret));
}
