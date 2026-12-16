import { useEffect, useRef, useState } from "react";
import type { GameEvent, PublicView } from "@mte/engine";
import { describeEvent, historyRows, nameOf, tokenOf } from "../lib/format";

/** One thing that happened: a sentence for the caption, and a line per player for the history. */
export interface Entry {
  text: string;
  rows: string[];
}

/** Public event history, newest first, built from the events each state message carries. */
export function useHistory(events: GameEvent[] | undefined, pub: PublicView | null, max = 40): Entry[] {
  const [lines, setLines] = useState<Entry[]>([]);
  const seen = useRef<GameEvent[] | undefined>(undefined);
  useEffect(() => {
    if (!events || !pub || seen.current === events) return;
    seen.current = events;
    const name = nameOf(pub);
    const add = events.flatMap((e): Entry[] => {
      const rows = historyRows(e, name);
      return rows ? [{ text: describeEvent(e, name) ?? rows[0]!, rows }] : [];
    });
    if (add.length) setLines((xs) => [...add.reverse(), ...xs].slice(0, max));
  }, [events, pub, max]);
  return lines;
}

type Who = { nickname: string; color: string };

/** Splits a history line so each player's name can wear their token colour. */
export function colourNames(line: string, players: Who[]): (string | (Who & { text: string }))[] {
  const named = players.filter((p) => p.nickname).sort((a, b) => b.nickname.length - a.nickname.length);
  if (!named.length) return [line];
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${named.map((p) => esc(p.nickname)).join("|")})(?![\\p{L}\\p{N}])('s)?`, "gu");
  const out: (string | (Who & { text: string }))[] = [];
  let at = 0;
  for (const m of line.matchAll(re)) {
    if (m.index > at) out.push(line.slice(at, m.index));
    // A possessive stays inside the name tag, so "Mark's turn" reads as one word.
    out.push({ ...named.find((p) => p.nickname === m[1])!, text: m[0] });
    at = m.index + m[0].length;
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}

export function History({ lines, pub }: { lines: (Entry | string)[]; pub?: PublicView | null }) {
  const players: Who[] = (pub?.players ?? []).map((p) => ({ nickname: p.nickname, color: tokenOf(p.token)?.color ?? "#555" }));
  return (
    <ol className="history" aria-label="Game history">
      {lines.map((l, i) => (
        <li key={`${lines.length - i}`}>
          {(typeof l === "string" ? [l] : l.rows).map((row, r) => (
            <div key={r}>
              {colourNames(row, players).map((part, k) =>
                typeof part === "string" ? (
                  part
                ) : (
                  <span key={k} className="who" style={{ background: part.color }}>
                    {part.text}
                  </span>
                ),
              )}
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}
