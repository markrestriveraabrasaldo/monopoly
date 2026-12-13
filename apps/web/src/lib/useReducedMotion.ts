import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True on a device set to reduce motion. Follows the setting if it changes. */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(() => {
    try {
      return typeof matchMedia === "function" && matchMedia(QUERY).matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia(QUERY);
    const on = () => setReduce(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduce;
}
