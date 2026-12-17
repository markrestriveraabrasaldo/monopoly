import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Session } from "../src/phone/Session";
import { fakeAct, started, type Fixture, place } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

function renderSession(f: Fixture, seat: string, act = fakeAct(), transfer: { seat: string; code: string; expiresAt: number } | null = null, requestTransfer = vi.fn()) {
  render(
    <ConfirmProvider>
      <Session pub={f.pub()} priv={f.priv(seat)} act={act} roomId="room123" transfer={transfer} requestTransfer={requestTransfer} origin="https://game.test" />
    </ConfirmProvider>,
  );
  return { act, requestTransfer };
}

describe("host moderation and session (11.5)", () => {
  it("shows the kick option only once a player has 3 auto-played turns", () => {
    const f = started(3);
    f.player("s2").autoPlayedTurns = 2;
    renderSession(f, "s1");
    expect(screen.queryByRole("button", { name: "Kick" })).toBeNull();
  });

  it("kicks after confirmation at 3 auto-played turns", async () => {
    const f = started(3);
    f.player("s2").autoPlayedTurns = 3;
    const { act } = renderSession(f, "s1");
    fireEvent.click(btn("Kick"));
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Kick" }).at(-1)!);
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "kick", seat: "s2", confirmed: true }));
  });

  it("requires confirmation to leave", async () => {
    const f = started(3);
    const { act } = renderSession(f, "s2");
    fireEvent.click(btn("Leave game"));
    expect(screen.getByRole("dialog").textContent).toContain("can't rejoin");
    fireEvent.click(btn("Cancel"));
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Leave game"));
    fireEvent.click(btn("Leave"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "leave", confirmed: true }));
  });

  it("hides host controls from other players", () => {
    renderSession(started(3), "s2");
    expect(screen.queryByText("Host controls")).toBeNull();
    expect(screen.queryByRole("button", { name: /Pause/ })).toBeNull();
    expect(screen.getByRole("region", { name: "Board settings" }).textContent).toContain("Only the host");
  });

  it("lets the host set the board's motion and sound from the phone", () => {
    const f = started(3);
    const setMotion = vi.fn();
    const setSound = vi.fn();
    render(
      <ConfirmProvider>
        <Session pub={f.pub()} priv={f.priv(f.pub().host!)} act={fakeAct()} roomId="r" transfer={null} requestTransfer={vi.fn()} sound setSound={setSound} motion="full" setMotion={setMotion} />
      </ConfirmProvider>,
    );
    expect(screen.getByRole("radio", { name: "Full" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Off" }));
    expect(setMotion).toHaveBeenCalledWith("off");
    fireEvent.click(screen.getByRole("button", { name: "Game sounds volume: quieter" }));
    expect(setSound).toHaveBeenCalledWith({ on: true, level: 4 });
  });

  it("offers pause, skip and remove for an offline player", async () => {
    const f = started(3);
    f.do(null, { type: "disconnect", seat: "s1" });
    f.state.host = "s2";
    const { act } = renderSession(f, "s2");
    fireEvent.click(btn("Pause game"));
    expect(act).toHaveBeenCalledWith({ type: "pause" });
    await waitFor(() => expect(btn("Skip Ana's turn").disabled).toBe(false));
    fireEvent.click(btn("Skip Ana's turn"));
    expect(act).toHaveBeenCalledWith({ type: "skipTurn" });
    expect(btn("Remove")).toBeTruthy();
  });

  it("passes the host after a question, and Cancel changes nothing", async () => {
    const f = started(3);
    f.do(null, { type: "disconnect", seat: "s3" });
    const { act } = renderSession(f, "s1");
    const card = screen.getByRole("region", { name: "Pass the host" });
    expect(card.textContent).toContain("Ana, you're the host");
    expect(screen.queryByRole("button", { name: "Ben" })).toBeNull();
    fireEvent.click(btn("Choose"));
    expect(screen.queryByRole("button", { name: "Carla" })).toBeNull();
    expect(card.textContent).toContain("Carla is offline");
    fireEvent.click(btn("Ben"));
    expect(screen.getByRole("dialog").textContent).toContain("Ben gets the host buttons and yours go away");
    fireEvent.click(btn("Cancel"));
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Ben"));
    fireEvent.click(btn("Make Ben host"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "handHost", seat: "s2" }));
  });

  it("says so when there is nobody to pass the host to", () => {
    const f = started(2);
    f.do(null, { type: "disconnect", seat: "s2" });
    renderSession(f, "s1");
    const card = screen.getByRole("region", { name: "Pass the host" });
    expect(card.textContent).toContain("There is nobody to pass it to");
    expect(card.querySelector("button")).toBeNull();
  });

  it("can be passed while the game is paused, and a guest has no way to pass it", () => {
    const f = started(3).do("s1", { type: "pause" });
    renderSession(f, "s1");
    expect(btn("Choose").disabled).toBe(false);
    cleanup();
    renderSession(f, "s2");
    expect(screen.queryByRole("region", { name: "Pass the host" })).toBeNull();
    expect(document.body.textContent).toContain("Only the host, Ana,");
  });

  it("shows a seat-move QR on the host's phone", () => {
    const f = started(3);
    const { requestTransfer } = renderSession(f, "s1", fakeAct(), { seat: "s2", code: "CODE123", expiresAt: 0 });
    fireEvent.click(screen.getAllByRole("button", { name: "Move to new phone" })[0]!);
    expect(requestTransfer).toHaveBeenCalledWith("s2");
    expect(screen.getByLabelText("Seat move code").getAttribute("data-qr-text")).toBe("https://game.test/#/move/room123/CODE123");
  });

  it("offers bankruptcy only while in debt", async () => {
    const f = started(3);
    renderSession(f, "s1");
    expect(screen.queryByRole("button", { name: "Declare bankruptcy" })).toBeNull();
  });

  it("a player who can pay their rent is told so instead of being offered bankruptcy", () => {
    const f = started(3);
    f.player("s1").debt = { creditor: "s2", amount: 1200, for: "rent", square: place("Sampaloc") };
    f.player("s1").cash = 1199;
    renderSession(f, "s1");
    expect(screen.getByRole("button", { name: "Declare bankruptcy" })).toBeTruthy();
    cleanup();
    f.player("s1").cash = 1200;
    renderSession(f, "s1");
    expect(screen.queryByRole("button", { name: "Declare bankruptcy" })).toBeNull();
    expect(screen.getByText(/You have enough to pay the rent/)).toBeTruthy();
  });
});
