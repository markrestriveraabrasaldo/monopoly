import { manilaContent as C, TIP_IDS, TUTORIAL_CHAPTER_STEPS, TUTORIAL_DEFAULT, type ClientMessage, type GameEvent, type TutorialState } from "@mte/engine";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { captionSpot, lineSelectors, nextStep, TutorialBoard } from "../src/board/Tutorial";
import { sceneFor } from "../src/tutorial/demo";
import { TIP_LATE_MS, tipsFor, useTips } from "../src/board/useTips";
import type { RoomSnapshot } from "../src/lib/net";
import { TutorialBox, TutorialCard } from "../src/phone/TutorialCard";
import { isDucked, setDucked } from "../src/sound/duck";
import { Music, MUSIC_LEVEL } from "../src/sound/music";
import { BufferVoice } from "../src/sound/voice";
import { CHAPTERS, TIPS, allLines } from "../src/tutorial/script";
import { captionMs, LINE_GAP_MS, Narrator, type VoiceEl } from "../src/tutorial/narrator";
import { dice, started, place } from "./fixtures";

afterEach(() => {
  vi.useRealTimers();
  setDucked(false);
});

/** A stand-in for the audio element: the test decides when it plays, ends or fails. */
class FakeVoice implements VoiceEl {
  src = "";
  currentTime = 0;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onplaying: (() => void) | null = null;
  paused = false;
  constructor(private result: "ok" | "blocked" | "fail" = "ok") {}
  play() {
    this.paused = false;
    if (this.result === "blocked") return Promise.reject(Object.assign(new Error("no"), { name: "NotAllowedError" }));
    if (this.result === "fail") return Promise.reject(new Error("bad file"));
    queueMicrotask(() => this.onplaying?.());
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

function voices(...results: ("ok" | "blocked" | "fail")[]) {
  const made: FakeVoice[] = [];
  return { made, make: () => (made.push(new FakeVoice(results[made.length] ?? "ok")), made.at(-1)!) };
}

const playing = (over: Partial<TutorialState> = {}): TutorialState => ({ ...TUTORIAL_DEFAULT, playing: true, ...over });

/** The tour at the line with this id. */
function stepOf(id: string): TutorialState {
  const chapter = CHAPTERS.findIndex((c) => c.steps.some((l) => l.id === id));
  return playing({ chapter, step: CHAPTERS[chapter]!.steps.findIndex((l) => l.id === id) });
}

describe("the script (add-voice-tutorial 2.1)", () => {
  it("has 8 chapters in order with the room's step counts, and the 5 tips", () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual(["goal", "phone", "turn", "property", "special", "money", "trade", "end"]);
    expect(CHAPTERS.map((c) => c.steps.length)).toEqual([...TUTORIAL_CHAPTER_STEPS]);
    expect(TIPS.map((t) => t.id)).toEqual([...TIP_IDS]);
  });

  it("every line has both languages, a unique id, and no emoji", () => {
    const lines = allLines();
    expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
    for (const l of lines) {
      expect(l.en.trim().length, l.id).toBeGreaterThan(10);
      expect(l.tl.trim().length, l.id).toBeGreaterThan(10);
      expect(l.en + l.tl, l.id).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    for (const c of CHAPTERS) expect(c.title.tl.length).toBeGreaterThan(0);
  });

  it("Tagalog keeps the game's own words as they are on screen", () => {
    const words = ["Presinto", "Suerte", "Tsismis", "Kilometer Zero", "Huli Ka!", "Roll dice", "End turn", "Buy", "Hand", "Properties", "Trade", "Options", "Luneta Rest Stop", "Sampaloc", "Pay rent", "Find my token", "Show on board", "Details", "Phone sounds", "I'm out"];
    for (const l of allLines()) for (const w of words) if (l.en.includes(w)) expect(l.tl, `${l.id}: ${w}`).toContain(w);
  });

  it("everything a line lights is on the board at that line, and so is the button it names on the phone", () => {
    for (const l of CHAPTERS.flatMap((c) => c.steps)) {
      const { container, unmount } = render(<TutorialBoard t={stepOf(l.id)} sound={false} onStep={() => {}} />);
      const sels = lineSelectors(l).filter((s) => s !== "[data-landed]" && s !== "[data-card]");
      for (const sel of sels) expect(container.querySelector(sel), `${l.id}: ${sel}`).not.toBeNull();
      if (l.center) expect(container.querySelector("[data-landed], [data-card]"), l.id).not.toBeNull();
      if (l.target.kind === "phone" && l.target.press) expect(container.querySelector("[data-press]")?.textContent, l.id).toContain(l.target.press);
      unmount();
    }
  });

  it("the phone on the board is the game's own, cannot be pressed, and shows whose it is", () => {
    const { container } = render(<TutorialBoard t={stepOf("trade-2")} sound={false} onStep={() => {}} />);
    expect(container.querySelector(".dp-screen")?.hasAttribute("inert")).toBe(true);
    expect(container.querySelector(".dp-screen .phone-top")?.textContent).toContain("Nena");
    expect(container.querySelector('[aria-label="Offer from Lito"]')).not.toBeNull();
  });

  it("the ping line shows the example player's ping, and it stays while the voice explains it", () => {
    vi.useFakeTimers();
    render(<TutorialBoard t={stepOf("turn-5")} sound={false} onStep={() => {}} />);
    act(() => void vi.advanceTimersByTime(4000));
    expect(document.querySelector(".ping-plate")?.textContent).toContain("Lito is here");
    expect(document.querySelector('[data-ping="token"]')).not.toBeNull();
  });

  it("the rent lines show the phone short of the rent, then ready to pay it", () => {
    const { rerender } = render(<TutorialBoard t={stepOf("money-1")} sound={false} onStep={() => {}} />);
    const phone = () => document.querySelector("[data-tutorial-phone]")!;
    expect(phone().textContent).toContain("Still needed₱150");
    expect(phone().querySelector("[data-press]")?.textContent).toBe("Sell or mortgage");
    rerender(<TutorialBoard t={stepOf("money-4")} sound={false} onStep={() => {}} />);
    expect(phone().textContent).toContain("Left after paying₱700");
    expect(phone().textContent).toContain("Pay rent ₱650");
  });

  it("the auction lines show the auction on the TV, then the phone with the bid to beat", () => {
    const { container, rerender } = render(<TutorialBoard t={stepOf("property-5")} sound={false} onStep={() => {}} />);
    expect(screen.getByRole("region", { name: "Auction: Pandacan" }).textContent).toContain("Lito didn't buy it, so anyone can bid.");
    rerender(<TutorialBoard t={stepOf("property-6")} sound={false} onStep={() => {}} />);
    const phone = container.querySelector("[data-tutorial-phone]")!;
    expect(phone.textContent).toContain("Nena has the highest bid. Bid more to win it!");
    expect(phone.querySelector("[data-press]")?.textContent).toBe("+₱100Bid ₱700");
    expect(phone.textContent).toContain("I'm out");
  });

  it("the settings line shows the lobby's settings, and the help line the help button in the language of the tour", () => {
    const { container, rerender } = render(<TutorialBoard t={stepOf("end-4")} sound={false} onStep={() => {}} />);
    const phone = () => container.querySelector("[data-tutorial-phone]")!;
    for (const s of ["Turn timer", "Game time limit", "Auctions"]) expect(phone().textContent).toContain(s);
    expect(phone().querySelector("[data-press]")?.textContent).toContain("When a player doesn't buy a place, everyone can bid for it.");
    for (const lang of ["en", "tl"] as const) {
      rerender(<TutorialBoard t={{ ...stepOf("phone-6"), lang }} sound={false} onStep={() => {}} />);
      const words = lang === "en" ? "How does this work" : "Paano 'to";
      expect(phone().querySelector("[data-press]")?.textContent).toContain(words);
      expect(allLines().find((l) => l.id === "phone-6")![lang]).toContain(words);
    }
  });

  it("works out the next step, across chapters and past the end", () => {
    expect(nextStep(0, 0)).toEqual({ chapter: 0, step: 1 });
    expect(nextStep(0, TUTORIAL_CHAPTER_STEPS[0]! - 1)).toEqual({ chapter: 1, step: 0 });
    expect(nextStep(7, TUTORIAL_CHAPTER_STEPS[7]! - 1)).toEqual({ chapter: 8, step: 0 });
  });
});

describe("the narrator (3.2, 3.3)", () => {
  it("plays the voice file for the line, makes the music quieter, and finishes a breath after it ends", async () => {
    vi.useFakeTimers();
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const done = vi.fn();
    const status = vi.fn();
    n.status(status);
    n.play({ lang: "tl", id: "goal-1", text: "Maligayang pagdating" }, true, done);
    expect(v.made[0]!.src).toBe("/tutorial/tl/goal-1.mp3");
    await Promise.resolve();
    expect(status).toHaveBeenLastCalledWith("voice");
    expect(isDucked()).toBe(true);
    v.made[0]!.onended!();
    // The last words may still be coming out of the TV: nothing may start or stop yet.
    vi.advanceTimersByTime(LINE_GAP_MS - 10);
    expect(done).not.toHaveBeenCalled();
    expect(v.made[0]!.paused).toBe(false);
    expect(isDucked()).toBe(true);
    vi.advanceTimersByTime(10);
    expect(done).toHaveBeenCalledTimes(1);
    expect(isDucked()).toBe(false);
  });

  it("a pause or a tap in the breath after a line does not speak it again", () => {
    vi.useFakeTimers();
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const done = vi.fn();
    n.play({ lang: "en", id: "goal-1", text: "Hello" }, true, done);
    v.made[0]!.onended!();
    n.unlock();
    n.pause();
    vi.advanceTimersByTime(60_000);
    expect(done).not.toHaveBeenCalled();
    n.resume();
    vi.advanceTimersByTime(LINE_GAP_MS);
    expect(done).toHaveBeenCalledTimes(1);
    expect(v.made).toHaveLength(1);
  });

  it("a line plays through the page's own audio, pauses in place, and ends only when its last sample was played", async () => {
    const nodes: { buffer: unknown; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended: (() => void) | null }[] = [];
    const ctx = {
      state: "running",
      currentTime: 10,
      destination: {},
      createGain: () => ({ gain: { setValueAtTime: vi.fn() }, connect: vi.fn() }),
      resume: vi.fn(() => Promise.resolve()),
      decodeAudioData: vi.fn(() => Promise.resolve({ duration: 5 })),
      createBufferSource: () => {
        const node = { buffer: null, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null };
        nodes.push(node);
        return node;
      },
    };
    const get = vi.fn(() => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }));
    vi.stubGlobal("fetch", get);
    try {
      const voice = new BufferVoice(ctx as never);
      voice.src = "/tutorial/en/goal-1.mp3";
      const ended = vi.fn();
      voice.onended = ended;
      await voice.play();
      expect(nodes[0]!.start).toHaveBeenCalledWith(0, 0);
      ctx.currentTime = 12;
      voice.pause();
      nodes[0]!.onended!();
      expect(ended).not.toHaveBeenCalled();
      await voice.play();
      expect(nodes[1]!.start).toHaveBeenCalledWith(0, 2);
      expect(get).toHaveBeenCalledTimes(1);
      nodes[1]!.onended!();
      expect(ended).toHaveBeenCalledTimes(1);

      // Paused while the file was still loading: it must not start by itself.
      const late = new BufferVoice(ctx as never);
      const loading = late.play();
      late.pause();
      await loading;
      expect(nodes).toHaveLength(2);

      get.mockResolvedValueOnce({ ok: false, status: 404 } as never);
      await expect(new BufferVoice(ctx as never).play()).rejects.toThrow("404");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("when the browser holds sound back, the voice says it is blocked instead of waiting for ever", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
    try {
      const voice = new BufferVoice({ state: "suspended", resume: () => new Promise(() => {}) } as never);
      const asked = expect(voice.play()).rejects.toMatchObject({ name: "NotAllowedError" });
      await vi.advanceTimersByTimeAsync(1000);
      await asked;
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("a file that fails: the caption stays for a time based on its length, the board is told, and the music is left alone", async () => {
    vi.useFakeTimers();
    const v = voices("fail");
    const n = new Narrator({ makeAudio: v.make });
    const done = vi.fn();
    const status = vi.fn();
    n.status(status);
    const text = "x".repeat(100);
    n.play({ lang: "en", id: "goal-1", text }, true, done);
    await vi.advanceTimersByTimeAsync(0);
    expect(status).toHaveBeenLastCalledWith("failed");
    expect(isDucked()).toBe(false);
    await vi.advanceTimersByTimeAsync(captionMs(text) - 10);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20);
    expect(done).toHaveBeenCalledTimes(1);
    expect(captionMs("short")).toBe(2500);
  });

  it("an error event from the file also falls back to captions", async () => {
    vi.useFakeTimers();
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const done = vi.fn();
    n.play({ lang: "en", id: "goal-1", text: "Hello there everyone" }, true, done);
    v.made[0]!.onerror!();
    await vi.advanceTimersByTimeAsync(2600);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("pause and resume, for a spoken line and a caption-only line", async () => {
    vi.useFakeTimers();
    const v = voices();
    const n = new Narrator({ makeAudio: v.make, now: () => Date.now() });
    n.play({ lang: "en", id: "goal-1", text: "Hello" }, true, vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    n.pause();
    expect(v.made[0]!.paused).toBe(true);
    expect(isDucked()).toBe(false);
    n.resume();
    expect(v.made[0]!.paused).toBe(false);

    const done = vi.fn();
    n.play({ lang: "en", id: "goal-2", text: "Hello" }, false, done);
    await vi.advanceTimersByTimeAsync(1000);
    n.pause();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(done).not.toHaveBeenCalled();
    n.resume();
    await vi.advanceTimersByTimeAsync(1400);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("with the room's sound off, nothing is spoken and the captions carry the tour", async () => {
    vi.useFakeTimers();
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const status = vi.fn();
    n.status(status);
    const done = vi.fn();
    n.play({ lang: "en", id: "goal-1", text: "Hello" }, false, done);
    expect(v.made).toHaveLength(0);
    expect(status).toHaveBeenLastCalledWith("captions");
    await vi.advanceTimersByTimeAsync(2500);
    expect(done).toHaveBeenCalled();
  });

  it("blocked sound: captions start, and a tap speaks the line from the start", async () => {
    vi.useFakeTimers();
    const v = voices("blocked", "ok");
    const n = new Narrator({ makeAudio: v.make });
    const status = vi.fn();
    n.status(status);
    const done = vi.fn();
    n.play({ lang: "en", id: "goal-1", text: "Hello" }, true, done);
    await vi.advanceTimersByTimeAsync(0);
    expect(status).toHaveBeenLastCalledWith("blocked");
    n.unlock();
    expect(v.made).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).not.toHaveBeenCalled();
    v.made[1]!.onended!();
    await vi.advanceTimersByTimeAsync(LINE_GAP_MS);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("the music gets quieter while the narrator speaks and returns after (game-sound)", () => {
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
    const node = () => ({ connect: vi.fn(), start: vi.fn(), stop: vi.fn(), type: "", frequency: param(), gain: param() });
    const a = { state: "suspended", currentTime: 0, destination: {}, createGain: vi.fn(node), createOscillator: vi.fn(node) };
    const m = new Music(() => a as never, { set: (() => 1) as never, clear: vi.fn() as never });
    m.set(true);
    const ramp = (a.createGain.mock.results[0]!.value as ReturnType<typeof node>).gain.exponentialRampToValueAtTime;
    expect(ramp).toHaveBeenLastCalledWith(MUSIC_LEVEL, expect.any(Number));
    setDucked(true);
    expect(ramp.mock.lastCall![0]).toBeLessThan(MUSIC_LEVEL);
    setDucked(false);
    expect(ramp).toHaveBeenLastCalledWith(MUSIC_LEVEL, expect.any(Number));
  });
});

describe("the tutorial on the board (3.1, 3.2, 3.5)", () => {
  it("lights the target, dims the rest, and shows the caption of the line being spoken", () => {
    render(<TutorialBoard t={playing({ chapter: 4, step: 3 })} sound={false} onStep={() => {}} />);
    expect(document.querySelector(".tutorial-caption")!.textContent).toContain("How do you get out of Presinto?");
    expect(screen.getByText(/Chapter 5 \/ 8: Special squares/)).toBeTruthy();
    expect(document.querySelector("[data-tutorial] mask rect[fill='black']")).not.toBeNull();
    expect(document.querySelectorAll("[data-lit]").length).toBe(1);
  });

  it("in Tagalog the caption is the Tagalog line", () => {
    render(<TutorialBoard t={playing({ chapter: 4, step: 3, lang: "tl" })} sound={false} onStep={() => {}} />);
    expect(document.querySelector(".tutorial-caption")!.textContent).toContain("Paano lumabas sa Presinto?");
    expect(screen.getByText(/Part 5 \/ 8/)).toBeTruthy();
  });

  it("the phone chapter draws the phone on the board with the named tab lit", () => {
    const { container } = render(<TutorialBoard t={playing({ chapter: 1, step: 3 })} sound={false} onStep={() => {}} />);
    const lit = container.querySelector("[data-tutorial-phone] .dp-tab.lit");
    expect(lit?.textContent).toBe("Trade");
    expect(lit?.getAttribute("data-tab")).toBe("trade");
  });

  it("uses made-up players, never the room's", () => {
    render(<TutorialBoard t={playing()} sound={false} onStep={() => {}} />);
    const names = [...document.querySelectorAll(".pname")].map((e) => e.textContent);
    expect(names.sort()).toEqual(["Lito", "Nena"]);
  });

  it("when a line ends the board asks the room for the next step; paused, it waits", async () => {
    vi.useFakeTimers();
    const onStep = vi.fn();
    const n = new Narrator();
    const { rerender } = render(<TutorialBoard t={playing({ chapter: 0, step: 2 })} sound={false} onStep={onStep} narrator={n} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(20_000)));
    expect(onStep).toHaveBeenCalledWith({ chapter: 1, step: 0 });
    onStep.mockClear();
    rerender(<TutorialBoard t={playing({ chapter: 1, step: 0, paused: true })} sound={false} onStep={onStep} narrator={n} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(60_000)));
    expect(onStep).not.toHaveBeenCalled();
    expect(screen.getByText(/The tutorial is paused/)).toBeTruthy();
    rerender(<TutorialBoard t={playing({ chapter: 1, step: 0 })} sound={false} onStep={onStep} narrator={n} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(20_000)));
    expect(onStep).toHaveBeenCalledWith({ chapter: 1, step: 1 });
  });

  it("a voice that cannot load: the board says so and carries on with captions", async () => {
    vi.useFakeTimers();
    const v = voices("fail");
    const onStep = vi.fn();
    render(<TutorialBoard t={playing()} sound onStep={onStep} narrator={new Narrator({ makeAudio: v.make })} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)));
    expect(screen.getByText("The voice could not load, so the tutorial shows captions only.")).toBeTruthy();
    await act(async () => void (await vi.advanceTimersByTimeAsync(20_000)));
    expect(onStep).toHaveBeenCalledWith({ chapter: 0, step: 1 });
  });

  it("blocked sound asks for a tap; a tap speaks the current line; a refresh resumes at the room's step", async () => {
    vi.useFakeTimers();
    const v = voices("blocked", "ok");
    const unlockSound = vi.fn();
    render(<TutorialBoard t={playing({ chapter: 3, step: 1 })} sound onStep={() => {}} onUnlockSound={unlockSound} narrator={new Narrator({ makeAudio: v.make })} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)));
    const tap = screen.getByRole("button", { name: "Tap the board to turn on sound" });
    expect(document.querySelector(".tutorial-caption")!.textContent).toContain("Once it's yours");
    fireEvent.pointerDown(window);
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)));
    expect(unlockSound).toHaveBeenCalled();
    expect(v.made[1]!.src).toBe("/tutorial/en/property-2.mp3");
    expect(tap.isConnected).toBe(false);
  });

  it("changing the language restarts the line in the new language", async () => {
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const { rerender } = render(<TutorialBoard t={playing({ chapter: 2, step: 0 })} sound onStep={() => {}} narrator={n} />);
    rerender(<TutorialBoard t={playing({ chapter: 2, step: 0, lang: "tl" })} sound onStep={() => {}} narrator={n} />);
    expect(v.made.map((x) => x.src)).toEqual(["/tutorial/en/turn-1.mp3", "/tutorial/tl/turn-1.mp3"]);
    expect(v.made[0]!.paused).toBe(true);
  });
});

