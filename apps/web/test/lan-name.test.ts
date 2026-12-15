import { describe, expect, it, vi } from "vitest";
import { isApplePhone, pageByName } from "../src/lib/lanName";

const at = (hostname: string, protocol = "http:") => ({ protocol, hostname, port: "8787", hash: "#/join/room/secret" });
const server = (body: unknown) => vi.fn(async () => Response.json(body)) as unknown as typeof fetch;

describe("an iPhone that can't connect to the laptop's number address", () => {
  it("gets the same page at the laptop's name", async () => {
    expect(await pageByName(at("192.168.1.5"), server({ ok: true, lan: "my-laptop.local" }))).toBe("http://my-laptop.local:8787/#/join/room/secret");
  });

  it("stays where it is on a real site, at the name already, or when the server names nothing usable", async () => {
    const get = server({ ok: true, lan: "my-laptop.local" });
    expect(await pageByName(at("game.example.com", "https:"), get)).toBeNull();
    expect(await pageByName(at("my-laptop.local"), get)).toBeNull();
    expect(get).not.toHaveBeenCalled();
    for (const lan of [undefined, "", "evil.example.com", "a.local/x"]) expect(await pageByName(at("192.168.1.5"), server({ ok: true, lan }))).toBeNull();
    expect(await pageByName(at("192.168.1.5"), vi.fn(async () => Promise.reject(new Error("offline"))) as unknown as typeof fetch)).toBeNull();
  });

  it("knows an iPhone and an iPad, and leaves other phones and laptops alone", () => {
    expect(isApplePhone({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X)", maxTouchPoints: 5 })).toBe(true);
    expect(isApplePhone({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 5 })).toBe(true);
    expect(isApplePhone({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 0 })).toBe(false);
    expect(isApplePhone({ userAgent: "Mozilla/5.0 (Linux; Android 15)", maxTouchPoints: 5 })).toBe(false);
  });
});
