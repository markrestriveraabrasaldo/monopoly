import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { LobbyBoard } from "../src/board/BoardApp";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { leaveVideo, nearest, useRemote } from "../src/lib/remote";
import { RematchInvite } from "../src/phone/Rematch";
import { lobby, started } from "./fixtures";

const box = (left: number, top: number, w = 100, h = 40) => ({ left, top, right: left + w, bottom: top + h });
const KEYS = { left: 37, up: 38, right: 39, down: 40, back: 461 };
const press = (k: keyof typeof KEYS) => act(() => void fireEvent.keyDown(document.activeElement ?? document.body, { key: k, keyCode: KEYS[k] }));
const chosen = () => document.activeElement?.textContent;

describe("which button is next (easier-tv-use 3.1)", () => {
  it("goes straight ahead before going closer but aside, and stays put when nothing is that way", () => {
    const from = box(0, 0);
    expect(nearest(from, [box(400, 0), box(150, 100)], "right")).toBe(0);
    expect(nearest(from, [box(150, 100)], "right")).toBe(0);
    expect(nearest(from, [box(0, 300), box(0, 100)], "down")).toBe(1);
    expect(nearest(from, [box(0, 100)], "up")).toBe(-1);
    expect(nearest(from, [], "left")).toBe(-1);
  });
});

