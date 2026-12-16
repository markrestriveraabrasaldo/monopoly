import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reloadOnMissingPart } from "../src/lib/missingPart";

const missing = (url: string) => {
  const e = new Event("vite:preloadError", { cancelable: true }) as Event & { payload?: unknown };
  e.payload = new TypeError(`Failed to fetch dynamically imported module: ${url}`);
  window.dispatchEvent(e);
  return e;
};

describe("a part of the game that is no longer there", () => {
  let off = () => {};
  const reload = vi.fn();
  const fetched = vi.fn().mockResolvedValue(new Response(""));
  beforeEach(() => {
    sessionStorage.clear();
    reload.mockClear();
    fetched.mockClear();
    vi.stubGlobal("fetch", fetched);
    off = reloadOnMissingPart(reload);
  });
  afterEach(() => {
    off();
    vi.unstubAllGlobals();
  });

  it("loads the page again, once, after replacing what the browser kept", async () => {
    const url = `${location.origin}/assets/BoardApp-old.js`;
    expect(missing(url).defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(fetched).toHaveBeenCalledWith(url, { cache: "reload" });
    expect(missing(url).defaultPrevented).toBe(false);
    await Promise.resolve();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("never asks another site", async () => {
    missing("https://example.com/assets/x.js");
    await vi.waitFor(() => expect(reload).toHaveBeenCalled());
    expect(fetched).not.toHaveBeenCalled();
  });
});
