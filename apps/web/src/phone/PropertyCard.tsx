import { manilaContent as C, isOwnable, liftCost, rentQuote } from "@mte/engine";
import { useEffect, useRef } from "react";
import { SquareArt } from "../art";
import { textOn } from "../art/palette";
import { Buildings } from "../components/Buildings";
import { money, rentWords, setColor, squareName, tokenOf } from "../lib/format";
import { PingButton } from "./PingButton";
import type { PhoneProps } from "./types";

const SAMPLE_ROLL = 7;

interface Step {
  key: string;
  label: string;
  level?: number;
  rent: string;
  /** Rent that is the dice total times the amount. */
  dice?: boolean;
  now: boolean;
}

/** Every rent this property can charge, with the one that applies now marked. */
function steps(i: number, pub: PhoneProps["pub"]): Step[] {
  const sq = C.squares[i];
  const prop = pub.properties[i];
  if (!isOwnable(sq)) return [];
  const live = rentQuote(pub.properties, i).kind !== "none";
  const kin = C.squares.filter((q) => isOwnable(q) && (sq.kind === "district" ? q.kind === "district" && q.set === sq.set : q.kind === sq.kind));
  const owned = prop?.owner ? kin.filter((q) => pub.properties[q.index]?.owner === prop.owner).length : 0;
  if (sq.kind === "district") {
    const level = prop?.level ?? 0;
    const whole = owned === kin.length;
    return [
      { key: "land", label: "Land only", rent: money(sq.rent[0]), now: live && level === 0 && !whole },
      { key: "set", label: `All ${kin.length} in the colour`, rent: money(sq.rent[0] * 2), now: live && level === 0 && whole },
      ...[1, 2, 3, 4, 5].map((l) => ({ key: `l${l}`, label: l === 5 ? "Tower" : `${l} house${l > 1 ? "s" : ""}`, level: l, rent: money(sq.rent[l]!), now: live && level === l })),
    ];
  }
  if (sq.kind === "transit") return C.transitRent.map((r, k) => ({ key: `t${k}`, label: `${k + 1} station${k ? "s" : ""} owned`, rent: money(r), now: live && owned === k + 1 }));
  return C.utilityMultiplier.map((m, k) => ({ key: `u${k}`, label: `${k + 1} owned`, rent: money(m), dice: true, now: live && owned === k + 1 }));
}

/** Everything about one property, painted like a route sign. Opening it tells nobody; only Show on board does. */
export function PropertyCard({ index, pub, priv, point, onClose }: { index: number; onClose: () => void } & Pick<PhoneProps, "pub" | "priv" | "point">) {
  const close = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("keydown", esc);
      back?.focus?.();
    };
  }, [onClose]);

  const sq = C.squares[index];
  if (!isOwnable(sq)) return null;
  const prop = pub.properties[index];
  const owner = pub.players.find((p) => p.id === prop?.owner);
  const mine = owner?.id === priv.seat;
  const set = sq.kind === "district" ? C.sets.find((s) => s.id === sq.set)! : null;
  const color = setColor(index) ?? "#3d4a52";
  const ownerColor = owner ? (tokenOf(owner.token)?.color ?? "#555") : null;
  return (
    <div className="sheet-backdrop" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="prop-sheet" role="dialog" aria-modal="true" aria-labelledby="prop-name" data-property={index}>
        <div className="prop-scroll">
          <header className="prop-head" style={{ background: color, color: textOn(color) }}>
            <h2 id="prop-name">{sq.name}</h2>
            <span>{set ? `${set.name} colour` : sq.kind === "transit" ? "Station" : "Utility"}</span>
          </header>
          <div className="prop-top">
            <SquareArt index={index} />
            <div>
              <p className="prop-owner">
                {owner && ownerColor ? (
                  <>
                    <span className="prop-badge" style={{ background: ownerColor, color: textOn(ownerColor) }} aria-hidden="true">
                      {owner.nickname.slice(0, 1).toUpperCase()}
                    </span>
                    {mine ? "You own this" : `Owned by ${owner.nickname}`}
                  </>
                ) : (
                  "Nobody owns this yet"
                )}
              </p>
              <p className="prop-price">
                Price <strong>{money(sq.price)}</strong>
              </p>
            </div>
          </div>
          {prop?.mortgaged && (
            <p className="notice">
              Mortgaged. It charges no rent until the mortgage is lifted, which costs {money(liftCost(index))}.
            </p>
          )}
          {owner && !prop?.mortgaged && <p className="prop-now">Now: {rentWords(rentQuote(pub.properties, index))}</p>}
          <h3>Rent</h3>
          <ul className="prop-rents">
            {steps(index, pub).map((s) => (
              <li key={s.key} className={s.now ? "now" : undefined} aria-current={s.now || undefined}>
                <span className="prop-step">{s.label}</span>
                {s.level && (
                  <span className="prop-houses" aria-hidden="true">
                    <Buildings level={s.level} />
                  </span>
                )}
                {s.now && <span className="tag">now</span>}
                <strong>
                  {s.dice && (
                    <>
                      Dice <i className="times">×</i>{" "}
                    </>
                  )}
                  {s.rent}
                </strong>
              </li>
            ))}
          </ul>
          {sq.kind === "utility" && (
            <p className="muted">
              Example: a roll of {SAMPLE_ROLL} costs {SAMPLE_ROLL} × {money(C.utilityMultiplier[0])} = {money(SAMPLE_ROLL * C.utilityMultiplier[0])} when one is owned.
            </p>
          )}
          <h3>Money</h3>
          <dl className="prop-money">
            {set && (
              <>
                <div>
                  <dt>Build one house or the tower</dt>
                  <dd>{money(set.buildingCost)}</dd>
                </div>
                <div>
                  <dt>Sell one back</dt>
                  <dd>{money(set.buildingCost / 2)}</dd>
                </div>
              </>
            )}
            <div>
              <dt>Mortgage gives</dt>
              <dd>{money(sq.mortgageValue)}</dd>
            </div>
            <div>
              <dt>Lifting a mortgage costs</dt>
              <dd>{money(liftCost(index))}</dd>
            </div>
          </dl>
          <p className="muted">{set ? `With all ${C.squares.filter((q) => q.kind === "district" && q.set === set.id).length} ${set.name} places the rent doubles and you can build houses.` : `${squareName(index)} can't be built on.`}</p>
        </div>
        <footer className="prop-foot">
          {pub.phase === "playing" && <PingButton at={index} label="Show on board" pub={pub} priv={priv} point={point} />}
          <button type="button" ref={close} onClick={onClose}>
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}