describe("first-time tips (3.4)", () => {
  const snap = (f: ReturnType<typeof started>, fresh = false): RoomSnapshot => ({ public: f.pub(), private: null, events: f.events, receivedAt: 0, fresh });

  it("works out which tips events call for", () => {
    const ev = (e: GameEvent) => [e];
    const f = started(2);
    const pub = f.pub();
    expect(tipsFor(ev({ type: "rolled", player: "s1", dice: [3, 3] }), pub, pub)).toEqual(["doubles"]);
    expect(tipsFor(ev({ type: "rolled", player: "s1", dice: [3, 4] }), pub, pub)).toEqual([]);
    expect(tipsFor(ev({ type: "detained", player: "s1", reason: "square" }), pub, pub)).toEqual(["presinto"]);
    expect(tipsFor(ev({ type: "inDebt", player: "s1", creditor: "bank", amount: 5 } as GameEvent), pub, pub)).toEqual(["debt"]);
    expect(tipsFor(ev({ type: "offerOpened", from: "s1", to: "s2" }), pub, pub)).toEqual(["offer"]);
    const before = f.pub();
    f.state.properties[place("Tondo")] = { owner: "s1", level: 0, mortgaged: false };
    f.state.properties[place("Paco")] = { owner: "s1", level: 0, mortgaged: false };
    f.state.properties[place("Pandacan")] = { owner: "s1", level: 0, mortgaged: false };
    expect(tipsFor(ev({ type: "bought", player: "s1", square: place("Pandacan"), price: 800 }), before, f.pub())).toEqual(["build"]);
  });

  it("first doubles plays the tip and tells the room; second doubles plays none", async () => {
    vi.useFakeTimers();
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const onPlayed = vi.fn();
    const f = started(2);
    const t = { ...TUTORIAL_DEFAULT };
    const { result, rerender } = renderHook(({ s }) => useTips(s, t, true, onPlayed, n), { initialProps: { s: snap(f, true) } });
    f.do("s1", { type: "roll" }, dice(2, 2));
    rerender({ s: snap(f) });
    expect(result.current?.id).toBe("doubles");
    expect(onPlayed).toHaveBeenCalledWith("doubles");
    expect(v.made[0]!.src).toBe("/tutorial/en/doubles.mp3");
    act(() => {
      v.made[0]!.onended!();
      vi.advanceTimersByTime(LINE_GAP_MS);
    });
    expect(result.current).toBeNull();
    f.events = [{ type: "rolled", player: "s1", dice: [4, 4] }];
    rerender({ s: snap(f) });
    expect(result.current).toBeNull();
    expect(onPlayed).toHaveBeenCalledTimes(1);
  });

  it("tips off: no tip plays", () => {
    const n = new Narrator({ makeAudio: voices().make });
    const onPlayed = vi.fn();
    const f = started(2);
    const t = { ...TUTORIAL_DEFAULT, tips: false };
    const { result, rerender } = renderHook(({ s }) => useTips(s, t, true, onPlayed, n), { initialProps: { s: snap(f, true) } });
    f.do("s1", { type: "roll" }, dice(2, 2));
    rerender({ s: snap(f) });
    expect(result.current).toBeNull();
    expect(onPlayed).not.toHaveBeenCalled();
  });

  it("a tip the room already played (after a refresh) does not play again", () => {
    const n = new Narrator({ makeAudio: voices().make });
    const f = started(2);
    const t = { ...TUTORIAL_DEFAULT, tipsPlayed: ["doubles" as const] };
    const { result, rerender } = renderHook(({ s }) => useTips(s, t, true, vi.fn(), n), { initialProps: { s: snap(f, true) } });
    f.do("s1", { type: "roll" }, dice(2, 2));
    rerender({ s: snap(f) });
    expect(result.current).toBeNull();
  });

  it("the trade tip stops once no offer is open, at once and not only when the board catches up; other tips go on", () => {
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const f = started(3);
    const none = { properties: [], cash: 0, releaseCards: [] };
    const t = { ...TUTORIAL_DEFAULT };
    const { result, rerender } = renderHook(({ s, latest }) => useTips(s, t, true, vi.fn(), n, undefined, latest), { initialProps: { s: snap(f, true), latest: f.pub() } });
    f.do("s1", { type: "offer", to: "s2", give: { ...none, cash: 100 }, get: none });
    f.do("s1", { type: "offer", to: "s3", give: { ...none, cash: 100 }, get: none });
    const told = snap(f);
    rerender({ s: told, latest: f.pub() });
    expect(result.current?.id).toBe("offer");
    f.do("s2", { type: "declineOffer", offer: 1 });
    rerender({ s: told, latest: f.pub() });
    expect(result.current?.id).toBe("offer");
    f.do("s3", { type: "acceptOffer", offer: 2, confirmed: true });
    rerender({ s: told, latest: f.pub() });
    expect(result.current).toBeNull();
    expect(v.made[0]!.paused).toBe(true);
    f.do("s1", { type: "roll" }, dice(2, 2));
    rerender({ s: snap(f), latest: f.pub() });
    expect(result.current?.id).toBe("doubles");
  });

  it("two tips at once: the second waits for the first, and is dropped if more than 10 seconds late", () => {
    vi.useFakeTimers();
    let clock = 0;
    const v = voices();
    const n = new Narrator({ makeAudio: v.make });
    const onPlayed = vi.fn();
    const f = started(2);
    const t = { ...TUTORIAL_DEFAULT };
    const { result, rerender } = renderHook(({ s }) => useTips(s, t, true, onPlayed, n, () => clock), { initialProps: { s: snap(f, true) } });
    f.events = [
      { type: "rolled", player: "s1", dice: [2, 2] },
      { type: "offerOpened", from: "s2", to: "s1" },
    ];
    f.state.offers = [{ id: 1, from: "s2", to: "s1", give: { properties: [], cash: 100, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] }, turnsLeft: 2, mortgaged: [] }];
    rerender({ s: snap(f) });
    expect(result.current?.id).toBe("doubles");
    clock = 3000;
    act(() => {
      v.made[0]!.onended!();
      vi.advanceTimersByTime(LINE_GAP_MS);
    });
    expect(result.current?.id).toBe("offer");
    act(() => {
      v.made[1]!.onended!();
      vi.advanceTimersByTime(LINE_GAP_MS);
    });

    f.events = [
      { type: "detained", player: "s1", reason: "square" },
      { type: "inDebt", player: "s1", creditor: "bank", amount: 50 } as GameEvent,
    ];
    rerender({ s: snap(f) });
    expect(result.current?.id).toBe("presinto");
    clock += TIP_LATE_MS + 1;
    act(() => {
      v.made[2]!.onended!();
      vi.advanceTimersByTime(LINE_GAP_MS);
    });
    expect(result.current).toBeNull();
    expect(onPlayed.mock.calls.map((c) => c[0])).toEqual(["doubles", "offer", "presinto"]);
  });
});

