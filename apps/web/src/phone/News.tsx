import { SquareArt } from "../art";
import { money } from "../lib/format";
import type { NewsItem } from "../lib/news";

const signed = (n: number) => `${n > 0 ? "+" : "−"}${money(Math.abs(n))}`;

/** Small pop-ups above the tabs: what just happened, for players who were not looking at the board. They never take a tap. */
export function NewsPops({ items, reduce }: { items: NewsItem[]; reduce: boolean }) {
  return (
    <div className={`news-pops${reduce ? " still" : ""}`} role="log" aria-label="What just happened">
      {items.map((i) => (
        <div key={i.id} className={`news-pop${i.mine ? " mine" : ""}`}>
          {i.square !== undefined && <SquareArt index={i.square} className="news-art" />}
          <div className="news-words">
            {i.title && <b>{i.title}</b>}
            <span>{i.text}</span>
          </div>
          {i.amount !== undefined && <span className={`news-cash ${i.amount > 0 ? "got" : "paid"}`}>{signed(i.amount)}</span>}
        </div>
      ))}
    </div>
  );
}

/** The latest news once its pop-ups are gone, newest first. */
export function NewsList({ items }: { items: NewsItem[] }) {
  if (!items.length) return null;
  return (
    <section className="news-list" aria-label="Latest news">
      <h3>What happened</h3>
      <ul>
        {items.map((i) => (
          <li key={i.id} className={i.mine ? "mine" : undefined}>
            {i.title ? `${i.title.replace(/[.!]$/, "")}: ${i.text}` : i.text}
            {i.amount !== undefined && <b className={i.amount > 0 ? "got" : "paid"}> {signed(i.amount)}</b>}
          </li>
        ))}
      </ul>
    </section>
  );
}
