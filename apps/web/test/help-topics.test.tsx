import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { apply, liftCost, manilaContent as C, MAX_DETENTION_ATTEMPTS, netWorth, rentFor, transferFee, type Action, type GameState } from "@mte/engine";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { hasVoice, HelpTopics } from "../src/help/HelpTopics";
import { HelpDesk, HelpLink } from "../src/help/HelpDesk";
import { EXAMPLE, TOPICS, type Topic } from "../src/help/topics";
import { Manage } from "../src/phone/Manage";
import { RentDue } from "../src/phone/RentDue";
import { Session } from "../src/phone/Session";
import { PresintoStage } from "../src/phone/Stage";
import { Trade } from "../src/phone/Trade";
import { LINE_GAP_MS, Narrator, type VoiceEl } from "../src/tutorial/narrator";
import { allLines } from "../src/tutorial/script";
import { fakeAct, started } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const topic = (id: string) => TOPICS.find((t) => t.id === id)!;
const everyVoice = Object.fromEntries(allLines().flatMap((l) => [[`en/${l.id}`, 1], [`tl/${l.id}`, 1]]));

/** Every piece of text in a topic, in one language. */
const words = (t: Topic, lang: "en" | "tl"): string[] => {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (!v || typeof v !== "object") return;
    const w = v as Record<string, unknown>;
    if (typeof w.en === "string" && typeof w.tl === "string") out.push(w[lang] as string);
    else Object.values(w).forEach(walk);
  };
  walk({ ...t, voice: null });
  return out;
};

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(cleanup);

describe("the topics (add-help-topics 1.1)", () => {
  it("are the ten agreed ones, in order", () => {
    expect(TOPICS.map((t) => t.title.tl)).toEqual(["Doubles", "Presinto", "Kumpletong kulay at bahay", "Train at utility", "Kulang sa renta", "Sangla", "Ang bangko", "Auction", "Trade", "Pag naubos ang oras"]);
  });
  it("have both languages, no emoji, and recordings that are real lines", () => {
    const ids = new Set(allLines().map((l) => l.id));
    for (const t of TOPICS) {
      for (const lang of ["en", "tl"] as const)
        for (const w of words(t, lang)) {
          expect(w.trim(), t.id).not.toBe("");
          expect(w, t.id).not.toMatch(/\p{Extended_Pictographic}/u);
        }
      expect(t.voice.length).toBeGreaterThan(0);
      for (const v of t.voice) expect(ids, v).toContain(v);
    }
  });
});

