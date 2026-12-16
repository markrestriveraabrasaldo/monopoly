import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { helpLangStore } from "../lib/storage";
import type { Lang } from "../tutorial/script";
import { HelpTopics, Mark, UI } from "./HelpTopics";
import type { TopicId } from "./topics";

/** Help's language: what this player chose, else what the host picked for the tutorial, else English. */
export const helpLang = (own: Lang | null, host: Lang | null): Lang => own ?? host ?? "en";

const Desk = createContext<{ open: (topic?: TopicId) => void; lang: Lang }>({ open: () => {}, lang: "en" });

/**
 * Opens help over the page the player is on. The page stays as it is underneath, so going back loses nothing:
 * an open place, a half-written offer and how far it was scrolled are all still there.
 */
export function HelpDesk({ at, auctions, myTurn, hostLang = null, goToHand, children }: { /** Where the player is: going elsewhere closes help. */ at: string; auctions: boolean; myTurn: boolean; hostLang?: Lang | null; goToHand: () => void; children: ReactNode }) {
  const [own, setOwn] = useState<Lang | null>(() => helpLangStore.get());
  const [shown, setShown] = useState<{ topic: TopicId | null } | null>(null);
  const [was, setWas] = useState(at);
  if (was !== at) {
    setWas(at);
    setShown(null);
  }
  const scrolled = useRef(0);
  const open = useCallback((topic?: TopicId) => {
    scrolled.current = window.scrollY;
    setShown({ topic: topic ?? null });
  }, []);
  const [back, setBack] = useState(0);
  useLayoutEffect(() => {
    if (back) window.scrollTo?.(0, scrolled.current);
  }, [back]);
  const lang = helpLang(own, hostLang);
  const desk = useMemo(() => ({ open, lang }), [open, lang]);
  return (
    <Desk.Provider value={desk}>
      {shown && (
        <HelpTopics
          start={shown.topic}
          auctions={auctions}
          myTurn={myTurn}
          hostLang={hostLang}
          onLang={setOwn}
          onClose={() => {
            setShown(null);
            setBack((n) => n + 1);
          }}
          goToHand={() => {
            setShown(null);
            goToHand();
          }}
        />
      )}
      <div hidden={!!shown}>{children}</div>
    </Desk.Provider>
  );
}

/** The button in Options that opens the list of topics. */
export function HelpButton() {
  const { open, lang } = useContext(Desk);
  return (
    <button type="button" className="help-item help-open" onClick={() => open()}>
      <span>
        <b>
          <Mark /> {UI.title[lang]}
        </b>
        <small>{UI.button[lang]}</small>
      </span>
      <i aria-hidden="true" />
    </button>
  );
}

/** Opens one topic, right where a player may be stuck. */
export function HelpLink({ topic }: { topic: TopicId }) {
  const { open, lang } = useContext(Desk);
  return (
    <button type="button" className="help-link" onClick={() => open(topic)}>
      <Mark /> {UI.title[lang]}
    </button>
  );
}
