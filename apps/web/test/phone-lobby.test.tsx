import { act as settle, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { JoinScreen } from "../src/phone/JoinScreen";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Lobby } from "../src/phone/Lobby";
import { fakeAct, lobby } from "./fixtures";

describe("join screen (11.2)", () => {
  it("asks for a name and a token before joining", () => {
    const onJoin = vi.fn();
    render(<JoinScreen pub={lobby(1).pub()} serverError={null} onJoin={onJoin} />);
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(screen.getByRole("alert").textContent).toBe("Enter a name.");
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "x".repeat(17) } });
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(screen.getByRole("alert").textContent).toBe("Use at most 16 characters.");
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "  Bea  " } });
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(screen.getByRole("alert").textContent).toBe("Pick a token.");
    fireEvent.click(screen.getByRole("button", { name: /Bangka/i }));
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(onJoin).toHaveBeenCalledWith("Bea", "bangka");
  });

  it("disables tokens already taken and shows server refusals", () => {
    render(<JoinScreen pub={lobby(1).pub()} serverError="nickname_taken" onJoin={vi.fn()} />);
    expect((screen.getByRole("button", { name: /Jeepney/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("That name is already taken.");
  });

  it("says the room is full at 8 players", () => {
    const f = lobby(4);
    for (const [i, t] of ["pedicab", "bus", "taxi", "habal"].entries()) f.do(null, { type: "join", seat: `x${i}`, nickname: `P${i}`, token: t });
    render(<JoinScreen pub={f.pub()} serverError={null} onJoin={vi.fn()} />);
    expect(screen.getByText("This room is full.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Join game" })).toBeNull();
  });
});

describe("lobby (11.2)", () => {
  it("gives the host settings, rename, kick and start", () => {
    const act = fakeAct();
    render(<Lobby pub={lobby(3).pub()} seat="s1" act={act} />);
    expect(screen.getAllByRole("button", { name: "Kick" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Rename" })).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Game time limit"), { target: { value: "60" } });
    expect(act).toHaveBeenCalledWith({ type: "setSettings", timeLimitMinutes: 60 });
    fireEvent.click(screen.getByRole("button", { name: /Start game/ }));
    expect(act).toHaveBeenCalledWith({ type: "start" });
  });

  for (const [where, invited] of [["the lobby", null], ["a rematch's lobby", []]] as const)
    it(`asks before Start game ends a tutorial that is on, in ${where}`, async () => {
      const act = fakeAct();
      const view = (touring: boolean) => (
        <ConfirmProvider>
          <Lobby pub={lobby(2).pub()} seat="s1" act={act} invited={invited && [...invited]} touring={touring} tutorial={<p>tutorial box</p>} />
        </ConfirmProvider>
      );
      const { rerender } = render(view(true));
      const start = () => screen.getAllByRole("button", { name: /Start game/ })[0]!;
      // The box comes right before Start game, which is not yellow while the tutorial is on.
      expect(start().previousElementSibling?.textContent).toBe("tutorial box");
      expect(start().className).toBe("big");
      fireEvent.click(start());
      const dialog = screen.getByRole("dialog", { name: "Stop the tutorial and start the game?" });
      await settle(async () => fireEvent.click(screen.getByRole("button", { name: "Keep watching" })));
      expect(act).not.toHaveBeenCalled();
      fireEvent.click(start());
      expect(dialog.isConnected).toBe(false);
      await settle(async () => fireEvent.click(screen.getByRole("dialog").querySelector("button.primary")!));
      expect(act).toHaveBeenCalledTimes(1);
      expect(act).toHaveBeenCalledWith({ type: "start" });
      // With no tutorial on, it starts straight away.
      rerender(view(false));
      expect(start().className).toBe("primary big");
      await settle(async () => fireEvent.click(start()));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(act).toHaveBeenCalledTimes(2);
    });

  it("shows other players neither the tutorial box nor Start game", () => {
    render(<Lobby pub={lobby(2).pub()} seat="s2" act={fakeAct()} touring tutorial={<p>tutorial box</p>} />);
    expect(screen.queryByText("tutorial box")).toBeNull();
    expect(screen.queryByRole("button", { name: /Start game/ })).toBeNull();
  });

  it("shows non-hosts no host controls", () => {
    render(<Lobby pub={lobby(3).pub()} seat="s2" act={fakeAct()} />);
    expect(screen.queryByRole("button", { name: "Kick" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Rename" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Start game/ })).toBeNull();
    expect((screen.getByLabelText("Game time limit") as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByLabelText("Turn timer") as HTMLSelectElement).disabled).toBe(true);
  });

  it("shows the default 90 minute time limit", () => {
    render(<Lobby pub={lobby(2).pub()} seat="s1" act={fakeAct()} />);
    expect((screen.getByLabelText("Game time limit") as HTMLSelectElement).value).toBe("90");
  });
});