describe("what the topics say is what the game does (1.2)", () => {
  const says = (id: string, text: string) => expect(words(topic(id), "tl").join(" | ")).toContain(text);
  /** Plays one action with fixed dice, as the rules engine would. */
  const play = (s: GameState, a: Action, dice: [number, number] = [1, 2], actor = "s1") => {
    let i = 0;
    const r = apply(s, a, { actor, now: 0, random: () => (dice[i++ % 2]! - 0.5) / 6 });
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  };
  const refused = (s: GameState, a: Action, actor = "s1") => {
    const r = apply(s, a, { actor, now: 0, random: () => 0.5 });
    return r.ok ? null : r.reason;
  };
  const me = (s: GameState) => s.players.find((p) => p.id === "s1")!;
  const own = (s: GameState, names: string[], owner = "s1", level = 0) => names.forEach((n) => (s.properties[C.squares.findIndex((q) => q.name === n)] = { owner, level, mortgaged: false }));
  const SKY = ["Sampaloc", "Santa Mesa", "Quiapo"];

  it("doubles: roll again, and the third in a row goes to Presinto", () => {
    const f = started(2);
    me(f.state).position = C.squares.findIndex((q) => q.name === "Luneta Rest Stop") - 8;
    let s = play(f.state, { type: "roll" }, [4, 4]);
    expect(s.turn).toMatchObject({ player: "s1", rollOwed: true });
    s.turn!.doubles = 2;
    s = play(s, { type: "roll" }, [6, 6]);
    expect(me(s).detention).toBe(0);
    expect(C.squares[me(s).position]!.name).toBe("Presinto");
  });

  it("Presinto: doubles get you out without another roll; a third miss costs the fee; the fee and the card get you out", () => {
    const jailed = (tries: number) => {
      const f = started(2);
      me(f.state).position = C.squares.findIndex((q) => q.kind === "detention");
      me(f.state).detention = tries;
      return f.state;
    };
    const out = play(jailed(0), { type: "roll" }, [5, 5]);
    expect(me(out).detention).toBeNull();
    expect(out.turn?.rollOwed ?? false).toBe(false);
    expect(me(play(jailed(0), { type: "roll" }, [3, 6])).detention).toBe(1);
    expect(MAX_DETENTION_ATTEMPTS).toBe(3);
    const forced = play(jailed(2), { type: "roll" }, [1, 2]);
    expect(me(forced).detention).toBeNull();
    expect(me(play(jailed(0), { type: "payRelease" })).cash).toBe(C.startingCash - 500);
    says("presinto", "₱500");
    const card = jailed(0);
    me(card).releaseCards = [Object.values(C.decks).flatMap((d) => d.cards).find((c) => c.effect.type === "releaseCard")!.id];
    expect(me(play(card, { type: "useReleaseCard" })).detention).toBeNull();
  });

  it("rent: Sampaloc alone, with the full colour, and with houses; stations and utilities", () => {
    const s = started(2).state;
    own(s, ["Sampaloc"]);
    const seen = [rentFor(s, EXAMPLE, 7)];
    own(s, SKY);
    seen.push(rentFor(s, EXAMPLE, 7));
    for (let l = 1; l <= 5; l++) {
      own(s, SKY, "s1", l);
      seen.push(rentFor(s, EXAMPLE, 7));
    }
    const shown = topic("colour").blocks[0]!;
    expect(shown.kind === "table" && shown.rows.map((r) => r.value.tl)).toEqual(seen.map((n) => `₱${n.toLocaleString("en-PH")}`));

    const stations = C.squares.filter((q) => q.kind === "transit");
    const rows = topic("stations").blocks[0]!;
    if (rows.kind !== "table") throw new Error();
    expect(rows.rows).toHaveLength(stations.length);
    stations.forEach((q, i) => {
      own(s, [q.name]);
      expect(rows.rows[i]!.value.tl).toBe(`₱${rentFor(s, q.index, 7).toLocaleString("en-PH")}`);
    });
    const [a, b] = C.squares.filter((q) => q.kind === "utility");
    own(s, [a!.name]);
    expect(rentFor(s, a!.index, 7)).toBe(280);
    says("stations", "7 × ₱40 = ₱280");
    own(s, [b!.name]);
    expect(rentFor(s, a!.index, 1)).toBe(100);
    says("stations", "dice × ₱100");
  });

  it("building: evenly, with nothing mortgaged, only on your turn", () => {
    const s = started(2).state;
    own(s, SKY);
    const build: Action = { type: "build", square: EXAMPLE, confirmed: true };
    const one = play(s, build);
    expect(refused(one, build)).toBe("uneven_building");
    expect(refused(one, build, "s2")).not.toBeNull();
    s.properties[C.squares.findIndex((q) => q.name === "Quiapo")]!.mortgaged = true;
    expect(refused(s, build)).toBe("mortgaged");
  });

  it("mortgage: half the price, back for 10% more, only without houses in the colour; the trade fee", () => {
    const s = started(2).state;
    own(s, SKY);
    const m = play(s, { type: "mortgage", square: EXAMPLE, confirmed: true });
    expect(me(m).cash - me(s).cash).toBe(500);
    expect(rentFor(m, EXAMPLE, 7)).toBe(0);
    expect(me(m).cash - me(play(m, { type: "liftMortgage", square: EXAMPLE })).cash).toBe(550);
    expect([liftCost(EXAMPLE), transferFee(EXAMPLE)]).toEqual([550, 50]);
    for (const t of ["+₱500", "−₱550", "₱50."]) says("mortgage", t);
    own(s, ["Quiapo"], "s1", 1);
    expect(refused(s, { type: "mortgage", square: EXAMPLE, confirmed: true })).toBe("set_has_buildings");
    expect(refused(s, { type: "offer", to: "s2", give: { properties: [EXAMPLE], cash: 0, releaseCards: [] }, get: { properties: [], cash: 10, releaseCards: [] } })).toBe("offer_invalid");
  });

  it("the bank: pay for passing Kilometer Zero, half back for a house, and the two fees", () => {
    const s = started(2).state;
    // Stops on Tondo, where nothing is charged.
    me(s).position = C.squares.length - 2;
    expect(me(play(s, { type: "roll" }, [1, 2])).cash - me(s).cash).toBe(2000);
    says("bank", "+₱2,000");
    own(s, SKY, "s1", 1);
    expect(me(play(s, { type: "sellBuilding", square: EXAMPLE })).cash - me(s).cash).toBe(375);
    for (const q of C.squares) if (q.kind === "tax") says("bank", `−₱${q.amount.toLocaleString("en-PH")}`);
  });

  it("trade: any time with anyone, one offer per pair for a round, and waiting players swap as the turn ends", () => {
    const s = started(3).state;
    const give = { properties: [], cash: 10, releaseCards: [] };
    const get = { properties: [], cash: 0, releaseCards: [] };
    const open = play(s, { type: "offer", to: "s3", give, get }, [1, 2], "s2");
    expect(open.offers).toMatchObject([{ turnsLeft: s.players.length }]);
    expect(refused(open, { type: "offer", to: "s2", give, get }, "s3")).toBe("offer_open");
    expect(refused({ ...open, paused: true }, { type: "offer", to: "s1", give, get }, "s2")).toBe("paused");
    const yes = play(open, { type: "acceptOffer", offer: open.offers[0]!.id, confirmed: true }, [1, 2], "s3");
    expect([yes.offers.length, yes.agreed!.length]).toEqual([0, 1]);
    expect(refused(yes, { type: "withdrawOffer", offer: open.offers[0]!.id }, "s2")).toBe("no_offer");
    const now = play(s, { type: "offer", to: "s1", give, get }, [1, 2], "s2");
    expect(play(now, { type: "acceptOffer", offer: now.offers[0]!.id, confirmed: true }).agreed).toEqual([]);
    const en = words(topic("trade"), "en").join(" ");
    expect(en).toContain("You can trade on your turn and while you wait.");
    expect(en).toContain("Between two waiting players, it happens when the turn ends, and nobody can take it back.");
    expect(en).toContain("It stays open for one round");
    const tl = words(topic("trade"), "tl").join(" ");
    expect(tl).toContain("matutuloy pag natapos ang turn");
    expect(en + tl).not.toMatch(/only to the player whose turn|sa player na naka-turn lang/);
  });

  it("wealth: cash, full price, half when mortgaged, full cost of houses", () => {
    const s = started(2).state;
    own(s, ["Sampaloc"], "s1", 2);
    own(s, ["Quiapo"]);
    const quiapo = C.squares.findIndex((q) => q.name === "Quiapo");
    s.properties[quiapo]!.mortgaged = true;
    expect(netWorth(s, "s1")).toBe(me(s).cash + 1000 + 2 * 750 + (C.squares[quiapo] as { price: number }).price / 2);
  });
});

