import { HeldReleaseCard } from "../components/ReleaseCard";
import { manilaContent as C, isOwnable, MAX_DETENTION_ATTEMPTS } from "@mte/engine";
import { useEffect, useRef, useState } from "react";
import { SquareArt } from "../art";
import { useConfirm } from "../components/ConfirmDialog";
import type { DrawnCard } from "../lib/drawnCard";
import { canPlan } from "../lib/plans";
import { detentionTry, nextStep, openingLine } from "../lib/explain";
import { decidingLine, money, nameOf, setColor, squareName, tokenOf } from "../lib/format";
import { useReducedMotion } from "../lib/useReducedMotion";
import { housesText } from "../lib/property";
import { CashCounter } from "./CashCounter";
import { GameButton } from "./GameButton";
import type { Moving } from "../lib/inStep";
import { NewsList } from "./News";
import type { NewsItem } from "../lib/news";
import type { PhoneProps } from "./types";
import { PingButton } from "./PingButton";
import { owesRent, RentDue } from "./RentDue";
import { BuyStage, CardStage, DiceStage, PresintoStage, TradesStage, WaitStage } from "./Stage";
import { useAction } from "./useAction";

/** How long the phone shakes the dice before showing a roll it made itself. */
export const DICE_REVEAL_MS = 1200;
/** How long a button that has just taken another's place ignores taps. */
export const SETTLE_MS = 500;

/** What the phone says while a token moves on the board. */
function movingLine({ player, dice, trades }: Moving, seat: string, name: (id: string) => string): string {
  if (trades) return `Watch the board! Then it's ${player === seat ? "your" : `${name(player)}'s`} turn.`;
  const mine = player === seat;
  if (!dice) return mine ? "Rolling… Watch the board!" : `${name(player)} is rolling. Watch the board!`;
  return mine ? `You rolled ${dice[0] + dice[1]}. Watch your token on the board!` : `${name(player)} rolled ${dice[0] + dice[1]}. Watch the board!`;
}