describe("phones (4.1, 4.2)", () => {
  it("says a press made while the phone reconnects is sent when it's back", () => {
    const send = vi.fn<(m: ClientMessage) => void>();
    const { rerender } = render(<TutorialBox t={playing({ chapter: 2 })} send={send} />);
    expect(screen.queryByText(/connecting again/)).toBeNull();
    rerender(<TutorialBox t={playing({ chapter: 2 })} send={send} offline />);
    expect(screen.getByText("Your phone is connecting again. What you press now is sent when it's back.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next chapter" }));
    expect(send).toHaveBeenLastCalledWith({ t: "tutorial", cmd: "next" });
    cleanup();
  });


  it("the host sees the controls and taps send the right messages", () => {
    const send = vi.fn<(m: ClientMessage) => void>();
    const { rerender } = render(<TutorialBox t={TUTORIAL_DEFAULT} send={send} />);
    expect(screen.getByText("New players?")).toBeTruthy();
    // Play asks for the language first. Nothing is sent until one is picked, and Cancel goes back.
    fireEvent.click(screen.getByRole("button", { name: "Play tutorial" }));
    expect(screen.getByText("Which language should the tutorial use?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(send).not.toHaveBeenCalled();
    for (const [name, lang] of [["English", "en"], ["Taglish", "tl"]] as const) {
      send.mockClear();
      fireEvent.click(screen.getByRole("button", { name: "Play tutorial" }));
      fireEvent.click(screen.getByRole("button", { name }));
      expect(send.mock.calls.map((c) => c[0])).toEqual([{ t: "tutorialLang", lang }, { t: "tutorial", cmd: "start" }]);
    }
    rerender(<TutorialBox t={playing({ chapter: 2 })} send={send} />);
    expect(screen.getByText("Now playing chapter 3 of 8: Your turn")).toBeTruthy();
    for (const [name, cmd] of [
      ["Pause", "pause"],
      ["Next chapter", "next"],
      ["Previous chapter", "prev"],
      ["Stop", "stop"],
    ] as const) {
      fireEvent.click(screen.getByRole("button", { name }));
      expect(send).toHaveBeenLastCalledWith({ t: "tutorial", cmd });
    }
    rerender(<TutorialBox t={playing({ chapter: 2, paused: true })} send={send} />);
    expect(screen.getByText("Paused at chapter 3 of 8: Your turn")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(send).toHaveBeenLastCalledWith({ t: "tutorial", cmd: "resume" });
    // After the tour the offer is back, not the language question.
    rerender(<TutorialBox t={TUTORIAL_DEFAULT} send={send} />);
    expect(screen.getByText("New players?")).toBeTruthy();
    rerender(<TutorialCard t={TUTORIAL_DEFAULT} isHost send={send} />);
    expect(screen.getByRole("heading", { name: "Tutorial settings" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Language"), { target: { value: "tl" } });
    expect(send).toHaveBeenLastCalledWith({ t: "tutorialLang", lang: "tl" });
    fireEvent.click(screen.getByLabelText("Short tips during the game"));
    expect(send).toHaveBeenLastCalledWith({ t: "tutorialTips", on: false });
  });

  it("other players see the chapter and that the host controls it, with no buttons", () => {
    render(<TutorialCard t={playing({ chapter: 4 })} isHost={false} send={vi.fn()} />);
    expect(screen.getByText("Now playing chapter 5 of 8: Special squares")).toBeTruthy();
    expect(screen.getByText("The host controls the tutorial.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("in the phone chapter the phone lights the tab the narrator is on, and follows the step (a reconnect shows the current one)", () => {
    const { rerender } = render(<TutorialCard t={playing({ chapter: 1, step: 1 })} isHost={false} send={vi.fn()} />);
    const lit = () => document.querySelector(".tutorial-tab.lit")?.textContent;
    expect(lit()).toBe("Hand");
    rerender(<TutorialCard t={playing({ chapter: 1, step: 2 })} isHost={false} send={vi.fn()} />);
    expect(lit()).toBe("Properties");
    rerender(<TutorialCard t={playing({ chapter: 2, step: 0 })} isHost={false} send={vi.fn()} />);
    expect(document.querySelector(".tutorial-tabs")).toBeNull();
  });
});

describe("where the caption sits", () => {
  const screen = { w: 1920, h: 1080 };
  const caption = { w: 1500, h: 200 };
  it("stays at the bottom unless it would cover the lit square, then moves away from it", () => {
    expect(captionSpot([{ x: 1700, y: 20, w: 200, h: 60 }], caption, screen)).toBe("bottom");
    expect(captionSpot([{ x: 250, y: 930, w: 100, h: 140 }], caption, screen)).toBe("middle");
    // Two squares, one on the bottom row and one on the top row.
    expect(captionSpot([{ x: 250, y: 930, w: 100, h: 140 }, { x: 250, y: 20, w: 100, h: 140 }], caption, screen)).toBe("middle");
    expect(captionSpot([], caption, screen)).toBe("bottom");
  });
});

describe("the example board matches what the line says", () => {
  it("the trade lines show an offer to the player whose turn it is, as the rule says", () => {
    for (const id of ["trade-1", "trade-2"]) expect(sceneFor(id).pub.turn?.player, id).toBe("d2");
    expect(sceneFor("trade-1").priv.seat).toBe("d1");
    expect(sceneFor("trade-2").priv.seat).toBe("d2");
    expect(sceneFor("trade-2").priv.offers).toMatchObject([{ from: "d1", to: "d2" }]);
  });

  it("every line that lights squares lights the places it talks about", () => {
    const lit: Record<string, string[]> = {
      "turn-3": ["Kilometer Zero"],
      "property-1": ["Sampaloc"],
      "property-2": ["Sampaloc"],
      "property-3": ["Sampaloc", "Santa Mesa", "Quiapo"],
      "property-4": ["LRT-1 Carriedo", "Kuryente Co-op"],
      "special-1": ["Tsismis", "Suerte"],
      "special-2": ["Barangay Clearance Fee", "Traffic Fine"],
      "special-3": ["Huli Ka!"],
      "special-4": ["Presinto"],
      "special-5": ["Luneta Rest Stop"],
      "trade-3": ["Ermita"],
      presinto: ["Presinto"],
    };
    const seen = allLines().flatMap((l): { id: string; squares: readonly number[] }[] => {
      if (l.target.kind === "square") return [{ id: l.id, squares: [l.target.index] }];
      return l.target.kind === "squares" ? [{ id: l.id, squares: l.target.indexes }] : [];
    });
    expect(Object.fromEntries(seen.map(({ id, squares }) => [id, squares.map((i) => C.squares[i]!.name)]))).toEqual(lit);
  });


  const owner = (id: string) => sceneFor(id).pub.properties[place("Sampaloc")]?.owner ?? null;
  it("shows Sampaloc for sale while the tour explains buying, then Lito's with Nena paying its rent", () => {
    expect(owner("property-1")).toBeNull();
    expect(sceneFor("property-1").pub.turn?.pendingBuy).toBe(place("Sampaloc"));
    expect(owner("property-2")).toBe("d1");
    expect(sceneFor("property-2").shown.payment).toMatchObject({ from: "d2", to: "d1", amount: 70 });
  });
  it("shows who goes first, doubles, and a bankrupt player when the line is about them", () => {
    expect(sceneFor("turn-1").pub.players.every((p) => p.position === 0)).toBe(true);
    expect(sceneFor("turn-2").pub.turn?.lastDice).toEqual([4, 4]);
    expect(sceneFor("money-3").pub.players.find((p) => p.id === "d1")?.outReason).toBe("bankrupt");
  });
  it("the history box tells what is on screen, ending with the latest thing that happened", () => {
    const top = (id: string) => sceneFor(id).history[0];
    expect(top("goal-1")).toBe("Lito's turn");
    expect(sceneFor("turn-1").history).toEqual(["Lito's turn", "Nena rolled 3 and 2 for the first turn", "Lito rolled 5 and 4 for the first turn"]);
    expect(top("turn-2")).toBe("Lito rolled 4 and 4 (doubles!)");
    expect(top("property-2")).toBe("Nena paid ₱70 rent to Lito for Sampaloc");
    expect(top("special-3")).toBe("Lito went to Presinto");
    expect(top("money-1")).toContain("Lito owes ₱650 to Nena");
    expect(sceneFor("money-3").history).toContain("Lito went bankrupt owing Nena");
    expect(top("trade-2")).toBe("Lito made an offer to Nena");
    // Whoever's turn the board shows is the last turn the history started.
    for (const l of allLines()) {
      const { pub, history } = sceneFor(l.id);
      const who = pub.players.find((p) => p.id === pub.turn!.player)!.nickname;
      expect(history.find((h) => h.endsWith("'s turn")), l.id).toBe(`${who}'s turn`);
    }
  });
  it("the End turn line lights the sign saying whose turn it is as well as the history", () => {
    const line = allLines().find((l) => l.id === "turn-4")!;
    expect(lineSelectors(line)).toEqual(["[data-turn-banner]", '[aria-label="Game history"]']);
  });
  it("an unknown or finished line still gives a complete example game", () => {
    expect(sceneFor(null).pub.players).toHaveLength(2);
    expect(sceneFor("no-such-line").pub.phase).toBe("playing");
  });
});
