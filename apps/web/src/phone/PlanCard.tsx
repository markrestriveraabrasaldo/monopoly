import type { Plan } from "@mte/engine";
import { money, nameOf, setColor, squareName } from "../lib/format";
import { afterPlans, comingIn, moneyOf } from "../lib/plans";
import type { PhoneProps } from "./types";
import { useAction } from "./useAction";

const houses = (n: number) => (n === 1 ? "a house" : `${n} houses`);
/** `level` is how many houses stand there now; the fifth is the tower. */
function words(kind: Plan["kind"], n: number, level: number): string {
  if (kind === "mortgage") return "Mortgage";
  if (kind === "liftMortgage") return "Lift the mortgage";
  const tower = kind === "build" ? level + n === 5 : level === 5;
  const list = tower ? (n === 1 ? "a tower" : kind === "build" ? `${houses(n - 1)} and a tower` : `the tower and ${houses(n - 1)}`) : houses(n);
  return `${kind === "build" ? "Build" : "Sell"} ${list}`;
}
const signed = (n: number) => (n < 0 ? "−" + money(-n) : "+" + money(n));

/** What this player does when the turn ends. Only this phone shows it. */
export function PlanCard({ pub, priv, act }: Pick<PhoneProps, "pub" | "priv" | "act">) {
  const { run, busy, error } = useAction(act);
  if (!priv.plans.length || !pub.turn || pub.turn.player === priv.seat) return null;
  const rows: Plan[][] = [];
  for (const p of priv.plans) {
    const row = rows.find(([x]) => x!.kind === p.kind && x!.square === p.square);
    if (row) row.push(p);
    else rows.push([p]);
  }
  const after = afterPlans(pub, priv);
  return (
    <section className="plan-card" aria-label="Your plans">
      <h3>When {nameOf(pub)(pub.turn.player)}'s turn ends</h3>
      <ul>
        {rows.map((row) => {
          const { kind, square } = row[0]!;
          const no = row.map((p) => after.problems.get(p.id)).find(Boolean);
          return (
            <li key={`${kind}${square}`}>
              <i style={{ background: setColor(square) ?? "#14378a" }} aria-hidden="true" />
              <span className="plan-what">
                {words(kind, row.length, pub.properties[square]?.level ?? 0)}
                <b>{squareName(square)}</b>
              </span>
              <span className={`plan-money ${moneyOf(row[0]!) < 0 ? "out" : "in"}`}>{signed(moneyOf(row[0]!) * row.length)}</span>
              <button type="button" disabled={busy} aria-label={`Take back: ${words(kind, 1, 0)}, ${squareName(square)}`} onClick={() => void run({ type: "takeBackPlan", plan: row.at(-1)!.id })}>
                Take back
              </button>
              {no && <p className="why-not">As things are now, this can't happen: {no.text}</p>}
            </li>
          );
        })}
      </ul>
      <p className="plan-after">
        You will have <b>{money(after.priv.cash + comingIn(priv))}</b>
      </p>
      <p className="plan-note">Only you can see this until it happens.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
