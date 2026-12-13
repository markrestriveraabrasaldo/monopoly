import { DurableObject } from "cloudflare:workers";

export class RoomObject extends DurableObject<Env> {
  async ping(): Promise<string> {
    return "pong";
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return Response.json({ ok: true });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
