import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apply } from "@mte/engine";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Manage } from "../src/phone/Manage";
import { coloursCompleted, readCash, tradeFacts, whyNot } from "../src/lib/property";
import { Trade } from "../src/phone/Trade";
import type { Draft } from "../src/phone/TradeForm";
import { fakeAct, started, type Fixture, place } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
const own = (f: Fixture, seat: string, ...squares: number[]) => {
  for (const sq of squares) f.state.properties[sq] = { owner: seat, level: 0, mortgaged: false };
  return f;
};

describe("property management (11.4)", () => {
  it("mortgages only after confirmation", async () => {
    const f = own(started(3), "s1", place("Sampaloc"));
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Manage pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Sampaloc"));
    fireEvent.click(btn("Mortgage (+₱500)"));
    expect(screen.getByRole("dialog").textContent).toContain("You get ₱500");
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Mortgage" }).at(-1)!);
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "mortgage", square: place("Sampaloc"), confirmed: true }));
  });

  it("does not offer Build without the whole colour, says why, and the server refuses it too", () => {
    const f = own(started(3), "s1", place("Sampaloc"), place("Santa Mesa"));
    const act = fakeAct();
    render(page(f, "s1", act));
    fireEvent.click(btn("Sampaloc"));
    expect(btn(/^Build/).getAttribute("aria-disabled")).toBe("true");
    expect(open().textContent).toContain("Get all 3 Sky places first.");
    fireEvent.click(btn(/^Build/));
    expect(btn(/^Build/).className).toContain("refused");
    expect(act).not.toHaveBeenCalled();
    expect(() => f.do("s1", { type: "build", square: place("Sampaloc"), confirmed: true })).toThrow("incomplete_set");
  });

  it("offers lift on a mortgaged place and build on a whole colour", async () => {
    const f = own(started(3), "s1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    const act = fakeAct();
    const { rerender } = render(page(f, "s1", act));
    fireEvent.click(btn("Sampaloc"));
    fireEvent.click(btn("Build a house (₱750)"));
    fireEvent.click(btn("Build"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "build", square: place("Sampaloc"), confirmed: true }));
    f.state.properties[place("Santa Mesa")]!.mortgaged = true;
    rerender(page(f, "s1", act));
    expect(open().textContent).toContain("Lift the mortgage on Santa Mesa first.");
    fireEvent.click(btn("Santa Mesa"));
    fireEvent.click(btn(/Lift mortgage \(₱550\)/));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "liftMortgage", square: place("Santa Mesa") }));
  });
});

const page = (f: Fixture, seat: string, act = fakeAct()) => (
  <ConfirmProvider>
    <Manage pub={f.pub()} priv={f.priv(seat)} act={act} />
  </ConfirmProvider>
);
const open = () => screen.getByRole("group", { name: /what you can do/ });

