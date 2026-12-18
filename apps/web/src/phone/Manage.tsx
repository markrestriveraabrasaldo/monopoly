import { liftCost, rentQuote } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import { SquareArt } from "../art";
import { textOn } from "../art/palette";
import { Buildings, HouseIcon } from "../components/Buildings";
import { useConfirm } from "../components/ConfirmDialog";
import { money, nameOf, owedTo, rentWords, squareName } from "../lib/format";
import { buildingCost, groupsOf, housesText, mortgageValue, whyNot, type PropertyAction } from "../lib/property";
import { useReducedMotion } from "../lib/useReducedMotion";
import { HelpLink } from "../help/HelpDesk";
import { CashCounter } from "./CashCounter";
import { GameButton } from "./GameButton";
import { OwnedSigns } from "./Hand";
import type { PhoneProps } from "./types";
import { owesRent, RentDue } from "./RentDue";
import { useAction } from "./useAction";
import { afterPlans, canPlan, missedText, whyNotPlan } from "../lib/plans";
import { PlanCard } from "./PlanCard";

/** How long a small moment on a card plays. It never stops a tap. */
export const CARD_MOMENT_MS = 900;

/**
 * The player's own places, by colour. Tapping one opens what can be done with it, and every button that can't
 * be used says why. `start` opens one straight away (the tutorial's example).
 */
export function Manage({ pub, priv, act, openCard, turnMs, start = null }: PhoneProps & { start?: number | null }) {
  const [open, setOpen] = useState<number | null>(start);
  const groups = groupsOf(pub, priv.seat);
  const debt = pub.players.find((p) => p.id === priv.seat)?.debt;
  const waiting = canPlan(pub, priv);

  return (
    <section className="panel manage-page" aria-label="Manage properties">
      <RentDue pub={pub} priv={priv} act={act} turnMs={turnMs} />
      <div className="title-help">
        <h2>Your properties</h2>
        <HelpLink topic="colour" />
      </div>
      <div className="manage-cash">
        <span>You have</span>
        <CashCounter value={priv.cash} />
      </div>
      {debt && !owesRent(pub, priv.seat) && (
        <p className="notice">
          You owe {owedTo(debt, nameOf(pub))} {money(debt.amount)}. Sell houses or mortgage a place to raise it.
        </p>
      )}
      <PlanCard pub={pub} priv={priv} act={act} />
      {priv.missedPlans.map((x) => {
        const { title, text } = missedText(x);
        return (
          <p key={x.id} className="notice">
            <b>{title}.</b> {text}
          </p>
        );
      })}
      {groups.length === 0 ? (
        <p className="muted">You don't own any places yet. The ones you buy will show here.</p>
      ) : (
        <p className="muted">{waiting ? "Tap a place to plan houses or a mortgage." : "Tap a place to build, sell or mortgage."}</p>
      )}
      {groups.map((g) => (
        <section key={g.key} className={`place-group${g.whole ? " whole" : ""}`} aria-label={g.name}>
          <h3 style={{ background: g.color, color: textOn(g.color) }}>
            <span>{g.name}</span>
            <span className="group-count">
              {g.mine.length} of {g.all.length}
            </span>
          </h3>
          <p className="group-says">{g.says}</p>
          <OwnedSigns owned={g.mine.map((index) => ({ index, ...pub.properties[index]! }))} open={open} onOpen={(i) => setOpen((was) => (was === i ? null : i))} />
          {open !== null && g.mine.includes(open) && <OpenPlace key={open} index={open} pub={pub} priv={priv} act={act} openCard={openCard} />}
        </section>
      ))}
    </section>
  );
}

type Moment = { kind: "built" | "sold" | "mortgaged" | "lifted"; n: number };