describe("the remote on a page", () => {
  // jsdom lays nothing out, so each element says where it is.
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const [x, y] = (this.getAttribute("data-at") ?? "0,0").split(",").map(Number);
      const b = box(x!, y!);
      return { ...b, width: 100, height: 40, x: b.left, y: b.top, toJSON: () => b } as DOMRect;
    });
    document.elementFromPoint = () => null;
  });
  afterEach(() => {
    delete document.documentElement.dataset.remote;
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  function Page({ dialog = false, gone = false, onEscape }: { dialog?: boolean; gone?: boolean; onEscape?: () => void }) {
    useRemote();
    return (
      <div>
        <button data-at="0,0">One</button>
        <button data-at="200,0" className="primary">
          Main
        </button>
        {!gone && <button data-at="400,0">Three</button>}
        <button data-at="600,0" disabled>
          Off
        </button>
        {dialog && (
          <div role="dialog">
            <button data-at="0,200">Yes</button>
            <button data-at="200,200">No</button>
          </div>
        )}
        {onEscape && <Esc on={onEscape} />}
      </div>
    );
  }
  function Esc({ on }: { on: () => void }) {
    document.onkeydown = (e) => void (e.key === "Escape" && on());
    return null;
  }
  afterEach(() => void (document.onkeydown = null));

  it("the first arrow chooses the main button, then arrows move, and buttons that are off are skipped", () => {
    render(<Page />);
    press("right");
    expect(chosen()).toBe("Main");
    expect(document.documentElement.dataset.remote).toBe("");
    press("right");
    expect(chosen()).toBe("Three");
    press("right");
    expect(chosen()).toBe("Three");
    press("left");
    press("left");
    expect(chosen()).toBe("One");
  });

  it("the ring goes away when someone points or touches", () => {
    render(<Page />);
    press("right");
    fireEvent.pointerDown(document.body);
    expect(document.documentElement.dataset.remote).toBeUndefined();
  });

  it("stays when a TV sends OK as a click on the chosen button", () => {
    render(<Page />);
    press("right");
    fireEvent.pointerDown(document.activeElement!);
    expect(document.documentElement.dataset.remote).toBe("");
  });

  it("chooses the main button by itself on a TV, and nothing on a laptop", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Page />);
    act(() => void vi.advanceTimersByTime(3000));
    expect(document.activeElement).toBe(document.body);
    unmount();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/108.0.0.0");
    render(<Page />);
    act(() => void vi.advanceTimersByTime(3000));
    expect(chosen()).toBe("Main");
  });

  it("gives the button back after full screen took the choice away", () => {
    vi.useFakeTimers();
    render(<Page />);
    press("right");
    press("right");
    (document.activeElement as HTMLElement).blur();
    fireEvent(document, new Event("fullscreenchange"));
    act(() => void vi.advanceTimersByTime(3000));
    expect(chosen()).toBe("Three");
  });

  it("takes hold of the button again, with its ring, when the TV took the keys from the whole page", () => {
    vi.useFakeTimers();
    render(<Page />);
    press("right");
    const main = document.activeElement as HTMLElement;
    const focus = vi.spyOn(main, "focus");
    vi.spyOn(window, "focus").mockImplementation(() => {});
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    fireEvent(document, new Event("fullscreenchange"));
    expect(main.dataset.chosen).toBe("");
    act(() => void vi.advanceTimersByTime(3000));
    expect(focus).toHaveBeenCalled();
    expect(document.activeElement).toBe(main);
    press("right");
    expect(main.dataset.chosen).toBeUndefined();
    expect((document.activeElement as HTMLElement).dataset.chosen).toBe("");
  });

  it("on a TV takes the keys back from YouTube's video, and before the video is removed", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "focus").mockImplementation(() => {});
    const agent = vi.spyOn(navigator, "userAgent", "get");
    const video = document.body.appendChild(document.createElement("iframe"));
    const take = () => {
      video.focus();
      fireEvent(window, new Event("blur"));
      act(() => void vi.advanceTimersByTime(3000));
    };
    // On a laptop the keys stay with the video, so its own shortcuts work.
    const laptop = render(<Page />);
    take();
    expect(document.activeElement).toBe(video);
    const letGo = vi.spyOn(video, "blur");
    leaveVideo();
    expect(letGo).toHaveBeenCalled();
    laptop.unmount();
    agent.mockReturnValue("Mozilla/5.0 (Linux; NetCast; U) Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0");
    render(<Page />);
    act(() => void vi.advanceTimersByTime(3000));
    const main = document.activeElement as HTMLElement;
    expect(main.tagName).toBe("BUTTON");
    take();
    expect(document.activeElement).toBe(main);
    video.remove();
  });

  it("left and right stay on a volume's two buttons, even with a closer button in the next row", () => {
    function Rows() {
      useRemote();
      return (
        <>
          <div className="volume">
            <button data-at="0,0">Quieter</button>
            <button data-at="600,0">Louder</button>
          </div>
          <button data-at="450,45">Simple</button>
        </>
      );
    }
    render(<Rows />);
    act(() => screen.getByText("Louder").focus());
    press("left");
    expect(chosen()).toBe("Quieter");
    press("right");
    expect(chosen()).toBe("Louder");
    press("down");
    expect(chosen()).toBe("Simple");
  });

  it("a question keeps the arrows inside it", () => {
    render(<Page dialog />);
    press("down");
    expect(chosen()).toBe("Yes");
    press("up");
    expect(chosen()).toBe("Yes");
    press("right");
    expect(chosen()).toBe("No");
  });

  it("when the chosen button goes away, the next press chooses a button again", () => {
    const { rerender } = render(<Page />);
    press("right");
    press("right");
    rerender(<Page gone />);
    press("left");
    expect(chosen()).toBe("Main");
  });

  it("Back closes what is open, and is left to the TV when nothing is", () => {
    const esc = vi.fn();
    const { rerender } = render(<Page onEscape={esc} />);
    expect(fireEvent.keyDown(document.body, { key: "GoBack", keyCode: KEYS.back })).toBe(true);
    expect(esc).not.toHaveBeenCalled();
    rerender(<Page dialog onEscape={esc} />);
    expect(fireEvent.keyDown(document.body, { key: "GoBack", keyCode: KEYS.back })).toBe(false);
    expect(esc).toHaveBeenCalledTimes(1);
  });

  it("on a TV says how to get the remote back when the browser keeps it, and stops once it is back", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "focus").mockImplementation(() => {});
    const has = vi.spyOn(document, "hasFocus").mockReturnValue(false);
    const agent = vi.spyOn(navigator, "userAgent", "get");
    location.hash = "";
    const laptop = render(<App />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(screen.queryByText(/Remote not working/)).toBeNull();
    laptop.unmount();
    agent.mockReturnValue("Mozilla/5.0 (Linux; NetCast; U) Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0");
    render(<App />);
    // Going into full screen takes the keys for three seconds: nothing to say yet.
    act(() => void vi.advanceTimersByTime(3500));
    expect(screen.queryByText(/Remote not working/)).toBeNull();
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByText(/Remote not working/)).toBeTruthy();
    has.mockReturnValue(true);
    fireEvent(window, new Event("focus"));
    expect(screen.queryByText(/Remote not working/)).toBeNull();
  });

  it("on a TV says to wait a moment while it goes into full screen, and to point soon after it ends", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "focus").mockImplementation(() => {});
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Linux; NetCast; U) Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0");
    const has = vi.spyOn(document, "hasFocus").mockReturnValue(true);
    let full: Element | null = document.documentElement;
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => full });
    location.hash = "";
    render(<App />);
    has.mockReturnValue(false);
    fireEvent(window, new Event("blur"));
    fireEvent(document, new Event("fullscreenchange"));
    expect(screen.getByText(/One moment/)).toBeTruthy();
    has.mockReturnValue(true);
    fireEvent(window, new Event("focus"));
    expect(screen.queryByText(/One moment/)).toBeNull();
    // It does not come back by itself: the wait turns into what to do.
    has.mockReturnValue(false);
    fireEvent(document, new Event("fullscreenchange"));
    act(() => void vi.advanceTimersByTime(4000));
    expect(screen.queryByText(/One moment/)).toBeNull();
    expect(screen.getByText(/Remote not working/)).toBeTruthy();
    has.mockReturnValue(true);
    fireEvent(window, new Event("focus"));
    full = null;
    has.mockReturnValue(false);
    fireEvent(document, new Event("fullscreenchange"));
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByText(/Remote not working/)).toBeTruthy();
    Reflect.deleteProperty(document, "fullscreenElement");
  });

  it("phones do not listen to arrows", () => {
    location.hash = "#/play/room";
    render(<App />);
    press("right");
    expect(document.documentElement.dataset.remote).toBeUndefined();
  });
});

