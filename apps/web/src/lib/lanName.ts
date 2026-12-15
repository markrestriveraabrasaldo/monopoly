/**
 * Some versions of Safari on the iPhone load a page from a laptop's number address (http://192.168.1.5:8787)
 * but never open a live connection to it. The laptop's name (http://my-laptop.local:8787) works. This only
 * matters for `pnpm dev`: the deployed site has a real address, and its server sends no name.
 */
const IP = /^\d{1,3}(\.\d{1,3}){3}$/;
const NAME = /^[a-z0-9-]+\.local$/;

export function isApplePhone(nav: Pick<Navigator, "userAgent" | "maxTouchPoints"> = navigator): boolean {
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
}

/** The same page at the laptop's name, or null when there is nothing to switch to. */
export async function pageByName(loc: Pick<Location, "protocol" | "hostname" | "port" | "hash">, get: typeof fetch = fetch): Promise<string | null> {
  if (loc.protocol !== "http:" || !IP.test(loc.hostname)) return null;
  try {
    const { lan } = (await (await get("/api/health")).json()) as { lan?: unknown };
    if (typeof lan !== "string" || !NAME.test(lan)) return null;
    return `http://${lan}${loc.port ? `:${loc.port}` : ""}/${loc.hash}`;
  } catch {
    return null;
  }
}
