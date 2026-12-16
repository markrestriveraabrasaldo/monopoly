import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Manage } from "../src/phone/Manage";
import { Trade } from "../src/phone/Trade";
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
    fireEvent.click(btn("Mortgage (+₱500)"));
    expect(screen.getByRole("dialog").textContent).toContain("You get ₱500");
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Mortgage" }).at(-1)!);
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "mortgage", square: place("Sampaloc"), confirmed: true }));
  });

  it("does not offer Build without the whole colour, and the server refuses it too", () => {
    const f = own(started(3), "s1", place("Sampaloc"), place("Santa Mesa"));
    render(
      <ConfirmProvider>
        <Manage pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(screen.queryByRole("button", { name: /^Build/ })).toBeNull();
    expect(() => f.do("s1", { type: "build", square: place("Sampaloc"), confirmed: true })).toThrow("incomplete_set");
  });

  it("offers lift on a mortgaged property and build on a whole colour", () => {
    const f = own(started(3), "s1", place("Sampaloc"), place("Santa Mesa"), place("Quiapo"));
    f.state.properties[place("Santa Mesa")]!.mortgaged = true;
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Manage pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn(/Lift mortgage \(₱550\)/));
    expect(act).toHaveBeenCalledWith({ type: "liftMortgage", square: place("Santa Mesa") });
    expect(screen.getAllByRole("button", { name: /Build \(₱750\)/ })).toHaveLength(2);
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
    fireEvent.click(screen.getByLabelText("Sampaloc"));
    fireEvent.click(screen.getByLabelText("Tondo"));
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
