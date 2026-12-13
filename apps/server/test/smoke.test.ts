import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

describe("server", () => {
  it("answers health checks", async () => {
    const res = await exports.default.fetch("https://example.com/api/health");
    expect(await res.json()).toEqual({ ok: true });
  });
  it("has a room durable object", async () => {
    const stub = env.ROOMS.getByName("smoke");
    expect(await stub.ping()).toBe("pong");
  });
});
