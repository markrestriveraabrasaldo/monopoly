import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import recorded from "../../public/tutorial/manifest.json";
import { ReleaseLogo } from "../components/ReleaseCard";
import { Die } from "../components/Die";
import { helpLangStore } from "../lib/storage";
import { Narrator, type VoiceStatus } from "../tutorial/narrator";
import { allLines, type Lang } from "../tutorial/script";
import { TOPICS, type Block, type DiceExample, type Row, type Topic } from "./topics";

export const UI = {
  title: { en: "How does this work?", tl: "Paano 'to?" },
  button: { en: "Short answers about the confusing rules", tl: "Maikling paliwanag sa mga nakakalitong rules" },
  pick: { en: "Pick what you want to understand. Only you can see this.", tl: "Pumili ng gusto mong maintindihan. Ikaw lang ang makakakita nito." },
  turn: { en: "It's your turn!", tl: "Turn mo na!" },
  noVoice: { en: "The voice could not play. You can still read it here.", tl: "Hindi ma-play ang boses. Puwede mo pa rin itong basahin." },
};

/** Whether every recording of a topic exists in a language. Listen is only offered then. */
export function hasVoice(topic: Topic, lang: Lang, manifest: Record<string, unknown> = recorded): boolean {
  return topic.voice.length > 0 && topic.voice.every((id) => `${lang}/${id}` in manifest);
}

export const Mark = () => (
  <span className="help-mark" aria-hidden="true">
    ?
  </span>
);

export interface HelpProps {
  /** A topic to open straight away. Back then leaves help, to where the player was. */
  start?: string | null;
  /** Told when the player switches the language. */
  onLang?: (lang: Lang) => void;
  /** Whether places nobody buys are auctioned in this game. */
  auctions?: boolean;
  /** Whether it is this player's turn now: if it starts while they read, the page tells them. */
  myTurn: boolean;
  /** The language the host picked for the tutorial, or null if nobody picked one. A choice made on this phone wins. */
  hostLang?: Lang | null;
  onClose: () => void;
  goToHand: () => void;
  makeNarrator?: () => Narrator;
  manifest?: Record<string, unknown>;
}