describe("back from the QR page (2.2)", () => {
  const show = (n: number, online = true) => {
    const onCancel = vi.fn();
    const ui = (on: boolean) => (
      <ConfirmProvider>
        <LobbyBoard pub={lobby(n).pub()} link="https://game.test/#/join/r/s" online={on} onCancel={onCancel} />
      </ConfirmProvider>
    );
    const r = render(ui(online));
    return { onCancel, set: (on: boolean) => r.rerender(ui(on)) };
  };
  const tap = async (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

  it("goes straight back when nobody has joined", async () => {
    const { onCancel } = show(0);
    await tap("Back to start page");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks first when players have joined, with Keep waiting already chosen", async () => {
    const { onCancel } = show(3);
    await tap("Back to start page");
    expect(screen.getByRole("dialog", { name: "Cancel this game?" }).textContent).toContain("3 players have joined.");
    expect(chosen()).toBe("Keep waiting");
    await tap("Keep waiting");
    expect(onCancel).not.toHaveBeenCalled();
    await tap("Back to start page");
    await act(async () => void fireEvent.keyDown(document, { key: "Escape" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
    await tap("Back to start page");
    await tap("Cancel game");
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("stays and says so when the screen is offline, until it reconnects", async () => {
    const { onCancel, set } = show(1, false);
    await tap("Back to start page");
    expect(screen.getByRole("dialog").textContent).toContain("1 player has joined. Their phone will");
    await tap("Cancel game");
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("Couldn't cancel");
    set(true);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("an invited phone hears that the rematch was cancelled", () => {
    render(<RematchInvite pub={started(2).pub()} seat="s2" invite={{ from: "Ana", answer: "deciding", started: false, cancelled: true }} refused={null} answer={vi.fn()} onResults={vi.fn()} />);
    expect(screen.getByText("The rematch was cancelled")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Yes/ })).toBeNull();
  });
});