/** One place with its actions: what each costs or brings, and why it can't be used when it can't. */
function OpenPlace({ index, pub, priv, act, openCard }: { index: number } & Pick<PhoneProps, "pub" | "priv" | "act" | "openCard">) {
  const confirm = useConfirm();
  const { run, busy, error, setError } = useAction(act);
  const reduce = useReducedMotion();
  const p = pub.properties[index]!;
  // While someone else plays, the same buttons plan it for when that turn ends.
  const planning = canPlan(pub, priv);
  const then = planning ? afterPlans(pub, priv).pub.properties[index]! : p;
  const onlyPlanned = priv.plans.some((x) => x.kind === "build" && x.square === index);
  const when = planning ? `${nameOf(pub)(pub.turn!.player)}'s turn ends` : "";
  const plan = (kind: PropertyAction, confirmed?: boolean) => run({ type: "plan", kind, square: index, ...(confirmed ? { confirmed } : {}) });
  const name = squareName(index);
  const cost = buildingCost(index);

  // A small moment when this place has really changed, so a refused action plays nothing.
  const before = useRef(p);
  const [moment, setMoment] = useState<Moment | null>(null);
  useEffect(() => {
    const was = before.current;
    before.current = p;
    const kind = p.level > was.level ? "built" : p.level < was.level ? "sold" : p.mortgaged && !was.mortgaged ? "mortgaged" : !p.mortgaged && was.mortgaged ? "lifted" : null;
    if (kind && !reduce) setMoment((m) => ({ kind, n: (m?.n ?? 0) + 1 }));
  }, [p, reduce]);
  useEffect(() => {
    if (!moment) return;
    const t = setTimeout(() => setMoment(null), CARD_MOMENT_MS);
    return () => clearTimeout(t);
  }, [moment]);

  // A plain function, not a component, so an update never rebuilds a button under a thumb.
  const button = (action: PropertyAction, label: string, money_: string, press: () => void, primary = false) => {
    const why = busy ? null : (planning ? whyNotPlan : whyNot)(action, index, pub, priv);
    return (
      <div className="place-action">
        <GameButton className={primary && !why ? "primary" : undefined} unavailable={busy || why !== null} reason={why?.text ?? "Wait a moment."} onPress={press} onRefused={setError}>
          {label} <span className="gain">({money_})</span>
        </GameButton>
        {why && <p className="why-not">{why.text}</p>}
      </div>
    );
  };

  return (
    <div className="open-place" role="group" aria-label={`${name}: what you can do`}>
      <div className="open-top">
        <div className={`open-art${moment ? ` fx-${moment.kind}` : ""}`}>
          <SquareArt index={index} />
          {p.mortgaged && <span className="open-stamp">Mortgaged</span>}
          {moment?.kind === "lifted" && <span className="open-stamp going" aria-hidden="true">Mortgaged</span>}
          {(moment?.kind === "built" || moment?.kind === "sold") && (
            <span key={moment.n} className="open-house" aria-hidden="true">
              <HouseIcon />
            </span>
          )}
        </div>
        <div>
          <strong className="open-name">{name}</strong>
          <p>{p.mortgaged ? "No rent while it is mortgaged." : `Now: ${rentWords(rentQuote(pub.properties, index))}`}</p>
          {p.level > 0 && (
            <p className="open-houses">
              <span className="prop-houses" aria-hidden="true">
                <Buildings level={p.level} />
              </span>
              {housesText(p.level)}
            </p>
          )}
        </div>
      </div>
      {planning && <p className="plan-when">It happens when {when}.</p>}
      {cost > 0 &&
        !then.mortgaged &&
        button("build", then.level === 4 ? "Build a tower" : "Build a house", money(cost), async () => {
          if (planning) {
            if (await confirm(`Plan a ${then.level === 4 ? "tower" : "house"} on ${name} for ${money(cost)}?`, { body: `It happens when ${when}. You can take it back until then.`, confirmLabel: "Plan it" })) await plan("build", true);
            return;
          }
          if (await confirm(`Build on ${name} for ${money(cost)}?`, { confirmLabel: "Build" })) await run({ type: "build", square: index, confirmed: true });
        }, true)}
      {p.level > 0 && !onlyPlanned && button("sellBuilding", then.level >= 5 ? "Sell the tower" : "Sell a house", `+${money(cost / 2)}`, () => void (planning ? plan("sellBuilding") : run({ type: "sellBuilding", square: index })))}
      {p.mortgaged
        ? button("liftMortgage", "Lift mortgage", money(liftCost(index)), () => void (planning ? plan("liftMortgage") : run({ type: "liftMortgage", square: index })), true)
        : button("mortgage", "Mortgage", `+${money(mortgageValue(index))}`, async () => {
            if (planning) {
              if (await confirm(`Plan to mortgage ${name}?`, { body: `You get ${money(mortgageValue(index))} when ${when}. No rent is collected while it is mortgaged.`, confirmLabel: "Plan it" })) await plan("mortgage", true);
              return;
            }
            if (await confirm(`Mortgage ${name}?`, { body: `You get ${money(mortgageValue(index))}. No rent is collected while it is mortgaged.`, confirmLabel: "Mortgage" }))
              await run({ type: "mortgage", square: index, confirmed: true });
          })}
      {openCard && (
        <button type="button" aria-label={`${name} details`} onClick={() => openCard(index)}>
          Details
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
