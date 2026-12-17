import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

describe("worker", () => {
  it("answers health checks", async () => {
    const res = await exports.default.fetch("https://example.com/api/health");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(JSON.stringify({ ok: true }));
  });
  it("returns 404 for unknown api paths", async () => {
    const res = await exports.default.fetch("https://example.com/api/nope");
    expect(res.status).toBe(404);
  });
});

describe("test hooks", () => {
  it("are switched off unless TEST_HOOKS is set", async () => {
    const res = await exports.default.fetch("https://example.com/api/test/rooms/abcdefghijklmnopqrstuvwx/advance", {
      method: "POST",
      body: JSON.stringify({ ms: 60_000 }),
    });
    expect(res.status).toBe(404);
    const setup = await exports.default.fetch("https://example.com/api/test/rooms/abcdefghijklmnopqrstuvwx/setup", {
      method: "POST",
      body: JSON.stringify({ cash: { Ana: 1 } }),
    });
    expect(setup.status).toBe(404);
    for (const name of ["state", "act"]) {
      const res = await exports.default.fetch(`https://example.com/api/test/rooms/abcdefghijklmnopqrstuvwx/${name}`, { method: "POST", body: "{}" });
      expect(res.status, name).toBe(404);
    }
    expect((await exports.default.fetch("https://example.com/api/test/rooms/abcdefghijklmnopqrstuvwx/state")).status).toBe(404);
  });
});
