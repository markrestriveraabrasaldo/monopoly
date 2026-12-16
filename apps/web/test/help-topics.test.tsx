import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { apply, liftCost, manilaContent as C, MAX_DETENTION_ATTEMPTS, netWorth, rentFor, transferFee, type Action, type GameState } from "@mte/engine";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { hasVoice, HelpTopics } from "../src/help/HelpTopics";
import { EXAMPLE, TOPICS, type Topic } from "../src/help/topics";
import { Session } from "../src/phone/Session";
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

  it("trade: one of the two must be on turn", () => {
    const s = started(3).state;
    const give = { properties: [], cash: 10, releaseCards: [] };
    const get = { properties: [], cash: 0, releaseCards: [] };
    expect(refused(s, { type: "offer", to: "s3", give, get }, "s2")).toBe("not_your_turn");
    const open = play(s, { type: "offer", to: "s1", give, get }, [1, 2], "s2");
    expect(refused(open, { type: "offer", to: "s2", give, get })).toBe("offer_open");
    // Another player's offer can be open at the same time, and all of them go when the turn ends.
    expect(play(open, { type: "offer", to: "s1", give, get }, [1, 2], "s3").offers).toHaveLength(2);
    expect(words(topic("trade"), "en")).toContain("Different players can have offers open at the same time. The player on turn chooses. Unanswered offers are gone when the turn ends.");
    expect(words(topic("trade"), "tl")).toContain("Isang offer bawat player");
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
  const session = (seat: string, goTo = vi.fn()) => {
    const f = started(2);
    const send = fakeAct();
    const view = () => (
      <ConfirmProvider>
        <Session pub={f.pub()} priv={f.priv(seat)} act={send} roomId="r" transfer={null} requestTransfer={vi.fn()} goTo={goTo} />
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

  it("remembers English on this phone, and falls back to Taglish for anything unknown", () => {
    const open = () => render(<HelpTopics myTurn={false} onClose={vi.fn()} goToHand={vi.fn()} />);
    open();
    expect(screen.getByRole("radio", { name: "Taglish" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "English" }));
    expect(btn(/^Mortgage/)).toBeTruthy();
    cleanup();
    open();
    expect(btn(/^Mortgage/)).toBeTruthy();
    cleanup();
    localStorage.setItem("mte.helpLang", "klingon");
    open();
    expect(btn(/^Sangla/)).toBeTruthy();
  });
});

describe("help follows the host's tutorial language", () => {
  const at = (hostLang: "en" | "tl" | null) => <HelpTopics myTurn={false} hostLang={hostLang} onClose={vi.fn()} goToHand={vi.fn()} />;

  it("uses the host's pick, also when it changes while help is open, and Taglish when nobody picked", () => {
    const { rerender } = render(at(null));
    expect(btn(/^Sangla/)).toBeTruthy();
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
    const r = render(<HelpTopics myTurn={false} onClose={vi.fn()} goToHand={vi.fn()} makeNarrator={() => v.narrator} manifest={manifest} />);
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