/** Own cash, properties, held cards and the turn actions. */
export function Hand({ pub, priv, act, point, openCard, goTo, turnMs, moving = null, news = [], card = null, onCloseCard }: PhoneProps & { news?: NewsItem[]; /** A card this player has just drawn. */ card?: DrawnCard | null; onCloseCard?: () => void }) {
  const confirm = useConfirm();
  const { run, busy, error, setError } = useAction(act);
  const reduce = useReducedMotion();
  const me = pub.players.find((p) => p.id === priv.seat);
  const turn = pub.turn;
  const myTurn = turn?.player === priv.seat && pub.phase === "playing";
  const name = nameOf(pub);
  const owned = Object.entries(pub.properties)
    .filter(([, p]) => p.owner === priv.seat)
    .map(([i, p]) => ({ index: Number(i), ...p }));

  const [rolling, setRolling] = useState(false);
  const roll = async () => {
    const started = Date.now();
    if (!reduce) setRolling(true);
    const ok = await run({ type: "roll" });
    if (ok && !reduce) {
      const left = DICE_REVEAL_MS - (Date.now() - started);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
    }
    setRolling(false);
  };
  // The board's dice have landed, so the phone's land too.
  const landed = !!moving?.dice;
  useEffect(() => {
    if (landed) setRolling(false);
  }, [landed]);
  const shaking = rolling || (myTurn && !!moving && !moving.trades && !landed && !reduce);
  const dice = moving ? moving.dice : turn?.lastDice;

  const buy = async () => {
    const sq = turn?.pendingBuy;
    if (sq == null) return;
    const s = C.squares[sq];
    const price = isOwnable(s) ? s.price : 0;
    if (await confirm(`Buy ${squareName(sq)} for ${money(price)}?`, { confirmLabel: "Buy" })) await run({ type: "buy", confirmed: true });
  };

  const rentDue = owesRent(pub, priv.seat);
  const owes = me?.debt ?? null;
  const tryNo = detentionTry(pub, priv.seat);
  const inCell = tryNo !== null;
  const price = turn?.pendingBuy != null && isOwnable(C.squares[turn.pendingBuy]) ? C.squares[turn.pendingBuy] : null;
  const cost = price && isOwnable(price) ? price.price : 0;

  // Only what can be done now is offered, and the first one keeps its place whatever it is.
  type Step = "roll" | "buy" | "raise" | "end" | "offer" | "none";
  const step: Step = shaking
    ? "roll"
    : pub.phase !== "playing" || pub.paused || pub.auction || moving || rentDue
      ? "none"
      : owes
        ? "raise"
        : !myTurn
          ? "offer"
          : turn!.pendingBuy !== null
            ? "buy"
            : turn!.rollOwed
              ? "roll"
              : "end";
  // A button that has just taken the place of another ignores taps for a moment, so no tap lands on the wrong one.
  const stepKey = `${step}:${shaking}`;
  const [was, setWas] = useState(stepKey);
  const [settling, setSettling] = useState(false);
  if (was !== stepKey) {
    setWas(stepKey);
    setSettling(!shaking);
  }
  useEffect(() => {
    if (!settling) return;
    const t = setTimeout(() => setSettling(false), SETTLE_MS);
    return () => clearTimeout(t);
  }, [settling, stepKey]);
  const button = { settling, onRefused: setError };
  const wait = busy ? "Wait a moment." : null;

  const asked = pub.openOffers.some((o) => o.to === priv.seat);
  const planned =
    priv.plans.length && canPlan(pub, priv) && pub.phase === "playing" && !pub.paused && !pub.auction && !asked
      ? `You planned ${priv.plans.length} ${priv.plans.length === 1 ? "thing" : "things"} for when ${name(turn!.player)}'s turn ends. See Properties to change it.`
      : null;
  const said = shaking && !moving ? "Rolling…" : moving ? movingLine(moving, priv.seat, name) : (planned ?? nextStep(pub, priv.seat, priv.releaseCards.length));
  const opening = openingLine(pub, priv.seat);
  const current = turn ? pub.players.find((p) => p.id === turn.player) : undefined;

  const stage = rentDue || (pub.auction && !moving) ? null : shaking ? (
    <DiceStage rolling dice={null} ready={false} />
  ) : moving?.trades ? (
    <TradesStage moves={moving.moves} />
  ) : moving ? (
    <DiceStage rolling={!moving.dice && !reduce} dice={moving.dice} ready={false} />
  ) : card ? (
    <CardStage card={card} onClose={onCloseCard ?? (() => {})} />
  ) : step === "buy" ? (
    <BuyStage square={turn!.pendingBuy!} cash={priv.cash} onOpen={openCard} />
  ) : inCell && !(myTurn && turn!.rolled && turn!.rollOwed) ? (
    <PresintoStage used={tryNo - 1} waiting={!myTurn} />
  ) : !myTurn && current ? (
    <WaitStage token={current.token} color={tokenOf(current.token)?.color ?? "#888"} doing={decidingLine(pub) ?? ""} />
  ) : (
    <DiceStage rolling={false} dice={dice ?? null} ready={step === "roll" && !dice && !reduce} />
  );

  return (
    <section className={`panel hand${inCell ? " in-cell" : ""}`} aria-label="Your hand">
      <CashCounter value={priv.cash} />
      <p className={`turn-line${myTurn && !moving?.trades ? " mine" : ""}`}>{moving?.trades ? "Between turns" : pub.auction && !moving ? "" : myTurn ? "It's your turn." : turn ? `${name(turn.player)}'s turn` : ""}</p>
      <RentDue pub={pub} priv={priv} act={act} goTo={goTo} turnMs={turnMs} />
      <HeldReleaseCard count={priv.releaseCards.length} />
      {stage}
      {!rentDue && !(pub.auction && !moving) && (
        <div className="actions">
          {step === "roll" && (
            <GameButton {...button} className={`primary big roll-btn${shaking ? " shaking" : ""}`} unavailable={shaking || wait !== null} reason={shaking ? "Rolling…" : (wait ?? "")} onPress={roll}>
              Roll dice
              {inCell && !turn?.rolled && (
                <span className="roll-sub">
                  for doubles, try {tryNo} of {MAX_DETENTION_ATTEMPTS}
                </span>
              )}
            </GameButton>
          )}
          {step === "roll" && !shaking && inCell && !turn?.rolled && (
            <>
              <GameButton {...button} unavailable={wait !== null || priv.cash < C.releaseFee} reason={wait ?? `You need ${money(C.releaseFee - priv.cash)} more.`} onPress={() => run({ type: "payRelease" })}>
                Pay {money(C.releaseFee)} to get out
              </GameButton>
              {priv.cash < C.releaseFee && <p className="why-not">You need {money(C.releaseFee - priv.cash)} more to pay.</p>}
              {priv.releaseCards.length > 0 && (
                <GameButton {...button} unavailable={wait !== null} reason={wait ?? ""} onPress={() => run({ type: "useReleaseCard" })}>
                  Use release card
                </GameButton>
              )}
            </>
          )}
          {step === "buy" && (
            <>
              <GameButton {...button} className="primary big" unavailable={wait !== null || priv.cash < cost} reason={wait ?? `You need ${money(cost - priv.cash)} more.`} onPress={buy}>
                Buy {squareName(turn!.pendingBuy!)}
              </GameButton>
              {priv.cash < cost && <p className="why-not">You need {money(cost - priv.cash)} more. You can mortgage a place or trade first.</p>}
              <GameButton {...button} unavailable={wait !== null} reason={wait ?? ""} onPress={() => run({ type: "decline" })}>
                Don't buy
              </GameButton>
            </>
          )}
          {step === "end" && (
            <GameButton {...button} className="primary big" unavailable={wait !== null} reason={wait ?? ""} onPress={() => run({ type: "endTurn" })}>
              End turn
            </GameButton>
          )}
          {step === "raise" && goTo && (
            <GameButton {...button} className="primary big" onPress={() => goTo("manage")}>
              Sell or mortgage
            </GameButton>
          )}
          {step === "offer" && goTo && (
            <GameButton {...button} className="big" onPress={() => goTo("trade")}>
              Trade with a player
            </GameButton>
          )}
        </div>
      )}
      {said && !rentDue && (
        <p className={`next-step${myTurn ? " mine" : ""}`} role="status" aria-label="What you can do now">
          {said}
        </p>
      )}
      {opening && <p className="opening-line">{opening}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <PingButton at="token" label="Find my token on the board" pub={pub} priv={priv} point={point} />
      <NewsList items={news} />
      <h3>Your properties</h3>
      {owned.length > 0 && openCard && <p className="muted">Tap one for its rent and prices.</p>}
      <OwnedSigns owned={owned} onOpen={openCard} />
    </section>
  );
}

type Owned = { index: number; level: number; mortgaged: boolean };

/** The player's properties as little route signs. A new one gets a SOLD stamp; a new building pops on. */
export function OwnedSigns({ owned, onOpen, open }: { owned: Owned[]; onOpen?: (square: number) => void; /** On Properties a tap opens the place's actions under the cards; this is the one that is open, if any. */ open?: number | null }) {
  const seen = useRef<Map<number, number> | null>(null);
  const [fresh, setFresh] = useState<{ bought: number[]; built: number[] }>({ bought: [], built: [] });
  const key = owned.map((o) => `${o.index}:${o.level}`).join(",");
  useEffect(() => {
    const prev = seen.current;
    const now = new Map(owned.map((o) => [o.index, o.level]));
    seen.current = now;
    if (!prev) return;
    const bought = owned.filter((o) => !prev.has(o.index)).map((o) => o.index);
    const built = owned.filter((o) => prev.has(o.index) && o.level > prev.get(o.index)!).map((o) => o.index);
    if (!bought.length && !built.length) return;
    setFresh({ bought, built });
    const t = setTimeout(() => setFresh({ bought: [], built: [] }), 1500);
    return () => clearTimeout(t);
    // `key` captures what changed in `owned`.
  }, [key]);

  if (owned.length === 0) return <p className="muted">None yet. Properties you buy show up here.</p>;
  return (
    <ul className="props">
      {owned.map((p) => {
        const color = setColor(p.index);
        return (
          <li key={p.index} className={`sign-card${p.mortgaged ? " mortgaged" : ""}${open === p.index ? " open" : ""}${fresh.bought.includes(p.index) ? " stamped" : ""}`} data-sign={p.index}>
            <div className="card-band" style={{ background: color ?? "#d9ccb6" }} aria-hidden="true" />
            <div className="card-name">{squareName(p.index)}</div>
            <SquareArt index={p.index} />
            <div className="card-tags">
              {p.level > 0 && (
                <span className={`tag houses-tag${fresh.built.includes(p.index) ? " new-house" : ""}`}>{housesText(p.level)}</span>
              )}
              {p.mortgaged && <span className="tag warn">mortgaged</span>}
            </div>
            {onOpen && (
              <button
                type="button"
                className="sign-open"
                aria-label={open === undefined ? `${squareName(p.index)} details` : squareName(p.index)}
                aria-expanded={open === undefined ? undefined : open === p.index}
                onClick={() => onOpen(p.index)}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