/** The help topics, on this phone only: the list, then one topic at a time. Nothing here is sent to the room. */
export function HelpTopics({ start = null, onLang, auctions = true, myTurn, hostLang = null, onClose, goToHand, makeNarrator, manifest }: HelpProps) {
  const [own, setOwn] = useState<Lang | null>(() => helpLangStore.get());
  const lang = own ?? hostLang ?? "en";
  const [openId, setOpenId] = useState<string | null>(start);
  const topic = TOPICS.find((t) => t.id === openId);
  const wasMyTurn = useRef(myTurn);
  const [turnStarted, setTurnStarted] = useState(false);

  useEffect(() => {
    if (myTurn !== wasMyTurn.current) setTurnStarted(myTurn);
    wasMyTurn.current = myTurn;
  }, [myTurn]);

  useEffect(() => {
    window.scrollTo?.(0, 0);
  }, [openId]);

  const choose = (l: Lang) => {
    setOwn(l);
    helpLangStore.set(l);
    onLang?.(l);
  };
  const languages = (
    <div className="segmented" role="radiogroup" aria-label="Help language">
      {(["tl", "en"] as const).map((l) => (
        <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => choose(l)}>
          {l === "tl" ? "Taglish" : "English"}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {turnStarted && (
        <p className="banner help-turn" role="status">
          {UI.turn[lang]}{" "}
          <button type="button" className="primary" onClick={goToHand}>
            Go to Hand
          </button>
        </p>
      )}
      {topic ? (
        <TopicPage key={`${topic.id}-${lang}`} topic={topic} off={!auctions} lang={lang} languages={start ? languages : null} onBack={start ? onClose : () => setOpenId(null)} makeNarrator={makeNarrator} manifest={manifest} />
      ) : (
        <section className="panel help" aria-label={UI.title[lang]}>
          <div className="help-bar">
            <button type="button" onClick={onClose}>
              Back
            </button>
          </div>
          <section className="settings-card">
            <h3 className="settings-card-title help-title">
              <Mark /> {UI.title[lang]}
            </h3>
            <p className="setting-hint">{UI.pick[lang]}</p>
            {languages}
            <ul className="help-list">
              {TOPICS.map((t) => (
                <li key={t.id}>
                  <button type="button" className="help-item" onClick={() => setOpenId(t.id)}>
                    <span>
                      <b>{t.title[lang]}</b>
                      <small>{t.about[lang]}</small>
                    </span>
                    <i aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </section>
      )}
    </>
  );
}

function TopicPage({ topic, off, lang, languages, onBack, makeNarrator, manifest }: { topic: Topic; off: boolean; lang: Lang; /** The language switch, when this page was opened by itself. */ languages: ReactNode; onBack: () => void } & Pick<HelpProps, "makeNarrator" | "manifest">) {
  const voice = useTopicVoice(topic, lang, makeNarrator);
  return (
    <section className="panel help" aria-label={topic.title[lang]}>
      <div className="help-bar">
        <button type="button" onClick={onBack}>
          Back
        </button>
        {hasVoice(topic, lang, manifest) && (
          <button type="button" className="primary" onClick={voice.playing ? voice.stop : voice.play}>
            {voice.playing ? "Stop" : "Listen"}
          </button>
        )}
      </div>
      {voice.failed && (
        <p className="setting-hint" role="alert">
          {UI.noVoice[lang]}
        </p>
      )}
      {languages}
      <h2>{topic.title[lang]}</h2>
      {off && topic.off && <p className="notice">{topic.off[lang]}</p>}
      <p>{topic.intro[lang]}</p>
      {topic.blocks.map((b, i) => (
        <BlockView key={i} block={b} lang={lang} />
      ))}
      {topic.note && (
        <div className="help-note">
          <b>{topic.note.lead[lang]}</b> {topic.note.text[lang]}
        </div>
      )}
    </section>
  );
}

/** Plays a topic's recordings one after the other on this phone, and stops when the page is left or hidden. */
function useTopicVoice(topic: Topic, lang: Lang, makeNarrator: () => Narrator = () => new Narrator()) {
  // One narrator for the life of the page, so leaving it always stops the same voice.
  const make = useRef(makeNarrator);
  const narrator = useMemo(() => make.current(), []);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const stop = () => {
      narrator.stop();
      setPlaying(false);
    };
    const onHide = () => document.hidden && stop();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      narrator.stop();
    };
  }, [narrator]);

  const stop = () => {
    narrator.stop();
    setPlaying(false);
  };
  const play = () => {
    setFailed(false);
    setPlaying(true);
    narrator.status((s: VoiceStatus) => {
      if (s !== "failed" && s !== "blocked") return;
      stop();
      setFailed(true);
    });
    const next = (i: number) => {
      const id = topic.voice[i];
      if (id === undefined) return setPlaying(false);
      narrator.play({ lang, id, text: allLines().find((l) => l.id === id)?.[lang] ?? "" }, true, () => next(i + 1));
    };
    next(0);
  };
  return { playing, failed, play, stop };
}

const Dice = ({ example, lang }: { example: DiceExample; lang: Lang }) => (
  <div className="help-dice">
    <Die n={example.dice[0]} className="help-die" />
    <Die n={example.dice[1]} className="help-die" />
    <em className={`help-${example.tone}`}>{example.says[lang]}</em>
  </div>
);

function BlockView({ block, lang }: { block: Block; lang: Lang }) {
  let body: ReactNode;
  if (block.kind === "steps")
    body = block.steps.map((s, i) => (
      <div className="help-step" key={i}>
        <span className="help-num">{i + 1}</span>
        <div>
          <b>{s.title[lang]}</b>
          <p>{s.text[lang]}</p>
          {s.release && <ReleaseLogo className="help-release" />}
          {s.dice?.map((d, j) => <Dice key={j} example={d} lang={lang} />)}
        </div>
      </div>
    ));
  else
    body = (
      <>
        {block.before && <p className="setting-hint">{block.before[lang]}</p>}
        <table className="help-table">
          <tbody>
            {block.rows.map((r, i) => (
              <RowView key={i} row={r} lang={lang} />
            ))}
          </tbody>
        </table>
        {block.after && <p className="setting-hint">{block.after[lang]}</p>}
        {block.dice && <Dice example={block.dice} lang={lang} />}
      </>
    );
  return (
    <>
      <h3 className="settings-card-title">{block.title[lang]}</h3>
      <div className="settings-card">{body}</div>
    </>
  );
}

const RowView = ({ row, lang }: { row: Row; lang: Lang }) => (
  <tr>
    {row.cards && (
      <td>
        <span className="help-cards" aria-hidden="true">
          {Array.from({ length: row.cards.n }, (_, i) => (
            <u key={i} className={row.cards!.kind} />
          ))}
        </span>
      </td>
    )}
    <td>{row.label[lang]}</td>
    <td className={`help-${row.tone}`}>{row.value[lang]}</td>
  </tr>
);
