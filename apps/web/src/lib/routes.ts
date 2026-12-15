export type Route =
  | { name: "home" }
  | { name: "board"; roomId: string; boardSecret: string; joinSecret: string | null }
  | { name: "join"; roomId: string; joinSecret: string }
  | { name: "play"; roomId: string }
  | { name: "move"; roomId: string; code: string };

/** Secrets live in the URL fragment, which browsers never send to the server. */
export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [name, a, b, c] = parts;
  if (name === "board" && a && b) return { name: "board", roomId: a, boardSecret: b, joinSecret: c ?? null };
  if (name === "join" && a && b) return { name: "join", roomId: a, joinSecret: b };
  if (name === "play" && a) return { name: "play", roomId: a };
  if (name === "move" && a && b) return { name: "move", roomId: a, code: b };
  return { name: "home" };
}

export function joinLink(origin: string, roomId: string, joinSecret: string): string {
  return `${origin}/#/join/${encodeURIComponent(roomId)}/${encodeURIComponent(joinSecret)}`;
}

export function boardHash(roomId: string, boardSecret: string, joinSecret: string): string {
  return `#/board/${encodeURIComponent(roomId)}/${encodeURIComponent(boardSecret)}/${encodeURIComponent(joinSecret)}`;
}

export function moveLink(origin: string, roomId: string, code: string): string {
  return `${origin}/#/move/${encodeURIComponent(roomId)}/${encodeURIComponent(code)}`;
}

/** Like `go`, but the page left behind is not in the history, so Back does not bounce between two games. */
export function goInstead(hash: string): void {
  location.replace(hash);
}

export function go(hash: string): void {
  location.hash = hash;
}
