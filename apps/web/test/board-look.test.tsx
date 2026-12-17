import { manilaContent as C } from "@mte/engine";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fromPublic } from "../src/anim/plan";
import { TokenArt } from "../src/art";
import { Board, SignFace, TokenLayer } from "../src/board/Board";
import { BoardControls, CenterPanel } from "../src/board/BoardApp";
import { PlayerList } from "../src/board/PlayerList";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Session } from "../src/phone/Session";
import { fakeAct, Fixture, started, place } from "./fixtures";

const sq = (i: number) => document.querySelector(`[data-square="${i}"]`) as HTMLElement;

/** Eight players with the longest allowed nicknames. */
function eight(): Fixture {
  const f = new Fixture();
  C.tokens.forEach((t, i) => f.do(null, { type: "join", seat: `s${i + 1}`, nickname: `Barkada Racer ${String(i + 1).padStart(2, "0")}`, token: t.id }));
  return f.do("s1", { type: "start" });
}

describe("signs (board-presentation 2.1)", () => {
  it.each([
    [place("Sampaloc"), "district"],
    [6, "transit"],
    [place("Kuryente Co-op"), "utility"],
    [5, "tax"],
    [2, "card"],
    [0, "corner"],
  ])("square %i (%s) gets a sign with its name and, apart from districts, a picture", (i, _kind) => {
    const square = C.squares[i]!;
    const { container } = render(<SignFace square={square} />);
    expect(container.textContent).toContain(square.name);
    expect(container.querySelector(".sign-bg")).toBeTruthy();
    expect(!!container.querySelector("svg")).toBe(square.kind !== "district");
  });

  it("an unknown kind of square still shows its name on a plain sign", () => {
    const { container } = render(<SignFace square={{ index: 99, name: "Mystery Lane", kind: "mystery" }} />);
    expect(container.textContent).toContain("Mystery Lane");
    expect(container.querySelector(".sign-face.plain")).toBeTruthy();
  });

  it("sign edges stay crisp on a big screen: no pixel filters on the board", () => {
    const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
    expect(css).not.toMatch(/filter:\s*url\(/);
  });
});

describe("board squares (3.1)", () => {
  it("special squares are painted in their own colour and say what they do", () => {
    render(<Board pub={started(3).pub()} />);
    expect(sq(place("LRT-1 Carriedo")).className).toContain("transit");
    expect(sq(0).textContent).toContain("Collect ₱2,000");
    expect(sq(place("Presinto")).textContent).toContain("Just visiting");
    expect(sq(place("Huli Ka!")).textContent).toContain("Go to Presinto");
    expect(sq(place("Tsismis")).className).toContain("deck-tsismis");
  });

  it("an unowned district shows its price and no owner", () => {
    render(<Board pub={started(3).pub()} />);
    expect(sq(place("Sampaloc")).textContent).toContain("₱1,000");
    expect(sq(place("Sampaloc")).querySelector(".owner")).toBeNull();
    expect(sq(place("Sampaloc")).getAttribute("aria-label")).toBe("Sampaloc");
  });

  it("an owned district with 2 houses shows the owner badge and houses, and no price", () => {
    const f = started(3);
    f.state.properties[place("Sampaloc")] = { owner: "s2", level: 2, mortgaged: false };
    render(<Board pub={f.pub()} />);
    expect(sq(place("Sampaloc")).querySelector(".owner")!.getAttribute("data-owner")).toBe("s2");
    expect(sq(place("Sampaloc")).querySelectorAll(".band .house")).toHaveLength(2);
    expect(sq(place("Sampaloc")).querySelector("[data-rent]")!.textContent).toBe("Rent ₱980");
    expect(sq(place("Sampaloc")).querySelector(".sq-price")).toBeNull();
  });

  it("a tower replaces the houses", () => {
    const f = started(3);
    f.state.properties[place("Sampaloc")] = { owner: "s2", level: 5, mortgaged: false };
    render(<Board pub={f.pub()} />);
    expect(sq(place("Sampaloc")).querySelectorAll(".house")).toHaveLength(1);
    expect(sq(place("Sampaloc")).querySelector('[aria-label="tower"] .tower')).toBeTruthy();
  });

  it("a place makes room only while a vehicle stands on it", () => {
    const f = started(2);
    for (const p of f.state.players) p.position = place("Sampaloc");
    render(<Board pub={f.pub()} />);
    expect([...document.querySelectorAll(".square.occupied")].map((e) => e.getAttribute("data-square"))).toEqual([String(place("Sampaloc"))]);
  });

  it("a mortgaged property looks faded and keeps its owner badge", () => {
    const f = started(3);
    f.state.properties[place("Santa Mesa")] = { owner: "s2", level: 0, mortgaged: true };
    render(<Board pub={f.pub()} />);
    expect(sq(place("Santa Mesa")).className).toContain("mortgaged");
    expect(sq(place("Santa Mesa")).querySelector(".owner")).toBeTruthy();
    expect(sq(place("Santa Mesa")).querySelector(".mortgage-mark")).toBeTruthy();
  });

  it("a property returned to the bank shows its price again", () => {
    const f = started(3);
    f.state.properties[place("Sampaloc")] = { owner: "s2", level: 0, mortgaged: false };
    const { rerender } = render(<Board pub={f.pub()} />);
    expect(sq(place("Sampaloc")).textContent).not.toContain("₱1,000");
    f.state.properties[place("Sampaloc")] = { owner: null, level: 0, mortgaged: false };
    rerender(<Board pub={f.pub()} />);
    expect(sq(place("Sampaloc")).textContent).toContain("₱1,000");
    expect(sq(place("Sampaloc")).querySelector(".owner")).toBeNull();
    expect(sq(place("Sampaloc")).querySelector("[data-rent]")).toBeNull();
  });

  it("names stay upright: no square name is rotated", () => {
    const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
    expect(css).not.toMatch(/\.sq-name[^{]*\{[^}]*(rotate|writing-mode)/);
  });
});

describe("tokens (3.2)", () => {
  it("one token sits on its square", () => {
    render(<TokenLayer pub={started(3).pub()} />);
    const tokens = document.querySelectorAll("[data-token]");
    expect(tokens).toHaveLength(3);
    for (const t of tokens) expect(t.getAttribute("data-at")).toBe("0");
  });

  it("8 tokens on one square are all drawn, each in its own place", () => {
    const pub = eight().pub();
    render(<TokenLayer pub={pub} />);
    const tokens = [...document.querySelectorAll<HTMLElement>("[data-token]")];
    expect(tokens).toHaveLength(8);
    const spots = new Set(tokens.map((t) => `${t.style.left},${t.style.top}`));
    expect(spots.size).toBe(8);
    const ids = new Set(tokens.map((t) => t.getAttribute("data-token")));
    expect(ids.size).toBe(8);
  });

  it("a detained token looks different from one just visiting", () => {
    const f = started(3);
    f.player("s2").position = place("Presinto");
    f.player("s3").position = place("Presinto");
    f.player("s3").detention = 0;
    render(<TokenLayer pub={f.pub()} />);
    const visiting = document.querySelector('[data-token="s2"]')!;
    const detained = document.querySelector('[data-token="s3"]')!;
    expect(visiting.querySelector(".bars")).toBeNull();
    expect(detained.querySelector(".bars")).toBeTruthy();
    expect(detained.className).toContain("detained");
    expect(detained.querySelector("svg")!.getAttribute("aria-label")).toContain("detained");
  });

  it("a player who is out has no token", () => {
    const f = started(3).do("s3", { type: "leave", confirmed: true });
    render(<TokenLayer pub={f.pub()} />);
    expect(document.querySelector('[data-token="s3"]')).toBeNull();
    expect(document.querySelectorAll("[data-token]")).toHaveLength(2);
  });

  it("draws every token in the game in its own colour", () => {
    for (const t of C.tokens) {
      const { container, unmount } = render(<TokenArt id={t.id} color={t.color} />);
      expect(container.querySelector("svg")!.innerHTML).toContain(t.color);
      unmount();
    }
  });
});

describe("centre stage (3.3)", () => {
  it("before the first roll there is no dice total and no landed square", () => {
    render(<CenterPanel pub={started(3).pub()} />);
    expect(screen.queryByLabelText("Dice total")).toBeNull();
    expect(document.querySelector("[data-landed]")).toBeNull();
    expect(document.querySelector("[data-turn-banner]")!.textContent!.trim()).toBe("Ana's turn");
    expect(screen.getByRole("heading", { name: C.title })).toBeTruthy();
  });

  it("a landing on an owned district shows its sign, landmark, owner and the rent paid", () => {
    const f = started(3);
    f.state.properties[place("Sampaloc")] = { owner: "s2", level: 0, mortgaged: false };
    f.rollTo("s1", "Sampaloc");
    const rent = f.events.find((e) => e.type === "rentPaid")!;
    expect(rent).toBeTruthy();
    const pub = f.pub();
    const shown = { ...fromPublic(pub), landed: place("Sampaloc"), payment: { from: "s1", to: "s2", amount: (rent as { amount: number }).amount } };
    render(<CenterPanel pub={pub} shown={shown} latest="Ana paid ₱70 rent to Ben for Sampaloc" />);
    const landed = document.querySelector("[data-landed]") as HTMLElement;
    expect(landed.getAttribute("aria-label")).toBe("Landed on Sampaloc");
    expect(landed.querySelector("svg.landmark")).toBeTruthy();
    const amount = (rent as { amount: number }).amount;
    expect(within(landed).getByText("Ben's")).toBeTruthy();
    expect(landed.querySelector(".landed-amount")!.textContent).toBe(`Rent ₱${amount}`);
    expect(document.querySelector("[data-payment]")!.textContent).toBe(`Ana pays Ben ₱${amount}`);
    expect(screen.getByLabelText("Dice total").textContent).toBe("7");
  });

  it("shows a drawn card", () => {
    const pub = started(3).pub();
    const shown = { ...fromPublic(pub), card: { deck: "suerte" as const, text: "A test card." } };
    render(<CenterPanel pub={pub} shown={shown} />);
    expect(document.querySelector("[data-card]")!.textContent).toContain("A test card.");
  });
});

describe("placards (3.4)", () => {
  it("4 players, with the current one highlighted", () => {
    const f = started(4);
    render(<PlayerList pub={f.pub()} />);
    const cards = document.querySelectorAll("[data-placard]");
    expect(cards).toHaveLength(4);
    expect(document.querySelector('[data-placard="s1"]')!.className).toContain("current");
    expect(document.querySelectorAll(".placard.current")).toHaveLength(1);
    expect(screen.getAllByText("No signs")).toHaveLength(4);
  });

  it("8 players with 16-character nicknames each get a placard with the full name", () => {
    render(<PlayerList pub={eight().pub()} />);
    const names = [...document.querySelectorAll(".pname")].map((n) => n.textContent);
    expect(names).toHaveLength(8);
    for (const n of names) expect(n).toMatch(/^Barkada Racer \d{2}$/);
    expect(names[0]!.length).toBe(16);
  });

  it("counts properties and shows sets, never cash, while the game is on", () => {
    const f = started(3);
    f.state.properties[place("Sampaloc")] = { owner: "s2", level: 0, mortgaged: false };
    f.state.properties[place("Santa Mesa")] = { owner: "s2", level: 0, mortgaged: false };
    f.player("s2").cash = 4321;
    render(<PlayerList pub={f.pub()} />);
    const ben = document.querySelector('[data-placard="s2"]')!;
    expect(ben.textContent).toContain("2 signs");
    expect(ben.querySelector(".set-dot")).toBeTruthy();
    const all = screen.getByLabelText("Players").textContent ?? "";
    expect(all).not.toContain("₱");
    expect(all).not.toMatch(/4,?321|15,?000/);
  });

  it("final cash and net worth appear only once the game has ended", () => {
    const f = started(2);
    const { unmount } = render(<PlayerList pub={f.pub()} />);
    expect(screen.queryByText(/Worth/)).toBeNull();
    unmount();
    f.do("s2", { type: "leave", confirmed: true });
    render(<PlayerList pub={f.pub()} />);
    expect(document.querySelector('[data-placard="s1"]')!.textContent).toMatch(/Cash ₱[\d,]+ · Worth ₱[\d,]+/);
  });

  it("the current player's glow stops while the game is paused", () => {
    const css = readFileSync(join(__dirname, "../src/styles.css"), "utf8");
    expect(css).toMatch(/\.paused \.placard\.current::before\s*\{\s*animation:\s*none/);
  });
});

describe("sound controls (game-sound 7.5, 7.6)", () => {
  const controls = (over: Partial<Parameters<typeof BoardControls>[0]> = {}) => {
    const props = { sound: 5, onSound: vi.fn(), level: "full" as const, onLevel: vi.fn(), soundBlocked: false, onUnlock: vi.fn(), ...over };
    render(<BoardControls {...props} />);
    // Everything but the sound prompt lives behind the Settings button.
    if (screen.queryByRole("button", { name: "Settings" })) fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    return props;
  };

  it("the board shows how loud the game and the music are, and changes each by itself", () => {
    const onMusic = vi.fn();
    const p = controls({ music: 3, onMusic });
    const sounds = within(screen.getByRole("group", { name: "Game sounds volume" }));
    expect(sounds.getByText("5")).toBeTruthy();
    // Quick presses each count, before the room has answered.
    fireEvent.click(sounds.getByRole("button", { name: /louder/ }));
    fireEvent.click(sounds.getByRole("button", { name: /louder/ }));
    expect(p.onSound).toHaveBeenNthCalledWith(1, 6);
    expect(p.onSound).toHaveBeenNthCalledWith(2, 7);
    expect(sounds.getByText("7")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Music volume: quieter" }));
    expect(onMusic).toHaveBeenCalledWith(2);
    expect(p.onSound).toHaveBeenCalledTimes(2);
  });

  it("says Off at the bottom, and goes no further than off and ten", () => {
    const onMusic = vi.fn();
    const p = controls({ sound: 0, music: 10, onMusic });
    expect(within(screen.getByRole("group", { name: "Game sounds volume" })).getByText("Off")).toBeTruthy();
    const less = screen.getByRole("button", { name: "Game sounds volume: quieter" });
    expect(less.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(less);
    fireEvent.click(screen.getByRole("button", { name: "Music volume: louder" }));
    expect(p.onSound).not.toHaveBeenCalled();
    expect(onMusic).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Game sounds volume: louder" }));
    expect(p.onSound).toHaveBeenCalledWith(1);
  });

  it("asks for a tap when the browser blocks sound", () => {
    const p = controls({ soundBlocked: true });
    fireEvent.click(screen.getByRole("button", { name: "Tap for sound" }));
    expect(p.onUnlock).toHaveBeenCalled();
  });

  it("keeps the settings folded away until Settings is tapped, and Escape closes them", () => {
    render(<BoardControls sound={5} onSound={vi.fn()} level="full" onLevel={vi.fn()} soundBlocked={false} onUnlock={vi.fn()} />);
    expect(screen.queryByRole("group", { name: "Board settings" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("group", { name: "Board settings" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("group", { name: "Board settings" })).toBeNull();
  });

  it("changing the motion level is offered on the board", () => {
    const p = controls();
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Motion" })).getByRole("radio", { name: "Off" }));
    expect(p.onLevel).toHaveBeenCalledWith("off");
  });

  it("only the host's phone has the board sound control, showing the room's value", () => {
    const f = started(3);
    const setSound = vi.fn();
    const renderAs = (seat: string) =>
      render(
        <ConfirmProvider>
          <Session pub={f.pub()} priv={f.priv(seat)} act={fakeAct()} roomId="r" transfer={null} requestTransfer={vi.fn()} sound={false} setSound={setSound} />
        </ConfirmProvider>,
      );
    const host = renderAs("s1");
    expect(within(screen.getByRole("group", { name: "Game sounds volume" })).getByText("Off")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Game sounds volume: louder" }));
    expect(setSound).toHaveBeenCalledWith({ on: true, level: 1 });
    host.unmount();
    renderAs("s2");
    expect(screen.queryByRole("group", { name: "Game sounds volume" })).toBeNull();
  });
});
