import { act as settle, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { JoinScreen } from "../src/phone/JoinScreen";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { timeLimitText, turnTimerText } from "../src/phone/GameSettings";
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
    expect(screen.getByRole("alert").textContent).toBe("Pick your ride.");
    fireEvent.click(screen.getByRole("button", { name: /Bangka/i }));
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(onJoin).toHaveBeenCalledWith("Bea", "bangka");
  });

  it("disables tokens already taken and shows server refusals", () => {
    render(<JoinScreen pub={lobby(1).pub()} serverError="nickname_taken" onJoin={vi.fn()} />);
    expect((screen.getByRole("button", { name: /Jeepney/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("That name is already taken.");
  });

  it("shows every ride drawn, who holds the taken ones, and what happens next", () => {
    render(<JoinScreen pub={lobby(2).pub()} serverError={null} onJoin={vi.fn()} next="The host starts the game when everyone is in." />);
    const rides = [...document.querySelectorAll(".token-pick")];
    expect(rides).toHaveLength(8);
    expect(rides.every((r) => r.querySelector("svg"))).toBe(true);
    expect(screen.getByRole("button", { name: /Jeepney/ }).textContent).toContain("Ana has it");
    expect(screen.getByText("The host starts the game when everyone is in.")).toBeTruthy();
  });

  it("a ride taken at the last moment: says so, keeps the name and asks for another", () => {
    const onJoin = vi.fn();
    const f = lobby(1);
    const { rerender } = render(<JoinScreen pub={f.pub()} serverError={null} onJoin={onJoin} />);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Bea" } });
    fireEvent.click(screen.getByRole("button", { name: /Bangka/ }));
    f.do(null, { type: "join", seat: "x1", nickname: "Carla", token: "bangka" });
    rerender(<JoinScreen pub={f.pub()} serverError={null} onJoin={onJoin} />);
    expect(screen.getByRole("alert").textContent).toBe("Someone just picked that ride. Choose another.");
    expect((screen.getByLabelText("Your name") as HTMLInputElement).value).toBe("Bea");
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(onJoin).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Taxi/ }));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(onJoin).toHaveBeenCalledWith("Bea", "taxi");
  });

  it("says the game is full at 6 players", () => {
    const f = lobby(4);
    for (const [i, t] of ["pedicab", "bus"].entries()) f.do(null, { type: "join", seat: `x${i}`, nickname: `P${i}`, token: t });
    render(<JoinScreen pub={f.pub()} serverError={null} onJoin={vi.fn()} />);
    expect(screen.getByText("This game is full. Six players is the most.")).toBeTruthy();
    expect(screen.getByText(/Ask the host to start a new game/)).toBeTruthy();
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
    expect(document.querySelectorAll("select, input, button")).toHaveLength(0);
    expect(document.body.textContent).toContain("The richest player wins when 90 minutes are over.");
  });

  it("shows the default 90 minute time limit", () => {
    render(<Lobby pub={lobby(2).pub()} seat="s1" act={fakeAct()} />);
    expect((screen.getByLabelText("Game time limit") as HTMLSelectElement).value).toBe("90");
  });

  it("each setting says what its value does, also after a change", () => {
    expect(turnTimerText(0)).toBe("Players can take as long as they want.");
    expect(timeLimitText(0)).toBe("Play until only one player is left.");
    const f = lobby(2);
    const { rerender } = render(<Lobby pub={f.pub()} seat="s1" act={fakeAct()} />);
    for (const s of [30, 60, 90, 120, 180]) {
      f.do("s1", { type: "setSettings", turnSeconds: s });
      rerender(<Lobby pub={f.pub()} seat="s1" act={fakeAct()} />);
      expect(document.body.textContent).toContain(`Each turn lasts up to ${s} seconds. After that the game finishes it, without buying anything.`);
    }
    // A change the server has not accepted changes nothing on the page.
    fireEvent.change(screen.getByLabelText("Turn timer"), { target: { value: "0" } });
    expect(document.body.textContent).toContain("Each turn lasts up to 180 seconds.");
  });

  it("a player who joins drives in, and whoever was there already doesn't", () => {
    const f = lobby(2);
    const { rerender } = render(<Lobby pub={f.pub()} seat="s2" act={fakeAct()} />);
    expect(document.querySelectorAll(".drives-in")).toHaveLength(0);
    f.do(null, { type: "join", seat: "x1", nickname: "Carla", token: "taxi" });
    f.do(null, { type: "join", seat: "x2", nickname: "Dan", token: "bus" });
    rerender(<Lobby pub={f.pub()} seat="s2" act={fakeAct()} />);
    expect([...document.querySelectorAll(".drives-in .pl-nick")].map((e) => e.textContent)).toEqual(["Carla", "Dan"]);
    expect(document.querySelectorAll(".riders svg").length).toBe(4);
  });

  it("the host sees players, settings, the tutorial, Start game and then music", () => {
    const music = { music: { on: true, playlist: null, level: 5 }, send: () => {} };
    render(<Lobby pub={lobby(4).pub()} seat="s1" act={fakeAct()} music={music} tutorial={<p>tutorial box</p>} />);
    const text = document.body.textContent!;
    const at = ["Dodong", "Turn timer", "tutorial box", "Start game (4 players)", "Music on the board"].map((w) => text.indexOf(w));
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe("passing the host in the lobby", () => {
  const page = (seat: string, n = 3, act = fakeAct()) =>
    render(
      <ConfirmProvider>
        <Lobby pub={lobby(n).pub()} seat={seat} act={act} />
      </ConfirmProvider>,
    );

  it("the host picks a player, is asked first, then the game hands it over", async () => {
    const act = fakeAct();
    page("s1", 3, act);
    expect(screen.getByRole("region", { name: "Pass the host" }).textContent).toContain("Ana, you're the host. The host changes the game settings and starts the game.");
    fireEvent.click(screen.getByRole("button", { name: "Choose" }));
    fireEvent.click(screen.getByRole("button", { name: "Ben" }));
    expect(screen.getByRole("dialog").textContent).toContain("Make Ben the host?");
    expect(act).not.toHaveBeenCalled();
    await settle(async () => void fireEvent.click(screen.getByRole("button", { name: "Make Ben host" })));
    expect(act).toHaveBeenCalledWith({ type: "handHost", seat: "s2" });
  });

  it("is only for the host, and only with someone to pass it to", () => {
    const { unmount } = page("s2");
    expect(screen.queryByRole("region", { name: "Pass the host" })).toBeNull();
    unmount();
    page("s1", 1);
    expect(screen.queryByRole("region", { name: "Pass the host" })).toBeNull();
  });

  it("the game lets the host pass it before the start", () => {
    const f = lobby(3).do("s1", { type: "handHost", seat: "s2" });
    expect(f.pub().host).toBe("s2");
  });
});
