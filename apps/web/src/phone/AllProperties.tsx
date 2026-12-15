import { manilaContent as C, isOwnable, rentQuote } from "@mte/engine";
import { nameOf, rentWords, money, setColor } from "../lib/format";
import type { PhoneProps } from "./types";

/** Every property in the game in board order. Each row opens its card. */
export function AllProperties({ pub, priv, openCard }: Pick<PhoneProps, "pub" | "priv" | "openCard">) {
  const name = nameOf(pub);
  return (
    <section className="panel" aria-label="All properties">
      <h2>All properties</h2>
      <p className="muted">Tap one to see its rent and prices.</p>
      <ul className="all-props">
        {C.squares.filter(isOwnable).map((sq) => {
          const prop = pub.properties[sq.index];
          return (
            <li key={sq.index}>
              <button type="button" onClick={() => openCard?.(sq.index)}>
                <span className="swatch" style={{ background: setColor(sq.index) ?? "#3d4a52" }} />
                <strong>{sq.name}</strong>
                <span className="all-who">
                  {prop?.owner ? `${prop.owner === priv.seat ? "Yours" : name(prop.owner)}, ${rentWords(rentQuote(pub.properties, sq.index))}` : `For sale, ${money(sq.price)}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
