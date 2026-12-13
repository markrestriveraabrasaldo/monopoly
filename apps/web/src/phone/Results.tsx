import type { PublicView } from "@mte/engine";
import { money, nameOf } from "../lib/format";

export function Results({ pub }: { pub: PublicView }) {
  const name = nameOf(pub);
  const rows = [...(pub.results ?? [])].sort((a, b) => b.netWorth - a.netWorth);
  return (
    <section className="panel results" aria-label="Results">
      <h2>{pub.winners.length > 1 ? "It's a tie!" : "Winner"}</h2>
      <p className="winners">{pub.winners.map((w) => name(w)).join(" and ")}</p>
      <p className="muted">{pub.endReason === "timeLimit" ? "Time ran out. Highest net worth wins." : "Last player standing."}</p>
      <table>
        <thead>
          <tr>
            <th>Player</th>
            <th>Cash</th>
            <th>Net worth</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={pub.winners.includes(r.id) ? "winner" : undefined}>
              <td>{name(r.id)}</td>
              <td>{money(r.cash)}</td>
              <td>{money(r.netWorth)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
