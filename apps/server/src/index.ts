import { ROOM_ID_PATTERN, type Action, type CreatedRoom, type GameState } from "@mte/engine";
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

/** Dice for the test hooks. */
const isFaces = (faces: unknown): faces is number[] => Array.isArray(faces) && faces.length <= 20 && faces.every((f) => Number.isInteger(f) && f >= 1 && f <= 6);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") {
      // `pnpm dev` only: the laptop's name on the Wi-Fi, for iPhones that can't connect to its number address.
      const lan = (env as Env & { LAN_NAME?: string }).LAN_NAME;
      return json(lan ? { ok: true, lan } : { ok: true });
    }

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

    // Local end-to-end tests only. Never enabled in a deployed environment.
    const hook = path.match(/^\/api\/test\/rooms\/([a-z0-9]{24})\/(advance|dice|setup|state|act)$/);
    if (hook && (request.method === "POST" || (request.method === "GET" && hook[2] === "state"))) {
      if ((env as Env & { TEST_HOOKS?: string }).TEST_HOOKS !== "1") return json({ error: "not_found" }, 404);
      const room = env.ROOMS.getByName(hook[1]!);
      if (request.method === "GET") return json({ state: await room.stateForTest() });
      const body = await request.json<{ ms?: unknown; faces?: unknown }>();
      if (hook[2] === "state") {
        const { state, seats } = body as { state?: GameState; seats?: { id: string; secret: string }[] };
        if (state?.version !== 1 || !Array.isArray(state.players) || !Array.isArray(seats)) return json({ error: "bad_request" }, 400);
        if (!(await room.loadForTest(state, seats))) return json({ error: "not_found" }, 404);
      } else if (hook[2] === "act") {
        const { actor, action, faces } = body as { actor?: unknown; action?: Action; faces?: unknown };
        if (!(actor === null || typeof actor === "string") || typeof action?.type !== "string" || !isFaces(faces)) return json({ error: "bad_request" }, 400);
        return json(await room.actForTest(actor, action, faces));
      } else if (hook[2] === "setup") {
        await room.setupForTest(body as Parameters<typeof room.setupForTest>[0]);
      } else if (hook[2] === "advance") {
        const ms = body.ms;
        if (typeof ms !== "number" || !Number.isInteger(ms) || ms <= 0 || ms > 3 * 3_600_000) return json({ error: "bad_request" }, 400);
        await room.advanceForTest(ms);
      } else {
        const faces = body.faces;
        if (!isFaces(faces)) return json({ error: "bad_request" }, 400);
        await room.setDiceForTest(faces);
      }
      return json({ ok: true });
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
