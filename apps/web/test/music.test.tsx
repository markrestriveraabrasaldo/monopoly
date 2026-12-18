import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { BoardControls } from "../src/board/BoardApp";
import { clearSkips, EARLY_END, useSkippedSongs } from "../src/board/songLog";

const skipped = () => renderHook(() => useSkippedSongs()).result.current;
import { describe, expect, it, vi } from "vitest";
import { PUT_AWAY_MS, AUTOPLAY_WAIT_MS, SOUND_CHECK_MS, BoardMusic, forgetPlace, onLocalNetwork, referrerFor, MAX_SKIPS, PLAYLIST_TITLE, SKIPPED, PLAYLIST_VOLUME } from "../src/board/BoardMusic";
import { setDucked } from "../src/sound/duck";
import { playlistId, youtubeLink } from "../src/lib/playlist";
import { HostMusic } from "../src/phone/HostMusic";
import type { Music } from "../src/sound/music";

const PL = "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG";

describe("what the board tells YouTube about itself", () => {
  it("names the https site, and sends nothing from a laptop's Wi-Fi address", () => {
    expect(referrerFor({ protocol: "https:", hostname: "manila-tycoon-exposed-preview.example.workers.dev" })).toBe("strict-origin-when-cross-origin");
    expect(referrerFor({ protocol: "http:", hostname: "192.168.0.105" })).toBe("no-referrer");
    expect(referrerFor({ protocol: "http:", hostname: "localhost" })).toBe("no-referrer");
  });

  it("knows when the board is opened from a laptop's Wi-Fi address", () => {
    expect(onLocalNetwork({ protocol: "http:", hostname: "192.168.0.105" })).toBe(true);
    expect(onLocalNetwork({ protocol: "http:", hostname: "localhost" })).toBe(false);
    expect(onLocalNetwork({ protocol: "https:", hostname: "example.workers.dev" })).toBe(false);
  });
});

describe("playlist links (add-cheerful-music)", () => {
  it.each([
    [`https://www.youtube.com/playlist?list=${PL}`, PL],
    [`https://youtube.com/watch?v=dQw4w9WgXcQ&list=${PL}&index=2`, PL],
    [`https://music.youtube.com/playlist?list=${PL}&si=abc`, PL],
    [`https://youtu.be/dQw4w9WgXcQ?list=${PL}`, PL],
    [`youtube.com/playlist?list=${PL}`, PL],
    [`  ${PL}  `, PL],
    ["https://youtube.com/playlist?list=RDFAJThNCIKkI&playnext=1&si=GsEQsNcGclXNWJhi", "RDFAJThNCIKkI"],
    [`https://youtube.com/playlist?list=${PL}&amp;si=abc`, PL],
    [`Check out this playlist on YouTube: https://youtube.com/playlist?list=${PL}&si=abc`, PL],
    [`\u200Bhttps://youtube.com/playlist?list=${PL}\u200B`, PL],
    ["https://youtu.be/5FiRcHM5wL4?si=77Ka1lZTwqrn6GZ9", "RD5FiRcHM5wL4"],
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "RDdQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "RDdQw4w9WgXcQ"],
  ])("finds the playlist in %s", (input, id) => expect(playlistId(input)).toBe(id));

  it("remembers which song the link is to, so it plays first", () => {
    expect(youtubeLink(`https://youtube.com/watch?v=dQw4w9WgXcQ&list=${PL}&index=2`)).toEqual({ playlist: PL, song: "dQw4w9WgXcQ" });
    expect(youtubeLink("https://youtu.be/dQw4w9WgXcQ")).toEqual({ playlist: "RDdQw4w9WgXcQ", song: "dQw4w9WgXcQ" });
    expect(youtubeLink(`https://www.youtube.com/playlist?list=${PL}`)?.song).toBeUndefined();
    // A Mix is made from one song, named in its id; the player would leave that song out.
    expect(youtubeLink("https://youtube.com/playlist?list=RDdQw4w9WgXcQ&playnext=1&si=abc")).toEqual({ playlist: "RDdQw4w9WgXcQ", song: "dQw4w9WgXcQ" });
    expect(youtubeLink("RDAMVMdQw4w9WgXcQ")?.song).toBe("dQw4w9WgXcQ");
    expect(youtubeLink("RDCLAK5uy_kmPRjHDECIcuVwnKsx2Ng7fyNgFKWNJFs")?.song).toBeUndefined();
  });

  it.each([
    "",
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/@somechannel",
    `https://evil.example/playlist?list=${PL}`,
    "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    "https://www.youtube.com/playlist?list=<script>",
    "not a link",
  ])("refuses %s", (input) => expect(playlistId(input)).toBeNull());
});