describe("help in Options (2.1 to 2.5)", () => {
  const session = (seat: string, goTo = vi.fn(), hostLang: "en" | "tl" | null = "tl") => {
    const f = started(2);
    const send = fakeAct();
    const view = () => (
      <ConfirmProvider>
        <HelpDesk at="options" auctions myTurn={f.pub().turn?.player === seat} hostLang={hostLang} goToHand={() => goTo("hand")}>
          <Session pub={f.pub()} priv={f.priv(seat)} act={send} roomId="r" transfer={null} requestTransfer={vi.fn()} goTo={goTo} />
        </HelpDesk>
      </ConfirmProvider>
    );
    const r = render(view());
    return { f, send, goTo, redraw: () => r.rerender(view()) };
  };

  it.each(["s1", "s2"])("is the first thing in Options for the host and for guests (%s)", (seat) => {
    session(seat);
    expect(screen.getAllByRole("button")[0]!.textContent).toContain("Paano 'to?");
  });

  it("opens the list, a topic, and goes back step by step, sending nothing", () => {
    const { send } = session("s2");
    fireEvent.click(btn(/Paano 'to/));
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    fireEvent.click(btn(/^Presinto/));
    expect(screen.getByRole("heading", { name: "Presinto" })).toBeTruthy();
    expect(screen.getByText("Magbayad ng ₱500")).toBeTruthy();
    fireEvent.click(btn("Back"));
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    fireEvent.click(btn("Back"));
    expect(btn("Leave game")).toBeTruthy();
    expect(send).not.toHaveBeenCalled();
  });

  it("tells the player when their turn starts while reading, not before, and takes them to Hand", () => {
    const { f, goTo, redraw } = session("s2");
    fireEvent.click(btn(/Paano 'to/));
    fireEvent.click(btn(/^Doubles/));
    expect(screen.queryByText("Turn mo na!")).toBeNull();
    f.state.turn!.player = "s2";
    redraw();
    expect(screen.getByText("Turn mo na!")).toBeTruthy();
    fireEvent.click(btn("Go to Hand"));
    expect(goTo).toHaveBeenCalledWith("hand");
    f.state.turn!.player = "s1";
    redraw();
    expect(screen.queryByText("Turn mo na!")).toBeNull();
  });

  it("remembers Taglish on this phone, and falls back to English for anything unknown", () => {
    const open = () => render(<HelpTopics myTurn={false} onClose={vi.fn()} goToHand={vi.fn()} />);
    open();
    expect(screen.getByRole("radio", { name: "English" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Taglish" }));
    expect(btn(/^Sangla/)).toBeTruthy();
    cleanup();
    open();
    expect(btn(/^Sangla/)).toBeTruthy();
    cleanup();
    localStorage.setItem("mte.helpLang", "klingon");
    open();
    expect(btn(/^Mortgage/)).toBeTruthy();
  });
});

describe("help where it is needed (tidier-options-and-help)", () => {
  const desk = (hostLang: "en" | "tl" | null = null, at = "trade", myTurn = false, goToHand = vi.fn()) => (
    <HelpDesk at={at} auctions myTurn={myTurn} hostLang={hostLang} goToHand={goToHand}>
      <input aria-label="Cash you give" defaultValue="" />
      <HelpLink topic="trade" />
    </HelpDesk>
  );

  it("opens the matching topic, and Back returns to the page with what was typed and how far it was scrolled", () => {
    render(desk());
    fireEvent.change(screen.getByLabelText("Cash you give"), { target: { value: "700" } });
    Object.defineProperty(window, "scrollY", { value: 420, configurable: true });
    fireEvent.click(btn(/How does this work/));
    expect(screen.getByRole("heading", { level: 2, name: topic("trade").title.en })).toBeTruthy();
    fireEvent.click(btn("Back"));
    expect((screen.getByLabelText("Cash you give") as HTMLInputElement).value).toBe("700");
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 420);
    expect(screen.queryByRole("region", { name: topic("trade").title.en })).toBeNull();
  });

  it("says when the turn starts, and goes to Hand or closes when another tab is pressed", () => {
    const goToHand = vi.fn();
    const r = render(desk(null, "trade", false, goToHand));
    fireEvent.click(btn(/How does this work/));
    r.rerender(desk(null, "trade", true, goToHand));
    expect(screen.getByText("It's your turn!")).toBeTruthy();
    fireEvent.click(btn("Go to Hand"));
    expect(goToHand).toHaveBeenCalled();
    fireEvent.click(btn(/How does this work/));
    r.rerender(desk(null, "manage", true, goToHand));
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });

  it("the link is in the language of help: the host's, then the player's own, and can be switched on the topic itself", () => {
    const r = render(desk("tl"));
    fireEvent.click(btn(/Paano 'to/));
    fireEvent.click(screen.getByRole("radio", { name: "English" }));
    expect(screen.getByRole("heading", { level: 2, name: topic("trade").title.en })).toBeTruthy();
    fireEvent.click(btn("Back"));
    expect(btn(/How does this work/)).toBeTruthy();
    r.rerender(desk("tl"));
    expect(btn(/How does this work/)).toBeTruthy();
  });

  it("sits on Presinto, Properties, Trade and Rent to pay", () => {
    const f = started(3);
    Object.assign(f.player("s1"), { detention: 0, position: 10, debt: { amount: 350, creditor: "s2", for: "rent" } });
    f.player("s1").cash = 100;
    const props = { pub: f.pub(), priv: f.priv("s1"), act: fakeAct(), goTo: vi.fn() };
    const links = (ui: React.ReactElement) => {
      const r = render(<ConfirmProvider>{ui}</ConfirmProvider>);
      const n = screen.getAllByRole("button", { name: /How does this work/ }).length;
      r.unmount();
      return n;
    };
    expect(links(<PresintoStage used={0} waiting={false} />)).toBe(1);
    expect(links(<RentDue {...props} />)).toBe(1);
    expect(links(<Manage {...props} />)).toBe(2);
    expect(links(<Trade {...props} />)).toBe(1);
    expect(links(<Trade {...props} start={{ to: "s2", counters: null, give: { properties: [], cash: 0, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } } as never} />)).toBe(1);
  });
});

describe("Options in order, and bankruptcy from Rent to pay", () => {
  const options = (seat: string, setup: (f: ReturnType<typeof started>) => void = () => {}) => {
    const f = started(3);
    setup(f);
    const act = fakeAct();
    const ui = () => (
      <ConfirmProvider>
        <Session pub={f.pub()} priv={f.priv(seat)} act={act} roomId="r" transfer={null} requestTransfer={vi.fn()} rematch={vi.fn()} sound setSound={vi.fn()} phoneSounds={{ on: true, set: vi.fn() }} />
      </ConfirmProvider>
    );
    const r = render(ui());
    return { f, act, redraw: () => r.rerender(ui()) };
  };
  const cards = () => [...document.querySelectorAll("section[aria-label]")].map((e) => e.getAttribute("aria-label")).slice(1);

  it("host: help and pause first, leaving and starting over last, folded", () => {
    const { act, f, redraw } = options("s1");
    expect(screen.getAllByRole("button").slice(0, 2).map((b) => b.textContent)).toEqual([expect.stringContaining("How does this work?"), "Pause game"]);
    expect(cards()[0]).toBe("Game");
    expect(cards().at(-1)).toBe("Start over");
    expect(screen.queryByRole("button", { name: /New game/ })).toBeNull();
    fireEvent.click(btn(/Start over/));
    fireEvent.click(btn("New game with a new QR code"));
    fireEvent.click(btn("Cancel"));
    expect(act).not.toHaveBeenCalled();
    // Someone else becomes the host while it is open.
    f.state.host = "s2";
    redraw();
    expect(screen.queryByRole("button", { name: /Start over|New game|Pause/ })).toBeNull();
    expect(btn("Leave game")).toBeTruthy();
  });

  it("guest: help, their own sounds, who can change the board, and Leave game", () => {
    options("s2");
    expect(cards()).toEqual(["This phone", "Board settings"]);
    expect(btn("Leave game")).toBeTruthy();
  });

  const owing = (cash: number, mortgaged: boolean | null) => {
    const f = started(3);
    Object.assign(f.player("s1"), { cash, debt: { amount: 350, creditor: "s2", for: "rent" } });
    if (mortgaged !== null) f.state.properties[EXAMPLE] = { owner: "s1", level: 0, mortgaged };
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <RentDue pub={f.pub()} priv={f.priv("s1")} act={act} goTo={vi.fn()} />
      </ConfirmProvider>,
    );
    return act;
  };
  it("nothing left to sell or mortgage: a trade or bankruptcy, which asks first", async () => {
    const send = owing(100, true);
    expect(screen.getByText(/nothing left to sell or mortgage/)).toBeTruthy();
    expect(btn("Offer a trade")).toBeTruthy();
    fireEvent.click(btn("Declare bankruptcy"));
    await act(async () => void fireEvent.click(btn("Cancel")));
    expect(send).not.toHaveBeenCalled();
    fireEvent.click(btn("Declare bankruptcy"));
    await act(async () => void fireEvent.click(screen.getAllByRole("button", { name: "Declare bankruptcy" }).at(-1)!));
    expect(send).toHaveBeenCalledWith({ type: "declareBankruptcy", confirmed: true });
  });
  it("something left, or enough cash: no bankruptcy", () => {
    owing(100, false);
    expect(btn("Sell or mortgage")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Declare bankruptcy" })).toBeNull();
    cleanup();
    owing(400, null);
    expect(screen.queryByRole("button", { name: "Declare bankruptcy" })).toBeNull();
  });
});

describe("help follows the host's tutorial language", () => {
  const at = (hostLang: "en" | "tl" | null) => <HelpTopics myTurn={false} hostLang={hostLang} onClose={vi.fn()} goToHand={vi.fn()} />;

  it("uses the host's pick, also when it changes while help is open, and English when nobody picked", () => {
    const { rerender } = render(at(null));
    expect(btn(/^Mortgage/)).toBeTruthy();
    rerender(at("en"));
    expect(btn(/^Mortgage/)).toBeTruthy();
    rerender(at("tl"));
    expect(btn(/^Sangla/)).toBeTruthy();
    expect(localStorage.getItem("mte.helpLang")).toBeNull();
  });

  it("a player's own choice wins over the host's", () => {
    const { rerender } = render(at("en"));
    fireEvent.click(screen.getByRole("radio", { name: "Taglish" }));
    expect(btn(/^Sangla/)).toBeTruthy();
    rerender(at("en"));
    expect(btn(/^Sangla/)).toBeTruthy();
  });
});

describe("Listen (3.1, 3.2)", () => {
  function fakeNarrator() {
    const made: VoiceEl[] = [];
    const paused: string[] = [];
    const narrator = new Narrator({
      makeAudio: () => {
        const el: VoiceEl = { src: "", onended: null, onerror: null, onplaying: null, currentTime: 0, play: () => Promise.resolve(), pause: () => void paused.push(el.src) };
        made.push(el);
        return el;
      },
    });
    return { narrator, made, paused };
  }
  const open = (name: RegExp, manifest: Record<string, unknown> = everyVoice) => {
    const v = fakeNarrator();
    const r = render(<HelpTopics myTurn={false} hostLang="tl" onClose={vi.fn()} goToHand={vi.fn()} makeNarrator={() => v.narrator} manifest={manifest} />);
    fireEvent.click(btn(name));
    return { ...v, ...r };
  };

  it("plays the topic's recordings in order, then offers Listen again", () => {
    vi.useFakeTimers();
    const finish = (i: number) =>
      act(() => {
        made[i]!.onended!();
        vi.advanceTimersByTime(LINE_GAP_MS);
      });
    const { made } = open(/^Presinto/);
    fireEvent.click(btn("Listen"));
    expect(made.map((m) => m.src)).toEqual(["/tutorial/tl/special-3.mp3"]);
    expect(btn("Stop")).toBeTruthy();
    finish(0);
    expect(made[1]!.src).toBe("/tutorial/tl/special-4.mp3");
    finish(1);
    expect(btn("Listen")).toBeTruthy();
    vi.useRealTimers();
  });

  it("stops on Stop, on Back, and when the page goes away or is hidden", () => {
    const a = open(/^Doubles/);
    fireEvent.click(btn("Listen"));
    fireEvent.click(btn("Stop"));
    expect(a.paused).toHaveLength(1);
    fireEvent.click(btn("Listen"));
    fireEvent.click(btn("Back"));
    expect(a.paused).toHaveLength(2);
    cleanup();
    const b = open(/^Doubles/);
    fireEvent.click(btn("Listen"));
    b.unmount();
    expect(b.paused).toHaveLength(1);
    const c = open(/^Doubles/);
    fireEvent.click(btn("Listen"));
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    hidden.mockRestore();
    expect(c.paused).toHaveLength(1);
    expect(btn("Listen")).toBeTruthy();
  });

  it("says so when a recording cannot play, and keeps the text", () => {
    const { made } = open(/^Presinto/);
    fireEvent.click(btn("Listen"));
    act(() => made[0]!.onerror!());
    expect(screen.getByRole("alert").textContent).toContain("Hindi ma-play ang boses");
    expect(screen.getByText("Maka-doubles")).toBeTruthy();
    expect(btn("Listen")).toBeTruthy();
    expect(made).toHaveLength(1);
  });

  it("is not offered when any recording is missing in that language", () => {
    const some = { ...everyVoice };
    delete some["tl/special-4"];
    open(/^Presinto/, some);
    expect(screen.queryByRole("button", { name: "Listen" })).toBeNull();
    expect(hasVoice(topic("presinto"), "en", some)).toBe(true);
  });

  it("every recording the built-in list names is really there", () => {
    for (const t of TOPICS) for (const lang of ["en", "tl"] as const) if (hasVoice(t, lang)) for (const v of t.voice) expect(existsSync(`${__dirname}/../public/tutorial/${lang}/${v}.mp3`), `${lang}/${v}`).toBe(true);
  });
});
