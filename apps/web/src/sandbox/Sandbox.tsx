import { manilaContent as C, publicView, squareIndex, type Action, type MotionLevel } from "@mte/engine";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fromPublic, onlyScenes, planTimeline } from "../anim/plan";
import { Qr } from "../components/Qr";
import { lanName } from "./lan";
import { problemsIn } from "./check";
import { Game, NAMES } from "./game";
import { countFor, GROUPS, PLACES, SCENARIOS, type Scenario, type Step } from "./scenarios";
import { act, boardPath, getState, loadState, openRoom, passTime, phonePath, SeatLines, setDice, type TestRoom } from "./server";
import { checkFaces, edited, setCash, setNextCard, setPlace, setPosition, setTurn, type Edit } from "./tools";
import "./sandbox.css";

const TV_SIZES = [[960, 540, "Small TV"], [1024, 768, "Square screen"], [1280, 720, "LG TV"], [1366, 768, "Laptop"], [1920, 1080, "Full HD"], [3840, 2160, "4K"]] as const;
const PHONE_SIZES = [[320, 568, "Very small"], [360, 740, "Android"], [390, 844, "iPhone"], [430, 932, "Big iPhone"], [667, 375, "Sideways"], [820, 1180, "Tablet"]] as const;
type Size = readonly [number, number, string];
type Show = "both" | "tv" | "phones";
interface Problem {
  id: number;
  scenario: string;
  where: string;
  text: string;
}
const sizeName = ([w, h, name]: Size) => `${name}, ${w} x ${h}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** A little time after the board is done, to look at the result. */
const REST_MS = 900;
class Stopped extends Error {}

const ACTION_WORDS: Partial<Record<Action["type"], string>> = {
  roll: "rolls", buy: "buys", decline: "does not buy", endTurn: "ends the turn", payDebt: "pays", offer: "makes an offer", acceptOffer: "says yes", declineOffer: "says no", counterOffer: "makes a different offer", withdrawOffer: "takes the offer back", plan: "plans something", bid: "bids", passAuction: "passes",
  declareBankruptcy: "goes bankrupt", leave: "leaves", mortgage: "mortgages a place", liftMortgage: "lifts a mortgage", build: "builds", sellBuilding: "sells a house", join: "joins", disconnect: "loses connection", connect: "is back", newGame: "closes the game", skipAuctions: "skips the other auctions", skipTurn: "skips the turn",
};

export function Sandbox() {
  const [room, setRoom] = useState<TestRoom | null>(null);
  const [tv, setTv] = useState<Size>(TV_SIZES[2]);
  const [phone, setPhone] = useState<Size>(PHONE_SIZES[2]);
  const [count, setCount] = useState(4);
  const [longNames, setLongNames] = useState(false);
  const [motion, setMotion] = useState<MotionLevel>("full");
  const [show, setShow] = useState<Show>("both");
  const [tips, setTips] = useState(false);
  const [stepwise, setStepwise] = useState(false);
  const [panel, setPanel] = useState<"moments" | "tools" | "problems">("moments");
  const [chosen, setChosen] = useState<Scenario>(SCENARIOS.find((s) => s.id === "roll-buy")!);
  const [phones, setPhones] = useState<number[]>([0, 1]);
  const [frames, setFrames] = useState(0);
  const [status, setStatus] = useState("Choose a moment on the left.");
  const [failed, setFailed] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [series, setSeries] = useState<{ at: number; of: number } | null>(null);
  const [waiting, setWaiting] = useState<(() => void) | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [find, setFind] = useState("");
  const [links, setLinks] = useState(false);
  const run = useRef(0);
  const lines = useRef<SeatLines | null>(null);
  const boardRef = useRef<HTMLIFrameElement>(null);
  const phoneRefs = useRef(new Map<number, HTMLIFrameElement>());
  const chosenRef = useRef(chosen);
  const nextProblem = useRef(0);
  const settings = useRef({ count, longNames, motion, stepwise, tips });
  settings.current = { count, longNames, motion, stepwise, tips };
  const sizes = useRef({ tv, phone });
  sizes.current = { tv, phone };

  const report = useCallback((where: string, texts: string[]) => {
    const scenario = chosenRef.current.title;
    setProblems((old) => [...old, ...texts.filter((text) => !old.some((p) => p.scenario === scenario && p.where === where && p.text === text)).map((text) => ({ id: ++nextProblem.current, scenario, where, text }))]);
  }, []);

  /** Where a frame is, so an error can be told with the screen it came from. */
  const nameOfFrame = useCallback((win: unknown) => {
    if (win === boardRef.current?.contentWindow) return `TV ${sizes.current.tv[0]} x ${sizes.current.tv[1]}`;
    for (const [i, el] of phoneRefs.current) if (win === el.contentWindow) return `${NAMES[i]}'s phone ${sizes.current.phone[0]} x ${sizes.current.phone[1]}`;
    return null;
  }, []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      const text = (e.data as { sandboxError?: string } | null)?.sandboxError;
      const where = e.origin === location.origin ? nameOfFrame(e.source) : null;
      if (text && where) report(where, [`Page error: ${text}`]);
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, [nameOfFrame, report]);

  /** Looks twice, a moment apart, so something that is only passing by is not called a problem. */
  const look = useCallback(async (settled = true) => {
    const screens = (): [Window | null | undefined, boolean][] => [[boardRef.current?.contentWindow, true], ...[...phoneRefs.current.values()].map((el): [Window | null, boolean] => [el.contentWindow, false])];
    const found = () => screens().flatMap(([win, board]) => (win?.document.body ? problemsIn(win, board, settled).map((text) => ({ where: nameOfFrame(win) ?? "A screen", text })) : []));
    const first = found();
    if (!first.length) return;
    const of = chosenRef.current;
    await wait(450);
    const still = found();
    if (chosenRef.current === of) for (const p of first) if (still.some((x) => x.where === p.where && x.text === p.text)) report(p.where, [p.text]);
  }, [nameOfFrame, report]);

  const ready = useCallback(async (): Promise<TestRoom> => {
    const r = await openRoom();
    if (lines.current && room?.roomId !== r.roomId) {
      lines.current.close();
      lines.current = null;
    }
    lines.current ??= new SeatLines(r);
    setRoom(r);
    return r;
  }, [room]);

  const play = useCallback(
    async (s: Scenario): Promise<boolean> => {
      const me = ++run.current;
      const alive = () => {
        if (run.current !== me) throw new Stopped();
      };
      chosenRef.current = s;
      setChosen(s);
      setPhones(s.phones);
      setFailed(null);
      setWaiting(null);
      setRunning(true);
      setStatus("Getting the game ready");
      try {
        const opts = settings.current;
        setFrames(0);
        const r = await ready();
        alive();
        const game = new Game(r.seats, countFor(s, opts.count), opts.longNames);
        s.build(game);
        await setDice(r, []);
        await loadState(r, game.state);
        await lines.current!.open(game.state.players.length);
        // Connecting marks players as back, so the state goes in once more, and then the screens open.
        await loadState(r, game.state);
        await lines.current!.send(0, { t: "motion", level: opts.motion });
        await lines.current!.send(0, { t: "tutorialTips", on: opts.tips || s.tips === true });
        alive();
        setFrames(me);
        await opened(() => [boardRef.current, ...phoneRefs.current.values()].filter((x) => x !== null), alive);
        await wait(REST_MS);
        const steps = s.steps(game);
        for (const [i, step] of steps.entries()) {
          alive();
          const words = inWords(step, game);
          setStatus(`Step ${i + 1} of ${steps.length}: ${words}`);
          if (settings.current.stepwise) {
            await new Promise<void>((go) => setWaiting(() => go));
            setWaiting(null);
            alive();
          }
          try {
            const ms = await doStep(r, step, lines.current!, settings.current.motion);
            const end = performance.now() + ms;
            while (end - performance.now() > 1500) {
              await wait(1000);
              alive();
              await look(false);
            }
            await wait(Math.max(0, end - performance.now()));
          } catch (e) {
            if (e instanceof Stopped) throw e;
            throw new Error(`Step ${i + 1} (${words}) failed: ${(e as Error).message}`, { cause: e });
          }
        }
        alive();
        await look();
        alive();
        setStatus("Done. The game is yours now: tap on the phones to go on.");
        return true;
      } catch (e) {
        if (e instanceof Stopped || run.current !== me) return false;
        const text = (e as Error).message;
        setFailed(text);
        setStatus("It stopped.");
        report("The test itself", [text]);
        return true;
      } finally {
        if (run.current === me) setRunning(false);
      }
    },
    [look, ready, report],
  );

  const stop = () => {
    run.current++;
    setSeries(null);
    setRunning(false);
    setWaiting(null);
    setStatus("Stopped.");
  };

  const playAll = async (list: readonly Scenario[]) => {
    setStepwise(false);
    settings.current.stepwise = false;
    for (const [i, s] of list.entries()) {
      setSeries({ at: i + 1, of: list.length });
      if (!(await play(s))) return;
      await wait(700);
    }
    setSeries(null);
    setPanel("problems");
  };

  /** What is on the screens now, in every size one after the other. */
  const allSizes = async () => {
    const me = ++run.current;
    const was = sizes.current;
    setRunning(true);
    for (let i = 0; i < Math.max(TV_SIZES.length, PHONE_SIZES.length); i++) {
      if (run.current !== me) break;
      if (TV_SIZES[i]) setTv(TV_SIZES[i]!);
      if (PHONE_SIZES[i]) setPhone(PHONE_SIZES[i]!);
      setStatus(`Checking size ${i + 1} of ${TV_SIZES.length}`);
      await wait(1200);
      if (run.current === me) await look();
    }
    setTv(was.tv);
    setPhone(was.phone);
    if (run.current !== me) return;
    setRunning(false);
    setStatus("Every size is checked.");
    setPanel("problems");
  };

  const shownList = useMemo(() => {
    const q = find.trim().toLowerCase();
    return q ? SCENARIOS.filter((s) => `${s.title} ${s.group}`.toLowerCase().includes(q)) : SCENARIOS;
  }, [find]);
  const at = SCENARIOS.indexOf(chosen);
  const players = countFor(chosen, count);

  return (
    <div className="sb">
      <aside className="sb-side">
        <h1>Test sandbox</h1>
        <nav className="sb-tabs" aria-label="Sandbox sections">
          {([["moments", "Moments"], ["tools", "Tools"], ["problems", `Problems ${problems.length}`]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)}>
              {label}
            </button>
          ))}
        </nav>
        {panel === "moments" && (
          <>
            <input type="search" aria-label="Find a moment" placeholder="Find a moment" value={find} onChange={(e) => setFind(e.target.value)} />
            <div className="sb-list">
              {GROUPS.map((g) => {
                const list = shownList.filter((s) => s.group === g);
                if (!list.length) return null;
                return (
                  <section key={g} aria-label={g}>
                    <h2>
                      {g}
                      <button type="button" onClick={() => void playAll(list)}>
                        Play these {list.length}
                      </button>
                    </h2>
                    {list.map((s) => (
                      <button key={s.id} type="button" className="sb-moment" aria-current={s === chosen} onClick={() => { setSeries(null); void play(s); }}>
                        {s.title}
                      </button>
                    ))}
                  </section>
                );
              })}
              {!shownList.length && <p>No moment has those words.</p>}
            </div>
          </>
        )}
        {panel === "tools" && <Tools room={room} say={setStatus} />}
        {panel === "problems" && (
          <div className="sb-list">
            <p className="sb-note">What the page found by itself. Look at it before you call it a bug.</p>
            {problems.length === 0 ? <p>Nothing found so far.</p> : <button type="button" onClick={() => setProblems([])}>Clear the list</button>}
            {problems.map((p) => (
              <button key={p.id} type="button" className="sb-problem" onClick={() => void play(SCENARIOS.find((s) => s.title === p.scenario)!)}>
                <b>{p.scenario}</b>
                <span>{p.where}</span>
                {p.text}
              </button>
            ))}
          </div>
        )}
      </aside>

      <main className="sb-main">
        <div className="sb-bar">
          <Pick label="TV" value={sizeName(tv)} options={TV_SIZES.map(sizeName)} onPick={(i) => setTv(TV_SIZES[i]!)} />
          <Pick label="Phone" value={sizeName(phone)} options={PHONE_SIZES.map(sizeName)} onPick={(i) => setPhone(PHONE_SIZES[i]!)} />
          <Pick label="Players" value={String(count)} options={["2", "3", "4", "5", "6", "7", "8"]} onPick={(i) => setCount(i + 2)} />
          <Pick label="Names" value={longNames ? "Very long" : "Normal"} options={["Normal", "Very long"]} onPick={(i) => setLongNames(i === 1)} />
          <Pick label="Motion" value={{ full: "Full", simple: "Simple", off: "Off" }[motion]} options={["Full", "Simple", "Off"]} onPick={(i) => setMotion((["full", "simple", "off"] as const)[i]!)} />
          <Pick label="Show" value={{ both: "TV and phones", tv: "Only the TV", phones: "Only phones" }[show]} options={["TV and phones", "Only the TV", "Only phones"]} onPick={(i) => setShow((["both", "tv", "phones"] as const)[i]!)} />
          <label className="sb-tick">
            <input type="checkbox" checked={tips} onChange={(e) => setTips(e.target.checked)} /> First-time tips
          </label>
          <label className="sb-tick">
            <input type="checkbox" checked={stepwise} onChange={(e) => setStepwise(e.target.checked)} /> Step by step
          </label>
        </div>
        <div className="sb-now">
          <div>
            <h2>{chosen.title}</h2>
            <p>
              <b>Look for:</b> {chosen.look}
            </p>
            <p role="status" className={failed ? "sb-failed" : ""}>
              {series && `${series.at} of ${series.of}. `}
              {failed ?? status}
            </p>
          </div>
          <div className="sb-do">
            {waiting && <button type="button" className="sb-go" onClick={waiting}>Do this step</button>}
            <button type="button" className={waiting ? "" : "sb-go"} onClick={() => { setSeries(null); void play(chosen); }}>{frames ? "Play again" : "Play"}</button>
            <button type="button" onClick={() => { setSeries(null); void play(SCENARIOS[(at + 1) % SCENARIOS.length]!); }}>Next moment</button>
            {running || series ? <button type="button" onClick={stop}>Stop</button> : <button type="button" onClick={() => void playAll(SCENARIOS)}>Play all {SCENARIOS.length}</button>}
            <button type="button" disabled={!frames || running} onClick={() => void allSizes()}>Check all sizes</button>
            <button type="button" aria-expanded={links} onClick={() => { void ready(); setLinks(!links); }}>Use a real TV or phone</button>
          </div>
        </div>
        {links && room && <RealDevices room={room} count={players} />}
        <div className={`sb-stage${{ both: "", tv: " sb-tv", phones: " sb-phones-only" }[show]}`}>
          {show !== "phones" && (
            <Screen size={tv} title={`TV, ${tv[0]} x ${tv[1]}`}>
              {frames > 0 && room && <iframe key={frames} ref={boardRef} title="TV" src={boardPath(room)} allow="autoplay; fullscreen" style={{ width: tv[0], height: tv[1] }} />}
            </Screen>
          )}
          {show !== "tv" && (
            <div className="sb-phones">
              <div className="sb-who" role="group" aria-label="Whose phones">
                {Array.from({ length: players }, (_, i) => (
                  <button key={i} type="button" aria-pressed={phones.includes(i)} onClick={() => setPhones((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].sort()))}>
                    {NAMES[i]}
                  </button>
                ))}
              </div>
              <div className="sb-phone-row">
                {phones.filter((i) => i < players).map((i) => (
                  <Screen key={i} size={phone} title={`${NAMES[i]}, ${phone[0]} x ${phone[1]}`}>
                    {frames > 0 && room && (
                      <iframe
                        key={frames}
                        ref={(el) => {
                          if (el) phoneRefs.current.set(i, el);
                          return () => void phoneRefs.current.delete(i);
                        }}
                        title={`${NAMES[i]}'s phone`}
                        src={phonePath(room, i)}
                        allow="autoplay"
                        style={{ width: phone[0], height: phone[1] }}
                      />
                    )}
                  </Screen>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/** Waits until every screen shows its game. */
async function opened(frames: () => HTMLIFrameElement[], alive: () => void): Promise<void> {
  for (let i = 0; i < 100; i++) {
    await wait(100);
    alive();
    const all = frames();
    if (all.every((f) => f.contentDocument?.querySelector(".board-app, .board, .lobby-board, .phone, main, .panel"))) return;
  }
  throw new Error("a screen did not open within 10 seconds");
}

/** Does one step and says how long the board needs to show it. */
async function doStep(room: TestRoom, step: Step, lines: SeatLines, motion: MotionLevel): Promise<number> {
  if ("send" in step) {
    await lines.send(step.who, step.send);
    return 700;
  }
  if ("pass" in step) {
    await passTime(room, step.pass);
    return 5000;
  }
  const before = await getState(room);
  const action = typeof step.do === "function" ? step.do(before) : step.do;
  if (!action) return 0;
  const done = await act(room, step.who === null ? null : room.seats[step.who]!.id, action, step.dice);
  if (!done.ok) throw new Error(`the rules refused it (${done.reason})`);
  const { steps } = planTimeline(done.events, fromPublic(publicView(before)), motion === "off" ? "simple" : motion);
  return (motion === "off" ? onlyScenes(steps) : steps).reduce((n, st) => n + st.ms, 0) + REST_MS;
}

function inWords(step: Step, game: Game): string {
  if ("pass" in step) return `${Math.round(step.pass / 1000)} seconds go by`;
  const name = step.who === null ? "" : (game.state.players.find((p) => p.id === game.id(step.who!))?.nickname ?? `Player ${step.who + 1}`);
  if ("send" in step) return `${name} uses the tutorial buttons`;
  if (typeof step.do === "function") return `${name} answers`;
  const a = step.do;
  const who = a.type === "connect" || a.type === "disconnect" ? (game.state.players.find((p) => p.id === a.seat)?.nickname ?? "A player") : a.type === "join" ? a.nickname : name;
  return `${who} ${ACTION_WORDS[a.type] ?? a.type}${step.dice && a.type === "roll" ? ` ${step.dice.join(" and ")}` : ""}`;
}

function Pick({ label, value, options, onPick }: { label: string; value: string; options: string[]; onPick: (i: number) => void }) {
  return (
    <label className="sb-pick">
      {label}
      <select value={value} onChange={(e) => onPick(e.target.selectedIndex)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

/** A screen drawn at its real size and made smaller to fit, never bigger. */
function Screen({ size: [w, h], title, children }: { size: Size; title: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = box.current!;
    const fit = () => setScale(Math.max(0.1, Math.min(1, el.clientWidth / w, el.clientHeight / h)));
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, [w, h]);
  return (
    <figure className="sb-screen" style={{ "--shape": `${w} / ${h}` } as React.CSSProperties}>
      <figcaption>
        {title} <span>{Math.round(scale * 100)}%</span>
      </figcaption>
      <div ref={box} className="sb-fit">
        <div className="sb-scaled" style={{ width: w * scale, height: h * scale }}>
          <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "0 0" }}>{children}</div>
        </div>
      </div>
    </figure>
  );
}

function RealDevices({ room, count }: { room: TestRoom; count: number }) {
  const [origin, setOrigin] = useState(location.origin);
  const [who, setWho] = useState(0);
  useEffect(() => {
    let live = true;
    void lanName().then((o) => live && o && setOrigin(o));
    return () => {
      live = false;
    };
  }, []);
  const tvLink = `${origin}${boardPath(room)}`;
  const phoneLink = `${origin}${phonePath(room, who)}`;
  return (
    <div className="sb-links">
      <p>Open these on the same Wi-Fi. Every moment you play shows there too.</p>
      <div>
        <h3>TV</h3>
        <Qr text={tvLink} label="TV code" />
        <a href={tvLink} target="_blank" rel="noreferrer">Open the board in a new tab</a>
      </div>
      <div>
        <h3>Phone</h3>
        <Pick label="Player" value={NAMES[who]!} options={NAMES.slice(0, count)} onPick={setWho} />
        <Qr text={phoneLink} label="Phone code" />
      </div>
    </div>
  );
}

/** Small changes to the game that is on the screens now. */
function Tools({ room, say }: { room: TestRoom | null; say: (text: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [who, setWho] = useState(0);
  const [faces, setFaces] = useState<[number, number]>([3, 4]);
  const [cash, setCashText] = useState("500");
  const [place, setPlaceName] = useState(PLACES[0]!);
  const [owner, setOwner] = useState(0);
  const [level, setLevel] = useState(0);
  const [stand, setStand] = useState(0);
  const cards = useMemo(() => Object.values(C.decks).flatMap((d) => d.cards.map((c) => ({ id: c.id, label: `${d.name}: ${c.text}` }))), []);
  const [card, setCard] = useState(0);
  if (!room) return <p className="sb-note">Play a moment first. Then you can change that game here and go on by tapping on the phones.</p>;
  const seat = (i: number) => room.seats[i]!.id;
  const go = async (what: string, f: () => Promise<unknown>) => {
    setError(null);
    try {
      await f();
      say(what);
    } catch (e) {
      setError(`Not done: ${(e as Error).message}.`);
    }
  };
  const change = (what: string, edit: Edit) => go(what, async () => loadState(room, edited(await getState(room), edit)));
  const system = (what: string, action: Action) =>
    go(what, async () => {
      const r = await act(room, null, action);
      if (!r.ok) throw new Error(r.reason);
    });
  const numbers = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
  return (
    <div className="sb-list sb-tools">
      <p className="sb-note">These change the game on the screens now. Then tap on the phones to go on.</p>
      {error && <p role="alert" className="sb-failed">{error}</p>}
      <fieldset>
        <legend>Next roll</legend>
        <Pick label="First die" value={String(faces[0])} options={numbers(1, 6)} onPick={(i) => setFaces([i + 1, faces[1]])} />
        <Pick label="Second die" value={String(faces[1])} options={numbers(1, 6)} onPick={(i) => setFaces([faces[0], i + 1])} />
        <button type="button" onClick={() => void go(`The next roll is ${faces.join(" and ")}.`, () => setDice(room, checkFaces(...faces)))}>Set the dice</button>
      </fieldset>
      <fieldset>
        <legend>Next card</legend>
        <Pick label="Card" value={cards[card]!.label} options={cards.map((c) => c.label)} onPick={setCard} />
        <button type="button" onClick={() => void change("That card is on top of its pile now.", setNextCard(cards[card]!.id))}>Put it on top</button>
      </fieldset>
      <fieldset>
        <legend>Player</legend>
        <Pick label="Player" value={NAMES[who]!} options={[...NAMES]} onPick={setWho} />
        <label className="sb-pick">
          Cash
          <input inputMode="numeric" value={cash} onChange={(e) => setCashText(e.target.value)} />
        </label>
        <button type="button" onClick={() => void change("The cash is changed.", setCash(seat(who), cash.trim() === "" ? NaN : Number(cash)))}>Set cash</button>
        <Pick label="Stands on" value={C.squares[stand]!.name} options={[...new Set(C.squares.map((s) => s.name))]} onPick={(i) => setStand(squareIndex([...new Set(C.squares.map((s) => s.name))][i]!))} />
        <button type="button" onClick={() => void change("The player is moved.", setPosition(seat(who), stand))}>Move there</button>
        <button type="button" onClick={() => void change("It is that player's turn now.", setTurn(seat(who)))}>Give them the turn</button>
        <button type="button" onClick={() => void system("That player is offline.", { type: "disconnect", seat: seat(who) })}>Go offline</button>
        <button type="button" onClick={() => void system("That player is back.", { type: "connect", seat: seat(who) })}>Come back</button>
      </fieldset>
      <fieldset>
        <legend>Place</legend>
        <Pick label="Place" value={place} options={PLACES} onPick={(i) => setPlaceName(PLACES[i]!)} />
        <Pick label="Owner" value={owner < 0 ? "Nobody" : NAMES[owner]!} options={["Nobody", ...NAMES]} onPick={(i) => setOwner(i - 1)} />
        <Pick label="On it" value={["Nothing", "1 house", "2 houses", "3 houses", "4 houses", "A tower", "Mortgaged"][level]!} options={["Nothing", "1 house", "2 houses", "3 houses", "4 houses", "A tower", "Mortgaged"]} onPick={setLevel} />
        <button type="button" onClick={() => void change("The place is changed.", setPlace(squareIndex(place), owner < 0 ? null : seat(owner), level === 6 ? 0 : level, level === 6))}>Set the place</button>
      </fieldset>
      <fieldset>
        <legend>Clock</legend>
        {([["10 seconds", 10_000], ["1 minute", 60_000], ["30 minutes", 1_800_000]] as const).map(([label, ms]) => (
          <button key={ms} type="button" onClick={() => void go(`${label} went by.`, () => passTime(room, ms))}>{label} later</button>
        ))}
      </fieldset>
    </div>
  );
}
