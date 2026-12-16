import { manilaContent as C, liftCost } from "@mte/engine";
import { useConfirm } from "../components/ConfirmDialog";
import { money, setColor, squareName } from "../lib/format";
import type { PhoneProps } from "./types";
import { RentDue } from "./RentDue";
import { useAction } from "./useAction";

/** Build, sell, mortgage and lift on the player's own properties. The engine checks every rule. */
export function Manage({ pub, priv, act, openCard }: PhoneProps) {
  const confirm = useConfirm();
  const { run, busy, error } = useAction(act);
  const disabled = busy || pub.paused || pub.phase !== "playing";
  const owned = Object.entries(pub.properties)
    .filter(([, p]) => p.owner === priv.seat)
    .map(([i, p]) => ({ index: Number(i), ...p }));

  const buildingCost = (i: number): number | null => {
    const sq = C.squares[i];
    if (sq?.kind !== "district") return null;
    return C.sets.find((s) => s.id === sq.set)?.buildingCost ?? null;
  };
  const wholeColour = (i: number): boolean => {
    const sq = C.squares[i];
    return sq?.kind === "district" && C.squares.every((q) => q.kind !== "district" || q.set !== sq.set || pub.properties[q.index]?.owner === priv.seat);
  };
  const mortgageValue = (i: number): number => {
    const sq = C.squares[i];
    return sq && "mortgageValue" in sq ? sq.mortgageValue : 0;
  };

  return (
    <section className="panel" aria-label="Manage properties">
      <RentDue pub={pub} priv={priv} act={act} />
      <h2>Manage properties</h2>
      {owned.length === 0 && <p className="muted">You don't own any properties yet.</p>}
      <ul className="manage">
        {owned.map((p) => {
          const cost = buildingCost(p.index);
          return (
            <li key={p.index}>
              <div>
                <span className="swatch" style={{ background: setColor(p.index) ?? "#888" }} />
                <strong>{squareName(p.index)}</strong> {p.mortgaged && <span className="tag warn">mortgaged</span>}
                {p.level > 0 && <span className="tag">level {p.level}</span>}
                {openCard && (
                  <button type="button" className="details" aria-label={`${squareName(p.index)} details`} onClick={() => openCard(p.index)}>
                    Details
                  </button>
                )}
              </div>
              <div className="row small">
                {cost !== null && !p.mortgaged && (
                  <>
                    {wholeColour(p.index) && (
                      <button
                        type="button"
                        disabled={disabled || p.level >= 5}
                        onClick={async () => {
                          if (await confirm(`Build on ${squareName(p.index)} for ${money(cost)}?`, { confirmLabel: "Build" }))
                            await run({ type: "build", square: p.index, confirmed: true });
                        }}
                      >
                        Build ({money(cost)})
                      </button>
                    )}
                    <button type="button" disabled={disabled || p.level === 0} onClick={() => run({ type: "sellBuilding", square: p.index })}>
                      Sell building <span className="gain">(+{money(cost / 2)})</span>
                    </button>
                  </>
                )}
                {!p.mortgaged ? (
                  <button
                    type="button"
                    disabled={disabled || p.level > 0}
                    onClick={async () => {
                      if (
                        await confirm(`Mortgage ${squareName(p.index)}?`, {
                          body: `You get ${money(mortgageValue(p.index))}. No rent is collected while it is mortgaged.`,
                          confirmLabel: "Mortgage",
                        })
                      )
                        await run({ type: "mortgage", square: p.index, confirmed: true });
                    }}
                  >
                    Mortgage <span className="gain">(+{money(mortgageValue(p.index))})</span>
                  </button>
                ) : (
                  <button type="button" disabled={disabled} onClick={() => run({ type: "liftMortgage", square: p.index })}>
                    Lift mortgage ({money(liftCost(p.index))})
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