describe("host's music controls on the phone (add-cheerful-music)", () => {
  it("sends only the playlist id from a pasted link, and can switch back to the game's music", () => {
    const send = vi.fn();
    const { rerender } = render(<HostMusic music={{ on: true, playlist: null }} send={send} />);
    expect(screen.getByText(/The game's own tune/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("YouTube playlist link"), { target: { value: `https://www.youtube.com/playlist?list=${PL}` } });
    fireEvent.click(screen.getByRole("button", { name: "Play on the board" }));
    expect(send).toHaveBeenCalledWith({ playlist: PL, on: true });
    rerender(<HostMusic music={{ on: true, playlist: PL }} send={send} />);
    expect(screen.getByRole("status").textContent).toBe("The board is playing your YouTube playlist.");
    fireEvent.click(screen.getByRole("button", { name: "Use the game's music instead" }));
    expect(send).toHaveBeenLastCalledWith({ playlist: null });
  });

  it("plays a mix that starts with the song when the host pastes one song's link", () => {
    const send = vi.fn();
    render(<HostMusic music={{ on: true, playlist: null }} send={send} />);
    fireEvent.change(screen.getByLabelText("YouTube playlist link"), { target: { value: "https://youtu.be/5FiRcHM5wL4?si=77Ka1lZTwqrn6GZ9" } });
    fireEvent.click(screen.getByRole("button", { name: "Play on the board" }));
    expect(send).toHaveBeenCalledWith({ playlist: "RD5FiRcHM5wL4", song: "5FiRcHM5wL4", on: true });
  });

  it("shows the host what the board plays, with play, pause and next buttons", () => {
    const control = vi.fn();
    const np = { title: "Your Song", artist: "Parokya Ni Edgar", playing: true, needsTap: false };
    const { rerender } = render(<HostMusic music={{ on: true, playlist: PL }} send={vi.fn()} nowPlaying={np} control={control} />);
    const box = screen.getByLabelText("Now playing on the board");
    expect(box.textContent).toContain("Marikina Medley");
    expect(box.textContent).toContain("Your Song");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(control).toHaveBeenLastCalledWith("pause");
    fireEvent.click(screen.getByRole("button", { name: "Next song" }));
    expect(control).toHaveBeenLastCalledWith("next");
    fireEvent.click(screen.getByRole("button", { name: "Previous song" }));
    expect(control).toHaveBeenLastCalledWith("previous");
    rerender(<HostMusic music={{ on: true, playlist: PL }} send={vi.fn()} nowPlaying={{ ...np, playing: false, needsTap: true }} control={control} />);
    expect(screen.getByLabelText("Now playing on the board").textContent).toContain("Tap the board once");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(control).toHaveBeenLastCalledWith("play");
  });

  it("says what it needs when the link has no playlist, and sends nothing", () => {
    const send = vi.fn();
    render(<HostMusic music={{ on: true, playlist: null }} send={send} />);
    fireEvent.change(screen.getByLabelText("YouTube playlist link"), { target: { value: "https://www.youtube.com/@somechannel" } });
    fireEvent.click(screen.getByRole("button", { name: "Play on the board" }));
    expect(screen.getByRole("alert").textContent).toContain("No YouTube playlist or song found");
    expect(send).not.toHaveBeenCalled();
  });

  it("turns the board's music down to off, and up again", () => {
    const send = vi.fn();
    const { rerender } = render(<HostMusic music={{ on: true, playlist: null, level: 1 }} send={send} />);
    fireEvent.click(screen.getByRole("button", { name: "Music volume: quieter" }));
    expect(send).toHaveBeenLastCalledWith({ on: false });
    rerender(<HostMusic music={{ on: false, playlist: null, level: 1 }} send={send} />);
    fireEvent.click(screen.getByRole("button", { name: "Music volume: louder" }));
    expect(send).toHaveBeenLastCalledWith({ on: true, level: 1 });
  });
});

describe("board music (add-cheerful-music)", () => {
  const fakeMusic = () => ({ set: vi.fn(), setLevel: vi.fn() }) as unknown as Music & { set: ReturnType<typeof vi.fn> };
  const fakeYouTube = () => {
    const player = {
      setVolume: vi.fn(),
      setLoop: vi.fn(),
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      nextVideo: vi.fn(),
      previousVideo: vi.fn(),
      mute: vi.fn(),
      unMute: vi.fn(),
      getPlayerState: vi.fn(() => -1),
      destroy: vi.fn(),
      getVideoData: () => ({ title: "Tadhana", author: "Up Dharma Down" }),
    };
    let events: {
      onReady?: (e: { target: typeof player }) => void;
      onError?: (e: { data: number }) => void;
      onStateChange?: (e: { data: number; target: typeof player }) => void;
      onAutoplayBlocked?: () => void;
    } = {};
    const opts: unknown[] = [];
    const YT = {
      Player: vi.fn(function (_el: HTMLElement, o: { events: typeof events }) {
        opts.push(o);
        events = o.events;
        return player;
      }),
    };
    return {
      player,
      opts,
      load: () => Promise.resolve(YT as never),
      ready: () => events.onReady?.({ target: player }),
      state: (n: number) => events.onStateChange?.({ data: n, target: player }),
      error: (n: number) => events.onError?.({ data: n }),
      blocked: () => events.onAutoplayBlocked?.(),
    };
  };

  it("plays the game's own music with no mini player when no playlist is set, and stops it when music is off", () => {
    const music = fakeMusic();
    const { rerender } = render(<BoardMusic on playlist={null} music={music} />);
    expect(music.set).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("region", { name: "Now playing" })).toBeNull();
    rerender(<BoardMusic on={false} playlist={null} music={music} />);
    expect(music.set).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("region", { name: "Now playing" })).toBeNull();
  });

  it("plays the host's playlist quietly in the mini player, with the song, artist, pause and next", async () => {
    const music = fakeMusic();
    const yt = fakeYouTube();
    render(<BoardMusic on playlist={PL} music={music} load={yt.load} />);
    expect(music.set).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("region", { name: "Now playing" })).toBeTruthy();
    await act(async () => {});
    expect(yt.opts[0]).toMatchObject({ host: "https://www.youtube-nocookie.com", playerVars: { listType: "playlist", list: PL } });
    act(() => yt.ready());
    expect(yt.player.setVolume).toHaveBeenCalledWith(PLAYLIST_VOLUME);
    expect(yt.player.playVideo).toHaveBeenCalled();
    act(() => yt.state(1));
    const np = screen.getByRole("region", { name: "Now playing" });
    expect(np.textContent).toContain("Tadhana");
    expect(np.textContent).toContain("Up Dharma Down");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(yt.player.pauseVideo).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Next song" }));
    expect(yt.player.nextVideo).toHaveBeenCalled();
  });

  it("starts with the song in the host's link and never shuffles", async () => {
    const yt = fakeYouTube();
    render(<BoardMusic on playlist={PL} song="dQw4w9WgXcQ" music={fakeMusic()} load={yt.load} />);
    await act(async () => {});
    act(() => yt.ready());
    expect(yt.opts[0]).toMatchObject({ videoId: "dQw4w9WgXcQ", playerVars: { list: PL } });
  });

  it("says so, on the board and the host's phone, when YouTube won't play the host's song here", async () => {
    const yt = fakeYouTube();
    const onReport = vi.fn();
    render(<BoardMusic on playlist={PL} song="dQw4w9WgXcQ" music={fakeMusic()} load={yt.load} onReport={onReport} />);
    await act(async () => {});
    act(() => yt.ready());
    act(() => void yt.error(150));
    act(() => yt.state(1));
    expect(screen.getByText(SKIPPED)).toBeTruthy();
    expect(onReport).toHaveBeenLastCalledWith(expect.objectContaining({ title: "Tadhana", skipped: true }));
    render(<HostMusic music={{ on: true, playlist: PL }} send={vi.fn()} nowPlaying={{ title: "Tadhana", artist: "", playing: true, needsTap: false, skipped: true }} />);
    expect(screen.getAllByText(SKIPPED)).toHaveLength(2);
  });

  it("music off keeps the player and the song, without sound, and says so", async () => {
    const yt = fakeYouTube();
    const music = fakeMusic();
    const view = (on: boolean) => <BoardMusic on={on} playlist={PL} level={7} music={music} load={yt.load} />;
    const { rerender } = render(view(true));
    await act(async () => {});
    act(() => yt.ready());
    rerender(view(false));
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole("region", { name: "Now playing" }).textContent).toContain("Music is off");
    expect(yt.player.pauseVideo).not.toHaveBeenCalled();
    act(() => setDucked(true));
    act(() => setDucked(false));
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(0);
    expect(music.set).not.toHaveBeenCalledWith(true);
    rerender(view(true));
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(58);
    expect(screen.queryByText(/Music is off/)).toBeNull();
    expect(yt.opts).toHaveLength(1);
  });

  it("changes how loud YouTube plays without starting the song over, also during a tip", async () => {
    const yt = fakeYouTube();
    const music = fakeMusic();
    const view = (level?: number) => <BoardMusic on playlist={PL} level={level} music={music} load={yt.load} />;
    const { rerender } = render(view());
    await act(async () => {});
    act(() => yt.ready());
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(PLAYLIST_VOLUME);
    rerender(view(10));
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(99);
    act(() => setDucked(true));
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(30);
    act(() => setDucked(false));
    rerender(view(1));
    expect(yt.player.setVolume).toHaveBeenLastCalledWith(3);
    expect(music.setLevel).toHaveBeenLastCalledWith(1);
    expect(yt.opts).toHaveLength(1);
    expect(yt.player.destroy).not.toHaveBeenCalled();
  });

  it("goes on after a spoken tip when the TV stopped the song for it, but not when someone paused it", async () => {
    const yt = fakeYouTube();
    render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} />);
    await act(async () => {});
    act(() => yt.ready());
    act(() => yt.state(1));
    yt.player.playVideo.mockClear();
    act(() => yt.state(2));
    act(() => setDucked(true));
    act(() => setDucked(false));
    expect(yt.player.playVideo).toHaveBeenCalledTimes(1);
    act(() => yt.state(1));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    act(() => yt.state(2));
    act(() => setDucked(true));
    act(() => setDucked(false));
    expect(yt.player.playVideo).toHaveBeenCalledTimes(1);
  });

  it("skips a song that can't play on the board and keeps the playlist going", async () => {
    const music = fakeMusic();
    const yt = fakeYouTube();
    render(<BoardMusic on playlist={PL} music={music} load={yt.load} />);
    await act(async () => {});
    act(() => yt.ready());
    act(() => void yt.error(150));
    expect(yt.player.nextVideo).toHaveBeenCalledTimes(1);
    expect(yt.player.destroy).not.toHaveBeenCalled();
    expect(screen.getByRole("region", { name: "Now playing" })).toBeTruthy();
  });

  describe("a song that breaks while it plays (toshiba-feedback)", () => {
    const playing = async (at = 48.4) => {
      clearSkips();
      forgetPlace();
      const yt = fakeYouTube();
      const p = Object.assign(yt.player, { getPlaylist: () => ["a", "b", "c"], getPlaylistIndex: () => 1, getCurrentTime: () => at, getDuration: () => 240, loadPlaylist: vi.fn(), cuePlaylist: vi.fn() });
      render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} />);
      await act(async () => {});
      act(() => yt.ready());
      act(() => void yt.state(1));
      return { yt, p };
    };

    it("plays it again from the second it stopped, once", async () => {
      const { yt, p } = await playing();
      act(() => void yt.error(5));
      expect(p.loadPlaylist).toHaveBeenCalledWith(["a", "b", "c"], 1, 48);
      expect(p.nextVideo).not.toHaveBeenCalled();
      act(() => void yt.state(1));
      act(() => void yt.error(5));
      expect(p.loadPlaylist).toHaveBeenCalledTimes(1);
      expect(p.nextVideo).toHaveBeenCalledTimes(1);
    });

    it("skips at once a song whose owner blocks it, as before", async () => {
      const { yt, p } = await playing();
      act(() => void yt.error(150));
      expect(p.loadPlaylist).not.toHaveBeenCalled();
      expect(p.nextVideo).toHaveBeenCalledTimes(1);
    });

    it("lists the skip in Settings, with the second and why", async () => {
      const { yt } = await playing();
      act(() => void yt.error(5));
      act(() => void yt.state(1));
      act(() => void yt.error(5));
      cleanup();
      render(<BoardControls sound={2} onSound={vi.fn()} level="full" onLevel={vi.fn()} soundBlocked={false} onUnlock={vi.fn()} music={2} onMusic={vi.fn()} />);
      fireEvent.click(screen.getByRole("button", { name: "Settings" }));
      expect(screen.getByText("Tadhana").parentElement!.textContent).toBe("Tadhana stopped at 0:48. YouTube could not keep playing it on this TV.");
    });

    it("lists a song that ended well before its end, but not one skipped by hand", async () => {
      const { yt } = await playing(52);
      act(() => void yt.state(0));
      expect(skipped()).toEqual([{ title: "Tadhana", at: 52, why: EARLY_END }]);
      clearSkips();
      fireEvent.click(screen.getByRole("button", { name: "Next song" }));
      act(() => void yt.state(0));
      expect(skipped()).toEqual([]);
    });

    it("says when nothing was skipped", () => {
      clearSkips();
      render(<BoardControls sound={2} onSound={vi.fn()} level="full" onLevel={vi.fn()} soundBlocked={false} onUnlock={vi.fn()} music={2} onMusic={vi.fn()} />);
      fireEvent.click(screen.getByRole("button", { name: "Settings" }));
      expect(screen.getByText("No songs were skipped")).toBeTruthy();
    });
  });

  it("gives way to the game's music, and hides the mini player, when several songs in a row can't play", async () => {
    const music = fakeMusic();
    const yt = fakeYouTube();
    render(<BoardMusic on playlist={PL} music={music} load={yt.load} />);
    await act(async () => {});
    act(() => yt.ready());
    for (let i = 0; i < MAX_SKIPS; i++) act(() => void yt.error(150));
    expect(screen.queryByRole("region", { name: "Now playing" })).toBeNull();
    expect(music.set).toHaveBeenLastCalledWith(true);
    expect(yt.player.destroy).toHaveBeenCalled();
  });

  it("titles the mini player Marikina Medley and tells the host's phone what plays", async () => {
    const yt = fakeYouTube();
    const onReport = vi.fn();
    render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} onReport={onReport} />);
    await act(async () => {});
    act(() => yt.ready());
    act(() => yt.state(1));
    expect(screen.getByRole("region", { name: "Now playing" }).textContent).toContain(PLAYLIST_TITLE);
    expect(onReport).toHaveBeenLastCalledWith({ title: "Tadhana", artist: "Up Dharma Down", playing: true, needsTap: false });
  });

  it("does what the host's phone asks: pause, play, next and previous", async () => {
    const yt = fakeYouTube();
    const { rerender } = render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} command={null} />);
    await act(async () => {});
    act(() => yt.ready());
    rerender(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} command={{ cmd: "pause", n: 1 }} />);
    expect(yt.player.pauseVideo).toHaveBeenCalledTimes(1);
    rerender(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} command={{ cmd: "next", n: 2 }} />);
    expect(yt.player.nextVideo).toHaveBeenCalledTimes(1);
    rerender(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} command={{ cmd: "next", n: 2 }} />);
    expect(yt.player.nextVideo).toHaveBeenCalledTimes(1);
    rerender(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} command={{ cmd: "previous", n: 3 }} />);
    expect(yt.player.previousVideo).toHaveBeenCalledTimes(1);
  });

  it("starts muted when the browser blocks sound, says to tap the board, and a tap turns the sound on", async () => {
    vi.useFakeTimers();
    try {
      const yt = fakeYouTube();
      const onReport = vi.fn();
      render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} onReport={onReport} />);
      await act(async () => {});
      act(() => yt.ready());
      act(() => void vi.advanceTimersByTime(AUTOPLAY_WAIT_MS));
      expect(yt.player.mute).toHaveBeenCalled();
      expect(screen.getByRole("status").textContent).toContain("Tap the board");
      expect(onReport).toHaveBeenLastCalledWith(expect.objectContaining({ needsTap: true }));
      act(() => void window.dispatchEvent(new Event("pointerdown")));
      expect(yt.player.unMute).toHaveBeenCalled();
      expect(screen.queryByText(/Tap the board/)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not mute when the playlist started with sound", async () => {
    vi.useFakeTimers();
    try {
      const yt = fakeYouTube();
      render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} />);
      await act(async () => {});
      act(() => yt.ready());
      act(() => yt.state(1));
      act(() => void vi.advanceTimersByTime(AUTOPLAY_WAIT_MS));
      expect(yt.player.mute).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not mute a song that a slow TV needs several seconds for", async () => {
    vi.useFakeTimers();
    try {
      const yt = fakeYouTube();
      render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} />);
      await act(async () => {});
      act(() => yt.ready());
      act(() => yt.state(3));
      act(() => void vi.advanceTimersByTime(8000));
      act(() => yt.state(1));
      act(() => void vi.advanceTimersByTime(AUTOPLAY_WAIT_MS));
      expect(yt.player.mute).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("when YouTube says sound is blocked, turns it on by itself once someone has used the page, else asks for a tap", async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, "userActivation", { configurable: true, value: { hasBeenActive: true } });
    try {
      for (const allowed of [true, false]) {
        const yt = fakeYouTube();
        const { unmount } = render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} />);
        await act(async () => {});
        act(() => yt.ready());
        act(() => yt.blocked());
        expect(yt.player.mute).toHaveBeenCalledTimes(1);
        expect(screen.getByText(/Tap the board/)).toBeTruthy();
        act(() => yt.state(1));
        expect(yt.player.unMute).toHaveBeenCalledTimes(1);
        yt.player.getPlayerState.mockReturnValue(allowed ? 1 : 2);
        act(() => void vi.advanceTimersByTime(SOUND_CHECK_MS));
        expect(!!screen.queryByText(/Tap the board/)).toBe(!allowed);
        // Refused: it plays muted again, and does not keep trying.
        expect(yt.player.mute).toHaveBeenCalledTimes(allowed ? 1 : 2);
        act(() => yt.state(1));
        expect(yt.player.unMute).toHaveBeenCalledTimes(1);
        unmount();
      }
    } finally {
      Reflect.deleteProperty(navigator, "userActivation");
      vi.useRealTimers();
    }
  });

  it("goes on at the same song and second on the game's next screen, and stays paused if it was", async () => {
    const at = { getPlaylist: () => ["a", "b", "c"], getPlaylistIndex: () => 1, getCurrentTime: () => 61.7 };
    const screenOf = async (playlist = PL, command: { cmd: "pause"; n: number } | null = null) => {
      const yt = fakeYouTube();
      const more = Object.assign(yt.player, at, { loadPlaylist: vi.fn(), cuePlaylist: vi.fn() });
      const view = (c: typeof command) => <BoardMusic on playlist={playlist} song="lmpb0f3guVw" music={fakeMusic()} load={yt.load} command={c} />;
      const { unmount, rerender } = render(view(null));
      await act(async () => {});
      act(() => yt.ready());
      act(() => yt.state(1));
      if (command) rerender(view(command));
      return { yt, player: more, unmount };
    };
    forgetPlace();
    const qr = await screenOf();
    expect(qr.yt.opts[0]).toMatchObject({ videoId: "lmpb0f3guVw" });
    expect(qr.player.loadPlaylist).not.toHaveBeenCalled();
    qr.unmount();
    const game = await screenOf(PL, { cmd: "pause", n: 1 });
    expect(game.yt.opts[0]).not.toHaveProperty("videoId");
    expect(game.player.loadPlaylist).toHaveBeenCalledWith(["a", "b", "c"], 1, 61);
    game.unmount();
    const paused = await screenOf();
    expect(paused.player.cuePlaylist).toHaveBeenCalledWith(["a", "b", "c"], 1, 61);
    expect(paused.player.loadPlaylist).not.toHaveBeenCalled();
    paused.unmount();
    // Another link, or the same one after the host took it away, starts from its beginning.
    const other = await screenOf("PLanotherone1234");
    expect(other.player.loadPlaylist).not.toHaveBeenCalled();
    other.unmount();
    forgetPlace();
    const again = await screenOf("PLanotherone1234");
    expect(again.player.loadPlaylist).not.toHaveBeenCalled();
    again.unmount();
    forgetPlace();
  });

  it("on a TV puts a paused player away, and Play or Next brings it back at the same place", async () => {
    vi.useFakeTimers();
    const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Linux; NetCast; U) Chrome/120.0.0.0 Safari/537.36 SmartTV/10.0 Colt/2.0");
    const yt = fakeYouTube();
    const p = Object.assign(yt.player, { getPlaylist: () => ["a", "b", "c"], getPlaylistIndex: () => 2, getCurrentTime: () => 61.7, loadPlaylist: vi.fn(), cuePlaylist: vi.fn() });
    const view = (cmd: "play" | "next" | "pause", n: number) => <BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} command={{ cmd, n }} />;
    const { rerender, unmount } = render(view("play", 0));
    await act(async () => {});
    act(() => yt.ready());
    act(() => yt.state(1));
    rerender(view("pause", 1));
    act(() => yt.state(2));
    // A short pause keeps the player.
    act(() => void vi.advanceTimersByTime(PUT_AWAY_MS - 1));
    expect(p.destroy).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(p.destroy).toHaveBeenCalledTimes(1);
    expect(document.querySelector("[data-awake-spot]")).toBeTruthy();
    const box = screen.getByLabelText("Now playing").textContent;
    expect(box).toContain("Tadhana");
    expect(box).toContain("Paused");
    rerender(view("play", 2));
    await act(async () => {});
    act(() => yt.ready());
    expect(p.loadPlaylist).toHaveBeenLastCalledWith(["a", "b", "c"], 2, 61);
    expect(document.querySelector("[data-awake-spot]")).toBeNull();
    // Paused again, then Next: the list starts over after its last song.
    act(() => yt.state(1));
    act(() => yt.state(2));
    act(() => void vi.advanceTimersByTime(PUT_AWAY_MS));
    expect(p.destroy).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Next song" }));
    await act(async () => {});
    act(() => yt.ready());
    expect(p.loadPlaylist).toHaveBeenLastCalledWith(["a", "b", "c"], 0, 0);
    unmount();
    forgetPlace();
    ua.mockRestore();
    vi.useRealTimers();
  });

  it("on a laptop a paused player stays where it is", async () => {
    vi.useFakeTimers();
    const yt = fakeYouTube();
    const { unmount } = render(<BoardMusic on playlist={PL} music={fakeMusic()} load={yt.load} />);
    await act(async () => {});
    act(() => yt.ready());
    act(() => yt.state(1));
    act(() => yt.state(2));
    act(() => void vi.advanceTimersByTime(PUT_AWAY_MS * 3));
    expect(yt.player.destroy).not.toHaveBeenCalled();
    unmount();
    forgetPlace();
    vi.useRealTimers();
  });

  it("falls back when YouTube can't be reached at all", async () => {
    const music = fakeMusic();
    render(<BoardMusic on playlist={PL} music={music} load={() => Promise.reject(new Error("offline"))} />);
    await act(async () => {});
    expect(music.set).toHaveBeenLastCalledWith(true);
  });
});
