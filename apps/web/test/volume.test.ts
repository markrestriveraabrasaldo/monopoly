import { NORMAL_LEVEL } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AudioLike } from "../src/sound/audio";
import { effectsOut, loudness, OVER_YOUTUBE, setEffectsLevel, setOverYouTube, softLimit, voiceOut } from "../src/sound/volume";

describe("how loud the game's own sounds are (easier-tv-use)", () => {
  afterEach(() => {
    setEffectsLevel(NORMAL_LEVEL);
    setOverYouTube(false);
  });
  const audio = () => ({ currentTime: 0, destination: {}, createGain: vi.fn(() => ({ gain: { setValueAtTime: vi.fn() }, connect: vi.fn() })) }) as unknown as AudioLike;
  const gain = (n: AudioNode) => (n as unknown as { gain: { setValueAtTime: ReturnType<typeof vi.fn> } }).gain.setValueAtTime.mock.lastCall![0] as number;

  it("is as before at the normal level, and gets louder with every step", () => {
    expect(loudness(NORMAL_LEVEL)).toBe(1);
    for (let n = 2; n <= 10; n++) expect(loudness(n)).toBeGreaterThan(loudness(n - 1));
  });

  it("makes the effects stronger while a YouTube song is heard, and never the voice", () => {
    const a = audio();
    setEffectsLevel(3);
    const before = gain(effectsOut(a));
    const voice = gain(voiceOut(a));
    setOverYouTube(true);
    expect(gain(effectsOut(a))).toBeCloseTo(before * OVER_YOUTUBE, 5);
    expect(gain(voiceOut(a))).toBe(voice);
    setOverYouTube(false);
    expect(gain(effectsOut(a))).toBe(before);
  });

  it("leaves normal effects as they are and keeps the strongest below the limit", () => {
    expect(softLimit(0.5)).toBe(0.5);
    expect(softLimit(-0.5)).toBe(-0.5);
    for (const x of [0.8, 1, 2, 10]) expect(softLimit(x)).toBeLessThanOrEqual(1);
    expect(softLimit(1)).toBeGreaterThan(softLimit(0.8));
  });

  it("changes effects and voice that play now, and never distorts the voice", () => {
    const a = audio();
    expect([gain(effectsOut(a)), gain(voiceOut(a))]).toEqual([1, 1]);
    setEffectsLevel(2);
    expect(gain(effectsOut(a))).toBeCloseTo(0.253, 2);
    expect(gain(voiceOut(a))).toBeCloseTo(0.253, 2);
    setEffectsLevel(10);
    expect(gain(effectsOut(a))).toBeCloseTo(2.83, 2);
    expect(gain(voiceOut(a))).toBe(1);
  });
});
