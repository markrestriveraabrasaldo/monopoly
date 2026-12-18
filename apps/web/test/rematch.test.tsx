import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { InvitedPlayer } from "@mte/engine";
import type { Ack } from "../src/lib/net";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ASK_WAIT_MS, BoardControls, LobbyBoard } from "../src/board/BoardApp";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Lobby } from "../src/phone/Lobby";
import { ResultScreen } from "../src/phone/Moments";
import { heldTokens, listNames, RematchAsk, RematchInvite, TvAsk, type Invite, type Refused } from "../src/phone/Rematch";
import { Session } from "../src/phone/Session";
import { fakeAct, lobby, started } from "./fixtures";

/** A game that ended when time ran out, with Ana (s1) as host and winner. */
function ended(n = 3) {
  const f = started(n);
  Object.assign(f.state, { phase: "ended", endReason: "timeLimit", winners: ["s1"], turn: null });
  f.player("s1").cash = 18450;
  return f;
}
const invitedOf = (...xs: [string, string, InvitedPlayer["answer"]][]): InvitedPlayer[] => xs.map(([nickname, token, answer]) => ({ nickname, token, answer }));

describe("the host's phone after a game", () => {
  it("offers to play again from the results, and the others are told what will happen", () => {
    const open = vi.fn();
    const { unmount } = render(<ResultScreen pub={ended().pub()} seat="s1" celebrate={false} reduce next={{ title: "One more round?", text: "Nobody scans again.", button: "Play again", onOpen: open }} />);
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(open).toHaveBeenCalled();
    unmount();
    render(<ResultScreen pub={ended().pub()} seat="s2" celebrate={false} reduce />);
    expect(screen.getByText(/Ana can call everyone to a rematch/).textContent).toContain("No need to scan again");
  });

  it("calls everyone once, however often it is tapped", async () => {
    const start = vi.fn(() => new Promise<{ ok: boolean }>(() => undefined));
    render(<RematchAsk pub={ended().pub()} seat="s1" start={start} onResults={vi.fn()} />);
    expect(screen.getByText("Ben and Carla get an invitation on their phones. Nobody scans again.")).toBeTruthy();
    expect(screen.getByText("You were worth ₱18,450")).toBeTruthy();
    const b = screen.getByRole("button", { name: "Play again with everyone" });
    fireEvent.click(b);
    fireEvent.click(b);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("says so when it failed, and can be tried again", async () => {
    const start = vi.fn(async () => ({ ok: false, reason: "try_again" as const }));
    render(<RematchAsk pub={ended().pub()} seat="s1" start={start} onResults={vi.fn()} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Play again with everyone" })));
    expect(screen.getByRole("alert").textContent).toBe("Something went wrong. Try again.");
    expect((screen.getByRole("button", { name: "Play again with everyone" }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("starting over in the middle of a game", () => {
  const session = (seat: string, rematch = vi.fn(async () => ({ ok: true }))) => {
    const f = started(3);
    const a = fakeAct();
    render(
      <ConfirmProvider>
        <Session pub={f.pub()} priv={f.priv(seat)} act={a} openCard={vi.fn()} roomId="r" transfer={null} requestTransfer={vi.fn()} rematch={rematch} />
      </ConfirmProvider>,
    );
    const over = screen.queryByRole("button", { name: /Start over/ });
    if (over) fireEvent.click(over);
    return { a, rematch };
  };

  it("asks first, and does nothing when the host keeps playing", async () => {
    const { rematch } = session("s1");
    fireEvent.click(screen.getByRole("button", { name: "New game with same players" }));
    const d = screen.getByRole("dialog");
    expect(d.textContent).toContain("This game ends now and nobody wins. Ben and Carla choose on their phones");
    await act(async () => fireEvent.click(within(d).getByRole("button", { name: "Keep playing" })));
    expect(rematch).not.toHaveBeenCalled();
  });

  it("calls everyone once confirmed, and says the game carries on if that failed", async () => {
    const { rematch } = session("s1", vi.fn(async () => ({ ok: false, reason: "try_again" as const })) as never);
    fireEvent.click(screen.getByRole("button", { name: "New game with same players" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "End and play again" })));
    expect(rematch).toHaveBeenCalledWith(true);
    expect(screen.getByRole("alert").textContent).toContain("This game carries on.");
  });

  it("still offers a new game for a different group", async () => {
    const { a } = session("s1");
    fireEvent.click(screen.getByRole("button", { name: "New game with a new QR code" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Start a new game" })));
    expect(a).toHaveBeenCalledWith({ type: "newGame", confirmed: true });
  });

  it("is only for the host", () => {
    session("s2");
    expect(screen.queryByRole("button", { name: "New game with same players" })).toBeNull();
  });
});

describe("an invited phone", () => {
  const show = (invite: Partial<Invite> = {}, refused: Refused | null = null) => {
    const answer = vi.fn();
    const props = { pub: ended().pub(), seat: "s2", answer, onResults: vi.fn() };
    const full: Invite = { from: "Ana", answer: "deciding", started: false, ...invite };
    const view = render(<RematchInvite {...props} invite={full} refused={refused} />);
    return { answer, again: (i: Partial<Invite>, r: Refused | null = null) => view.rerender(<RematchInvite {...props} invite={{ ...full, ...i }} refused={r} />) };
  };

  it("says who asks and what the player keeps, with both answers", () => {
    const { answer } = show();
    expect(screen.getByText("Ana is calling")).toBeTruthy();
    expect(screen.getByText("No need to scan. You keep your name and ride, and can change them after you join.")).toBeTruthy();
    expect(screen.getByText("Ben")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Yes, I'm in!" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, I'm in!" }));
    expect(answer.mock.calls).toEqual([[{ yes: true }]]);
  });

  it("after a no, says the TV shows it and that they can still join", () => {
    const { answer, again } = show();
    fireEvent.click(screen.getByRole("button", { name: "Not this time" }));
    expect(answer).toHaveBeenCalledWith({ yes: false });
    again({ answer: "no" });
    expect(screen.getByRole("status").textContent).toContain("The TV now shows that you're not joining");
    fireEvent.click(screen.getByRole("button", { name: "Join after all" }));
    expect(answer).toHaveBeenLastCalledWith({ yes: true });
  });

  it("asks for another vehicle when theirs is taken, with the name filled in", () => {
    const { answer } = show({ answer: "no" }, { reason: "token_taken", taken: { nicknames: ["Ana", "Elena"], tokens: ["jeepney", "tricycle"] }, n: 1 });
    expect(screen.getByRole("alert").textContent).toContain("Choose another");
    expect((screen.getByLabelText("Your name") as HTMLInputElement).value).toBe("Ben");
    expect((screen.getByRole("button", { name: /Tricycle/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Kalesa" }));
    fireEvent.click(screen.getByRole("button", { name: "Join the rematch" }));
    expect(answer).toHaveBeenCalledWith({ yes: true, nickname: "Ben", token: "kalesa" });
  });

  it("says when the room is full, and when the game has started", () => {
    const { again } = show({}, { reason: "room_full", taken: { nicknames: [], tokens: [] }, n: 1 });
    expect(screen.getByRole("alert").textContent).toBe("This game is full. Six players is the most.");
    again({ started: true });
    expect(screen.getByText("The rematch has started")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Yes, I'm in!" })).toBeNull();
  });
});

describe("the rematch's lobby on the phones", () => {
  const some = invitedOf(["Carla", "bangka", "no"], ["Dodong", "kalesa", "deciding"]);

  it("shows the host every answer, and starts without someone who is still deciding", () => {
    const a = fakeAct();
    render(<Lobby pub={lobby(2).pub()} seat="s1" act={a} invited={some} />);
    const rows = within(screen.getByRole("list", { name: "Answers" })).getAllByRole("listitem").map((r) => r.textContent!.replace(/\s*\n\s*/g, "").trim());
    expect(rows).toEqual(["AnaYou're in", "BenIn", "DodongDeciding", "CarlaNot this time"]);
    expect(screen.getByText("You can start now, or wait for Dodong.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    expect(a).toHaveBeenCalledWith({ type: "start" });
  });

  it("can't start alone, and says what is missing", () => {
    render(<Lobby pub={lobby(1).pub()} seat="s1" act={fakeAct()} invited={some} />);
    expect(screen.getByText("One more player is needed")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Start game" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows the others who starts, without the host's buttons", () => {
    render(<Lobby pub={lobby(8).pub()} seat="s2" act={fakeAct()} invited={[]} />);
    expect(screen.getByText("Ana starts the game. Stay on this page.")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Answers" })).getAllByRole("listitem")).toHaveLength(8);
    expect(screen.queryByRole("button", { name: "Start game" })).toBeNull();
    expect(screen.queryByText("Change a name or remove someone")).toBeNull();
  });

  it("keeps undecided players' vehicles only while others are free", () => {
    expect(heldTokens(lobby(1).pub(), some)).toEqual(["kalesa"]);
    expect(heldTokens(lobby(7).pub(), invitedOf(["Hana", "habal", "deciding"]))).toEqual([]);
    expect(heldTokens(lobby(1).pub(), null)).toEqual([]);
  });
});

describe("the rematch's lobby on the board", () => {
  const show = (n: number, invited: InvitedPlayer[]) => {
    const { unmount } = render(<LobbyBoard pub={lobby(n).pub()} link="https://game.test/#/join/r/s" invited={invited} />);
    const seats = within(screen.getByRole("list", { name: "Players" })).getAllByRole("listitem").map((r) => r.textContent!.replace(/\s*\n\s*/g, "").trim());
    const line = screen.getByRole("status").textContent;
    return { seats, line, unmount };
  };

  it("shows each answer, who still has to answer, and that only new players scan", () => {
    const { seats, line } = show(2, invitedOf(["Dodong", "kalesa", "no"], ["Carla", "bangka", "deciding"]));
    expect(seats.slice(0, 5)).toEqual(["Anahost", "BenIn", "CarlaDeciding", "DodongNot this time", "Free seat"]);
    expect(seats).toHaveLength(6);
    expect(line).toBe("Carla, answer on your phone. Ana can start now, or wait.");
    expect(screen.getByRole("heading", { name: "New player? Scan" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Rematch! 2 are in" })).toBeTruthy();
  });

  it("never shows more than six seats, and a full room leaves nobody asked", () => {
    const seven = invitedOf(...(["Ben", "Carla", "Dodong", "Ella", "Fe", "Gabo", "Hana"] as const).map((x, i): [string, string, "deciding"] => [x, ["tricycle", "bangka", "kalesa", "pedicab", "bus", "taxi", "habal"][i]!, "deciding"]));
    const one = show(1, seven);
    expect(one.seats).toHaveLength(6);
    expect(one.line).toBe("Everyone still deciding, answer on your phone. One more player and Ana can start.");
    one.unmount();
    const full = show(6, invitedOf(["Ina", "jeepney", "deciding"]));
    expect(full.seats.join()).not.toContain("Ina");
    expect(full.line).toBe("The game is full: six players is the most. Ana starts the game on their phone.");
  });
});

it("lists names the way people say them", () => {
  expect([listNames([]), listNames(["A"]), listNames(["A", "B"]), listNames(["A", "B", "C"])]).toEqual(["", "A", "A and B", "A, B and C"]);
});

describe("changing a name or ride in the rematch's lobby", () => {
  const open = (act = fakeAct()) => {
    render(<Lobby pub={lobby(2).pub()} seat="s2" act={act} invited={invitedOf(["Carla", "bangka", "deciding"])} />);
    fireEvent.click(screen.getByRole("button", { name: "Change my name or ride" }));
    return act;
  };

  it("starts from what they have, blocks what others have, and saves", async () => {
    const a = open();
    expect((screen.getByLabelText("Your name") as HTMLInputElement).value).toBe("Ben");
    expect(screen.getByRole("button", { name: "Tricycle" }).getAttribute("aria-pressed")).toBe("true");
    for (const name of ["Jeepney", "Bangka"]) expect((screen.getByRole("button", { name: new RegExp(name) }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Benjie" } });
    fireEvent.click(screen.getByRole("button", { name: "Taxi" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(a).toHaveBeenCalledWith({ type: "changeMe", nickname: "Benjie", token: "taxi" });
    expect(screen.getByRole("list", { name: "Answers" })).toBeTruthy();
  });

  it("stays open with the reason when it is refused, and Cancel changes nothing", async () => {
    const a = open(fakeAct({ ok: false, reason: "nickname_taken" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("list", { name: "Answers" })).toBeTruthy();
    expect(a).toHaveBeenCalledTimes(1);
  });
});

describe("New game with same players in the TV's settings", () => {
  const ask = vi.fn();
  const settings = (connected: boolean, waiting = false) => <BoardControls sound={5} onSound={vi.fn()} level="full" onLevel={vi.fn()} soundBlocked={false} onUnlock={vi.fn()} onNewGame={vi.fn()} host={{ nickname: "Ana", connected }} onSamePlayers={ask} samePlayersAsked={waiting} />;
  const open = (connected: boolean, waiting = false) => {
    ask.mockClear();
    const r = render(settings(connected, waiting));
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    return r;
  };

  it("sends the question to the host, says so until it is answered, and then says no", () => {
    const { rerender } = open(true);
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "New game with same players" }));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("Asking Ana…");
    rerender(settings(true, true));
    expect(screen.getByRole("status").textContent).toBe("Ana, answer on your phone. This game goes on until you say yes.");
    expect(screen.getByRole("button", { name: "New game with a new QR code" })).toBeTruthy();
    rerender(settings(true));
    expect(screen.getByRole("status").textContent).toBe("Ana wants to keep playing.");
  });

  it("says when the room does not answer, and asks again", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = open(true);
      const button = screen.getByRole("button", { name: "New game with same players" });
      fireEvent.click(button);
      act(() => void vi.advanceTimersByTime(ASK_WAIT_MS));
      expect(screen.getByRole("status").textContent).toBe("The question didn't reach Ana. Wait a moment and press again.");
      fireEvent.click(button);
      expect(ask).toHaveBeenCalledTimes(2);
      expect(screen.getByRole("status").textContent).toBe("Asking Ana…");
      rerender(settings(true, true));
      act(() => void vi.advanceTimersByTime(ASK_WAIT_MS));
      expect(screen.getByRole("status").textContent).toContain("answer on your phone");
    } finally {
      vi.useRealTimers();
    }
  });

  it("can ask while the host's phone is away, and still says it waits when Settings is opened again", () => {
    open(false, true);
    expect((screen.getByRole("button", { name: "New game with same players" }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByRole("status").textContent).toContain("Ana's phone is away. The question is waiting there");
  });

  describe("on the host's phone", () => {
    const rematch = vi.fn(async (): Promise<Ack> => ({ ok: true }));
    const keepPlaying = vi.fn();
    const view = (waiting: boolean, n: number) => (
      <ConfirmProvider>
        <TvAsk ask={{ waiting, n }} pub={started(3).pub()} seat="s1" rematch={rematch} keepPlaying={keepPlaying} />
      </ConfirmProvider>
    );
    beforeEach(() => {
      rematch.mockClear();
      keepPlaying.mockClear();
      document.title = "Game";
    });

    it("stays until it is answered, names itself in the tab, and a no is sent to the room", () => {
      const { rerender } = render(view(true, 1));
      expect(screen.getByRole("dialog").textContent).toContain("Someone asked for this on the TV.");
      expect(document.title).toContain("Answer the TV");
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.getByRole("dialog")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Keep playing" }));
      expect(keepPlaying).toHaveBeenCalledTimes(1);
      expect(rematch).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.title).toBe("Game");
      // The no got lost with the connection: the room still waits, so the question is back.
      rerender(view(true, 2));
      expect(screen.getByRole("dialog")).toBeTruthy();
      rerender(view(false, 3));
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("a yes calls everyone, and a failure keeps the question with the reason", async () => {
      rematch.mockResolvedValueOnce({ ok: false, reason: "try_again" });
      render(view(true, 1));
      await act(async () => fireEvent.click(screen.getByRole("button", { name: "End and play again" })));
      expect(rematch).toHaveBeenCalledWith(true);
      expect(screen.getByRole("alert").textContent).toContain("This game carries on.");
      await act(async () => fireEvent.click(screen.getByRole("button", { name: "End and play again" })));
      expect((screen.getByRole("button", { name: "Calling everyone…" }) as HTMLButtonElement).disabled).toBe(true);
    });
  });
});
