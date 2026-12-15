import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { Hand } from "../src/phone/Hand";
import { fakeAct, started, place } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
const unavailable = (b: HTMLButtonElement) => b.getAttribute("aria-disabled") === "true";

describe("hand and turn actions (11.3)", () => {
  it("shows own cash and disables turn actions out of turn", () => {
    const f = started(3);
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s2")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(screen.getByLabelText("Your cash").textContent).toBe("₱15,000");
    expect(unavailable(btn("Roll dice"))).toBe(true);
    expect(unavailable(btn("End turn"))).toBe(true);
    expect(screen.getByText("Ana's turn")).toBeTruthy();
  });

  it("lets the current player roll", () => {
    const f = started(3);
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    expect(unavailable(btn("Roll dice"))).toBe(false);
    fireEvent.click(btn("Roll dice"));
    expect(act).toHaveBeenCalledWith({ type: "roll" });
  });

  it("asks for confirmation before buying", async () => {
    const f = started(3).rollTo("s1", "Sampaloc");
    const act = fakeAct();
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={act} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Buy Sampaloc"));
    expect(screen.getByRole("dialog").textContent).toContain("Buy Sampaloc for ₱1,000?");
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Cancel"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(btn("Buy Sampaloc"));
    fireEvent.click(btn("Buy"));
    await waitFor(() => expect(act).toHaveBeenCalledWith({ type: "buy", confirmed: true }));
  });

  it("shows the server's reason when an action is refused", async () => {
    const f = started(3);
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct({ ok: false, reason: "paused" })} />
      </ConfirmProvider>,
    );
    fireEvent.click(btn("Roll dice"));
    expect((await screen.findByRole("alert")).textContent).toBe("The game is paused.");
  });

  it("offers release options while detained", () => {
    const f = started(3);
    f.player("s1").detention = 0;
    f.player("s1").position = place("Presinto");
    f.player("s1").releaseCards = ["t6"];
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(btn(/Pay ₱500 to get out/)).toBeTruthy();
    expect(btn("Use release card")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Release card you hold" })).toBeTruthy();
  });
});