describe("places by colour (phone-presentation)", () => {
  it("part of a colour says what is missing, a whole one that it is complete, and nothing is called a level", () => {
    const f = own(started(3), "s1", place("Malate"), place("Cubao"), place("Sampaloc"), place("Santa Mesa"), place("Quiapo"), place("LRT-1 Carriedo"), place("Kuryente Co-op"));
    f.state.properties[place("Sampaloc")]!.level = 2;
    render(page(f, "s1"));
    const group = (name: string) => screen.getByRole("region", { name }).textContent;
    expect(group("Mango")).toContain("2 of 3You need Pasay for double rent and houses.");
    expect(group("Sky")).toContain("3 of 3Complete! Rent is doubled on places without houses, and you can build.");
    expect(group("Sky")).toContain("2 houses");
    expect(group("Stations")).toContain("1 of 4");
    expect(group("Utilities")).toContain("1 of 2");
    expect(screen.queryByRole("region", { name: "Maroon" })).toBeNull();
    expect(document.body.textContent).not.toMatch(/level/i);
  });

  it("owning nothing shows one line and no groups", () => {
    const f = own(started(3), "s2", place("Malate"));
    render(page(f, "s1"));
    expect(screen.getByText("You don't own any places yet. The ones you buy will show here.")).toBeTruthy();
    expect(document.querySelectorAll(".place-group")).toHaveLength(0);
  });

  it("raising a fee on someone else's turn: sell and mortgage work, build says to pay first", () => {
    const f = own(started(3), "s2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"), place("Malate"));
    f.state.properties[place("Sampaloc")]!.level = 1;
    f.player("s2").debt = { creditor: "bank", amount: 20_000, for: "inheritFee" };
    const act = fakeAct();
    render(page(f, "s2", act));
    expect(document.body.textContent).toContain("You owe the bank ₱20,000.");
    fireEvent.click(btn("Sampaloc"));
    expect(open().textContent).toContain("Pay what you owe first.");
    fireEvent.click(btn(/^Sell a house/));
    expect(act).toHaveBeenCalledWith({ type: "sellBuilding", square: place("Sampaloc") });
    fireEvent.click(btn("Malate"));
    expect(btn(/^Mortgage \(/).getAttribute("aria-disabled")).toBeNull();
  });

  it("a house drops on the card when it is really built, and nothing moves on reduce motion", () => {
    for (const reduce of [false, true]) {
      vi.stubGlobal("matchMedia", () => ({ matches: reduce, addEventListener() {}, removeEventListener() {} }));
      const f = own(started(3), "s1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
      const { rerender, unmount } = render(page(f, "s1"));
      fireEvent.click(btn("Sampaloc"));
      rerender(page(f, "s1"));
      expect(document.querySelector(".open-house")).toBeNull();
      f.do("s1", { type: "build", square: place("Sampaloc"), confirmed: true });
      rerender(page(f, "s1"));
      expect(document.querySelector(".open-house") !== null).toBe(!reduce);
      expect(open().textContent).toContain("1 house");
      unmount();
      vi.unstubAllGlobals();
    }
  });

  it("the reason is always the one the server would give", () => {
    // Many random positions: whatever the page says about a place, the engine must agree.
    let seed = 7;
    const r = (n: number) => ((seed = (seed * 48271) % 2147483647), seed % n);
    const seen = new Set<string>();
    for (let k = 0; k < 900; k++) {
      const f = started(3);
      const seat = r(4) ? "s1" : "s2";
      for (const name of ["Sampaloc", "Santa Mesa", "Quiapo", "Tondo", "Paco"]) {
        if (r(6)) f.state.properties[place(name)] = { owner: r(8) ? seat : "s3", level: 0, mortgaged: r(6) === 0 };
      }
      if (!r(2)) for (const name of ["Sampaloc", "Santa Mesa", "Quiapo"]) Object.assign(f.state.properties[place(name)] ?? {}, { level: 2 + r(4), mortgaged: false });
      if (!r(3)) f.player(seat).cash = r(900);
      if (!r(4)) f.player(seat).debt = { creditor: "bank", amount: 50_000, for: "tax" };
      if (!r(12)) f.state.paused = true;
      const i = place(["Sampaloc", "Santa Mesa", "Tondo"][r(3)]!);
      if (f.state.properties[i]?.owner !== seat) continue;
      for (const action of ["build", "sellBuilding", "mortgage", "liftMortgage"] as const) {
        const said = whyNot(action, i, f.pub(), f.priv(seat));
        const real = apply(f.state, { type: action, square: i, confirmed: true }, { actor: seat, now: f.now, random: () => 0.5 });
        expect(said?.code ?? "ok", `${action} ${k}`).toBe(real.ok ? "ok" : real.reason);
        seen.add(`${action}:${said?.code ?? "ok"}`);
      }
    }
    for (const x of ["build:ok", "build:incomplete_set", "build:mortgaged", "build:uneven_building", "build:max_level", "build:not_enough_cash", "build:in_debt", "build:not_your_turn", "build:paused", "sellBuilding:ok", "sellBuilding:uneven_building", "sellBuilding:no_building", "mortgage:ok", "mortgage:set_has_buildings", "mortgage:mortgaged", "liftMortgage:ok", "liftMortgage:not_enough_cash"]) expect([...seen]).toContain(x);
  });
});

describe("trades (11.4)", () => {
  const withOffer = () => {
    const f = own(started(3), "s1", place("Sampaloc"));
    f.do("s1", { type: "offer", to: "s2", give: { properties: [place("Sampaloc")], cash: 0, releaseCards: [] }, get: { properties: [], cash: 1500, releaseCards: [] } });
    return f;
  };

  it("shows an incoming offer to its recipient with accept, decline and counter", async () => {
    const f = withOffer();
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Trade pub={f.pub()} priv={f.priv("s2")} act={act} />
      </ConfirmProvider>,
    );
    expect(screen.getByRole("group", { name: "Offer from Ana" }).textContent).toContain("Ana offersYou getSampalocYou give₱1,500");
    fireEvent.click(btn("Accept"));
    fireEvent.click(screen.getAllByRole("button", { name: "Accept" }).at(-1)!);
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "acceptOffer", offer: 1, confirmed: true }));
  });

  it("does not show the offer to anyone else", () => {
    const f = withOffer();
    render(
      <ConfirmProvider>
        <Trade pub={f.pub()} priv={f.priv("s3")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(screen.queryByLabelText("Offer from Ana")).toBeNull();
    expect(document.body.textContent).not.toContain("1,500");
    expect(btn("Trade with Ana")).toBeTruthy(); // someone else's open offer does not stop this player
  });

  it("lets the sender withdraw", () => {
    const f = withOffer();
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Trade pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Withdraw offer"));
    expect(act).toHaveBeenCalledWith({ type: "withdrawOffer", offer: 1 });
  });

  it("builds and sends a new offer and a counter-offer", async () => {
    const f = own(started(3), "s1", place("Sampaloc"));
    own(f, "s2", place("Tondo"));
    const act = fakeAct();
    const { unmount } = render(
      <ConfirmProvider>
        <Trade pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Trade with Ben"));
    fireEvent.click(btn("Sampaloc"));
    fireEvent.click(btn("Tondo"));
    fireEvent.change(screen.getByLabelText("Cash you get"), { target: { value: "200" } });
    fireEvent.click(btn("Send offer"));
    await waitFor(() =>
      expect(act).toHaveBeenCalledWith({
        type: "offer",
        to: "s2",
        give: { properties: [place("Sampaloc")], cash: 0, releaseCards: [] },
        get: { properties: [place("Tondo")], cash: 200, releaseCards: [] },
      }),
    );
    unmount();

    f.do("s1", { type: "offer", to: "s2", give: { properties: [place("Sampaloc")], cash: 0, releaseCards: [] }, get: { properties: [place("Tondo")], cash: 0, releaseCards: [] } });
    const act2 = fakeAct();
    render(
      <ConfirmProvider>
        <Trade pub={f.pub()} priv={f.priv("s2")} act={act2} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Counter"));
    fireEvent.change(screen.getByLabelText("Cash you give"), { target: { value: "100" } });
    fireEvent.click(btn("Send offer"));
    await waitFor(() =>
      expect(act2).toHaveBeenCalledWith({
        type: "counterOffer",
        offer: 1,
        give: { properties: [place("Tondo")], cash: 100, releaseCards: [] },
        get: { properties: [place("Sampaloc")], cash: 0, releaseCards: [] },
      }),
    );
  });
});

describe("putting an offer together (trading)", () => {
  const form = (f: Fixture, act = fakeAct(), start?: Draft) => (
    <ConfirmProvider>
      <Trade pub={f.pub()} priv={f.priv("s1")} act={act} start={start} />
    </ConfirmProvider>
  );
  const summary = () => screen.getByRole("status", { name: "Your offer" }).textContent;

  it("a colour with houses is greyed with the reason and can't be picked", () => {
    const f = own(started(3), "s2", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"), place("Tondo"));
    f.state.properties[place("Sampaloc")]!.level = 1;
    f.state.properties[place("Tondo")]!.mortgaged = true;
    render(form(f));
    fireEvent.click(btn("Trade with Ben"));
    expect(btn("Santa Mesa").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getAllByText("Houses in this colour must be sold first.")).toHaveLength(3);
    fireEvent.click(btn("Santa Mesa"));
    expect(btn("Santa Mesa").getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(btn(/^Tondo ?Mortgaged$/));
    expect(summary()).toContain("You get Tondo");
    expect(summary()).toContain("You pay the bank ₱30, a 10% fee, because Tondo is mortgaged.");
  });

  it("cash: quick amounts, not more than the player has, and whole pesos only", () => {
    const f = started(3);
    const act = fakeAct();
    render(form(f, act));
    fireEvent.click(btn("Trade with Ben"));
    expect(btn("Send offer").getAttribute("aria-disabled")).toBe("true");
    expect(document.body.textContent).toContain("Choose something to give or get first.");
    fireEvent.click(btn("Add ₱500 to what you give"));
    fireEvent.click(btn("Add ₱1,000 to what you give"));
    expect((screen.getByLabelText("Cash you give") as HTMLInputElement).value).toBe("1500");
    expect(btn("Send offer").getAttribute("aria-disabled")).toBeNull();
    for (const [typed, says] of [["15001", "You have ₱15,000, so you can't give more than that."], ["-5", "Use whole pesos"], ["10.5", "Use whole pesos"]] as const) {
      fireEvent.change(screen.getByLabelText("Cash you give"), { target: { value: typed } });
      expect(screen.getByRole("alert").textContent).toContain(says);
      fireEvent.click(btn("Send offer"));
    }
    expect(act).not.toHaveBeenCalled();
    // Nothing on this phone says how much Ben has, however much is asked for.
    fireEvent.click(btn("Clear what you give"));
    f.player("s2").cash = 777;
    fireEvent.change(screen.getByLabelText("Cash you get"), { target: { value: "99000" } });
    expect(btn("Send offer").getAttribute("aria-disabled")).toBeNull();
    expect(document.body.textContent).not.toContain("777");
    expect(readCash("₱1,200", null)).toEqual({ cash: 1200, error: null });
  });

  it("says which colour it completes, for either player, and nothing when it completes none", () => {
    const f = own(started(3), "s1", place("Pasay"), place("Cubao"), place("Tondo"), place("Ermita"));
    own(f, "s2", place("Malate"), place("Paco"), place("Rockwell"));
    const pub = f.pub();
    const b = (...properties: number[]) => ({ properties, cash: 0, releaseCards: [] });
    expect(tradeFacts(pub, "s1", "s2", b(place("Ermita")), b(place("Malate")))).toEqual(["This completes Mango for you."]);
    expect(tradeFacts(pub, "s1", "s2", b(place("Tondo")), b())).toEqual(["This completes Maroon for Ben."]);
    expect(tradeFacts(pub, "s2", "s1", b(), b(place("Tondo")))).toEqual(["This completes Maroon for you."]);
    expect(tradeFacts(pub, "s1", "s2", b(place("Ermita")), b(place("Rockwell")))).toEqual([]);
    // Giving one away while getting the last one completes nothing.
    expect(coloursCompleted(pub, "s1", [place("Malate")], [place("Pasay")])).toEqual([]);
  });

  it("the phone asked sees the same facts before accepting", () => {
    const f = own(started(3), "s1", place("Tondo"));
    own(f, "s2", place("Paco"));
    f.do("s1", { type: "offer", to: "s2", give: { properties: [place("Tondo")], cash: 0, releaseCards: [] }, get: { properties: [], cash: 500, releaseCards: [] } });
    render(<ConfirmProvider><Trade pub={f.pub()} priv={f.priv("s2")} act={fakeAct()} /></ConfirmProvider>);
    expect(screen.getByRole("group", { name: "Offer from Ana" }).textContent).toContain("This completes Maroon for you.");
    fireEvent.click(btn("Accept"));
    expect(screen.getByRole("dialog").textContent).toContain("This completes Maroon for you.");
  });

  it("a place that can't be traded any more leaves the offer with the reason, and the rest stays", () => {
    const f = own(started(3), "s1", place("Tondo"), place("Ermita"));
    const act = fakeAct();
    const draft: Draft = { to: "s2", give: { properties: [place("Tondo"), place("Ermita")], cash: 100, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] }, counters: null };
    const { rerender } = render(form(f, act, draft));
    expect(summary()).toContain("Tondo, Ermita and ₱100");
    f.state.properties[place("Tondo")]!.owner = "s3";
    rerender(form(f, act, draft));
    expect(document.body.textContent).toContain("Tondo left the offer. Ana doesn't own it any more.");
    expect(summary()).toContain("You give Ermita and ₱100");
  });

  it("an offer kept by the page is still there after the form was away", () => {
    const f = own(started(3), "s1", place("Tondo"));
    function Page({ show }: { show: boolean }) {
      const [draft, setDraft] = useState<Draft | null>(null);
      return <ConfirmProvider>{show && <Trade pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} draft={draft} setDraft={setDraft} />}</ConfirmProvider>;
    }
    const { rerender } = render(<Page show />);
    fireEvent.click(btn("Trade with Ben"));
    fireEvent.click(btn("Tondo"));
    rerender(<Page show={false} />);
    rerender(<Page show />);
    expect(btn("Tondo").getAttribute("aria-pressed")).toBe("true");
  });

  it("an envelope flies once the offer is really sent, and not when it is refused", async () => {
    for (const ok of [true, false]) {
      const f = own(started(3), "s1", place("Tondo"));
      const { unmount } = render(form(f, fakeAct(ok ? { ok } : { ok, reason: "offer_invalid" })));
      fireEvent.click(btn("Trade with Ben"));
      fireEvent.click(btn("Tondo"));
      fireEvent.click(btn("Send offer"));
      if (ok) await waitFor(() => expect(document.querySelector(".offer-flies")).not.toBeNull());
      else {
        await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("That offer isn't valid."));
        expect(document.querySelector(".offer-flies")).toBeNull();
      }
      unmount();
    }
  });
});
