/** Calls back now and whenever the element changes size. Returns the way to stop. */
export function onResize(el: Element, fit: () => void): () => void {
  fit();
  if (typeof ResizeObserver === "undefined") {
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  return () => ro.disconnect();
}
