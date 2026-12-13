import { ROOM_ID_PATTERN, type CreatedRoom } from "@mte/engine";
import { randomId, randomSecret, sha256 } from "./crypto";
import { logError } from "./log";

export { RoomObject } from "./room";
export { LimiterObject } from "./limiter";

const SECURITY_HEADERS: Record<string, string> = {
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: SECURITY_HEADERS });
}

/** A hash of the caller's address, used only as a rate-limit key; the address itself is never stored or logged. */
async function clientKey(request: Request): Promise<string> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  return (await sha256(`limit:${ip}`)).slice(0, 32);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") return json({ ok: true });

    if (path === "/api/rooms" && request.method === "POST") {
      for (let attempt = 0; attempt < 3; attempt++) {
        const roomId = randomId(24);
        const created: CreatedRoom = { roomId, joinSecret: randomSecret(), boardSecret: randomSecret() };
        try {
          if (await env.ROOMS.getByName(roomId).create(roomId, created.joinSecret, created.boardSecret)) return json(created, 201);
        } catch (err) {
          logError({ event: "create_failed" }, err);
          return json({ error: "try_again" }, 503);
        }
      }
      return json({ error: "try_again" }, 503);
    }

    const ws = path.match(/^\/api\/rooms\/([^/]+)\/ws$/);
    if (ws) {
      const roomId = ws[1]!;
      if (request.headers.get("Upgrade") !== "websocket") return json({ error: "expected_websocket" }, 426);
      const key = await clientKey(request);
      if (!ROOM_ID_PATTERN.test(roomId)) {
        await env.LIMITER.getByName(key).fail();
        return json({ error: "room_not_found" }, 404);
      }
      if (await env.LIMITER.getByName(key).blocked()) return json({ error: "too_many_attempts" }, 429);
      const headers = new Headers(request.headers);
      headers.set("x-client-key", key);
      headers.delete("CF-Connecting-IP");
      return env.ROOMS.getByName(roomId).fetch(new Request(request.url, { headers, method: "GET" }));
    }

    if (path.startsWith("/api/")) return json({ error: "not_found" }, 404);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
