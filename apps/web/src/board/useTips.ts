import { manilaContent as C, type GameEvent, type PublicView, type TipId, type TutorialState } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import type { RoomSnapshot } from "../lib/net";
import { makeVoice } from "../sound/voice";
import { Narrator } from "../tutorial/narrator";
import { TIPS, type Tip } from "../tutorial/script";

/** A tip that would start more than this long after its moment is dropped. */
export const TIP_LATE_MS = 10_000;

/** Owner and colour set of every full set, as "seat:set". */
function fullSets(pub: PublicView): Set<string> {
  const out = new Set<string>();
  for (const set of C.sets) {
    const members = C.squares.filter((s) => "set" in s && s.set === set.id).map((s) => s.index);
    const owner = pub.properties[members[0]!]?.owner;
    if (owner && members.every((i) => pub.properties[i]?.owner === owner)) out.add(`${owner}:${set.id}`);
  }
  return out;
}

/** Which first-time tips these events call for, in the order they happened. */
export function tipsFor(events: readonly GameEvent[], before: PublicView | null, after: PublicView): TipId[] {
  const out: TipId[] = [];
  const add = (t: TipId) => !out.includes(t) && out.push(t);
  for (const e of events) {
    if (e.type === "rolled" && e.dice[0] === e.dice[1]) add("doubles");
    if (e.type === "detained") add("presinto");
    if (e.type === "inDebt") add("debt");
    if (e.type === "offerOpened") add("offer");
  }
  if (before && events.some((e) => e.type === "bought" || e.type === "traded" || e.type === "out")) {
    const had = fullSets(before);
    if ([...fullSets(after)].some((k) => !had.has(k))) add("build");
  }
  return out;
}

/**
 * Plays each first-time tip once per game during play, one at a time, in the room's tutorial language, and
 * tells the room so a refreshed board does not play it again. Nothing waits for a tip.
 */
export function useTips(
  snap: RoomSnapshot | null,
  t: TutorialState | null,
  sound: boolean,
  onPlayed: (tip: TipId) => void,
  narrator: Narrator = sharedTipNarrator(),
  now: () => number = Date.now,
  /** The newest state, when `snap` waits for the board's motion. */
  latest: PublicView | null = snap?.public ?? null,
): Tip | null {
  const [playing, setPlaying] = useState<Tip | null>(null);
  const queue = useRef<{ tip: TipId; at: number }[]>([]);
  const played = useRef(new Set<TipId>());
  const before = useRef<PublicView | null>(null);
  const busy = useRef(false);
  const ctx = useRef({ t, sound, onPlayed, latest });
  ctx.current = { t, sound, onPlayed, latest };
  /** The trade tip is only true while an offer is open. Other tips explain something that has already happened. */
  const over = (id: TipId) => id === "offer" && ctx.current.latest?.openOffers.length === 0;

  const next = useRef<() => void>(() => {});
  next.current = () => {
    if (busy.current) return;
    const { t: tut, sound: snd } = ctx.current;
    while (queue.current.length) {
      const q = queue.current.shift()!;
      if (now() - q.at > TIP_LATE_MS || played.current.has(q.tip) || !tut?.tips || over(q.tip)) continue;
      const tip = TIPS.find((x) => x.id === q.tip)!;
      played.current.add(q.tip);
      busy.current = true;
      setPlaying(tip);
      ctx.current.onPlayed(q.tip);
      narrator.play({ lang: tut.lang, id: tip.id, text: tip[tut.lang] }, snd, () => {
        busy.current = false;
        setPlaying(null);
        next.current();
      });
      return;
    }
  };

  // What the room already played this game (after a refresh too).
  useEffect(() => {
    for (const id of t?.tipsPlayed ?? []) played.current.add(id);
  }, [t]);

  useEffect(() => {
    if (!snap) return;
    const pub = snap.public;
    const prev = before.current;
    before.current = pub;
    if (snap.fresh || pub.phase !== "playing" || !t?.tips) return;
    for (const id of tipsFor(snap.events, prev, pub)) if (!played.current.has(id)) queue.current.push({ tip: id, at: now() });
    next.current();
    // Only new states from the room bring new events.
  }, [snap]);

  const noOffer = latest?.openOffers.length === 0;
  useEffect(() => {
    if (playing?.id !== "offer" || !noOffer) return;
    narrator.stop();
    busy.current = false;
    setPlaying(null);
    next.current();
  }, [playing, noOffer, narrator]);

  // A new game: tips may play again.
  const phase = snap?.public.phase;
  useEffect(() => {
    if (phase === "lobby") played.current.clear();
  }, [phase]);

  useEffect(() => () => narrator.stop(), [narrator]);
  return playing;
}

let shared: Narrator | null = null;
const sharedTipNarrator = () => (shared ??= new Narrator({ makeAudio: makeVoice }));
