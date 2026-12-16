const KEY = "mte:part-reload";
/** One reload in this time, so a part that is really gone can never make the page reload forever. */
const ONCE_MS = 30_000;

/**
 * The game is fetched in parts. A page left open while a new version came out asks for a part that is no
 * longer there: load the page again, which brings the new version. A wrong answer kept by the browser for
 * that part is replaced first.
 */
export function reloadOnMissingPart(reload: () => void = () => location.reload()): () => void {
  const on = (e: Event) => {
    const text = String((e as Event & { payload?: unknown }).payload ?? "");
    try {
      const last = Number(sessionStorage.getItem(KEY)) || 0;
      if (Date.now() - last < ONCE_MS) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // Without a note of the last reload it could go on forever.
    }
    e.preventDefault();
    const url = /https?:\/\/\S+\/assets\/\S+/.exec(text)?.[0];
    const fresh = url && new URL(url).origin === location.origin ? fetch(url, { cache: "reload" }).catch(() => {}) : Promise.resolve();
    void fresh.then(reload);
  };
  window.addEventListener("vite:preloadError", on);
  return () => window.removeEventListener("vite:preloadError", on);
}
