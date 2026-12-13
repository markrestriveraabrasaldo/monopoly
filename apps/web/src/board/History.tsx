import { useEffect, useRef, useState } from "react";
import type { GameEvent, PublicView } from "@mte/engine";
import { describeEvent, nameOf } from "../lib/format";

/** Public event history, built from the events each state message carries. */
export function useHistory(events: GameEvent[] | undefined, pub: PublicView | null, max = 40): string[] {
  const [lines, setLines] = useState<string[]>([]);
  const seen = useRef<GameEvent[] | undefined>(undefined);
  useEffect(() => {
    if (!events || !pub || seen.current === events) return;
    seen.current = events;
    const name = nameOf(pub);
    const add = events.map((e) => describeEvent(e, name)).filter((x): x is string => x !== null);
    if (add.length) setLines((xs) => [...add.reverse(), ...xs].slice(0, max));
  }, [events, pub, max]);
  return lines;
}

export function History({ lines }: { lines: string[] }) {
  return (
    <ol className="history" aria-label="Game history">
      {lines.map((l, i) => (
        <li key={`${lines.length - i}`}>{l}</li>
      ))}
    </ol>
  );
}
