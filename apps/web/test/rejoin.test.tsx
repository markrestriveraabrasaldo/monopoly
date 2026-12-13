import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RejoinQr } from "../src/board/BoardApp";
import { RejoinPrompt } from "../src/phone/RejoinPrompt";
import { RejoinScreen } from "../src/phone/RejoinScreen";
import { joinLink } from "../src/lib/routes";
import { started } from "./fixtures";

const options = [{ seat: "s3", nickname: "Carla", token: "bangka" }];

describe("rejoin screens (14.3)", () => {
  it("lets a join-link phone pick a disconnected player's name", () => {
    const onPick = vi.fn();
    render(<RejoinScreen options={options} pending={null} error={null} onPick={onPick} />);
    expect(screen.getByText("This game has already started.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "I'm Carla" }));
    expect(onPick).toHaveBeenCalledWith("s3");
  });

  it("says there is no seat to rejoin when everyone is connected", () => {
    render(<RejoinScreen options={[]} pending={null} error={null} onPick={vi.fn()} />);
    expect(screen.getByText(/no seat to rejoin/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the wait for the host and a denial", () => {
    const { rerender } = render(<RejoinScreen options={options} pending={{ seat: "s3" }} error={null} onPick={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toContain("Waiting for the host to let you back in as Carla");
    rerender(<RejoinScreen options={options} pending={null} error="rejoin_denied" onPick={vi.fn()} />);
    expect(screen.getByRole("alert").textContent).toContain("The host didn't let you in");
  });

  it("asks the host to allow or deny", () => {
    const f = started(3);
    const answer = vi.fn();
    render(<RejoinPrompt pub={f.pub()} requests={[{ requestId: "r1", seat: "s3", expiresAt: 0 }]} answer={answer} />);
    expect(screen.getByRole("dialog").textContent).toContain("Carla wants to rejoin");
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
    expect(answer).toHaveBeenCalledWith("r1", true);
    fireEvent.click(screen.getByRole("button", { name: "Deny" }));
    expect(answer).toHaveBeenCalledWith("r1", false);
  });

  it("shows nothing to the host when no one is asking", () => {
    render(<RejoinPrompt pub={started(3).pub()} requests={[]} answer={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the join code on the board during the game, never the board secret", () => {
    render(<RejoinQr link={joinLink("https://game.test", "room123", "JOIN-SECRET")} />);
    expect(screen.getByLabelText("Rejoin QR code").getAttribute("data-qr-text")).toBe("https://game.test/#/join/room123/JOIN-SECRET");
  });
});
