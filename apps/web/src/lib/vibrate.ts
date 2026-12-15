/** Buzzes the phone where it can. iPhone browsers have no vibration, so nothing may depend on it. */
export function vibrate(pattern: number[]): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern);
  } catch {
    // Some browsers refuse vibration without a recent tap; what is on screen still says it.
  }
}
