import { NORMAL_LEVEL } from "@mte/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AudioLike } from "../src/sound/audio";
import { effectsOut, loudness, setEffectsLevel, voiceOut } from "../src/sound/volume";

describe("how loud the game's own sounds are (easier-tv-use)", () => {
  afterEach(() => setEffectsLevel(NORMAL_LEVEL));
  const audio = () => ({ currentTime: 0, destination: {}, createGain: vi.fn(() => ({ gain: { setValueAtTime: vi.fn() }, connect: vi.fn() })) }) as unknown as AudioLike;
  const gain = (n: AudioNode) => (n as unknown as { gain: { setValueAtTime: ReturnType<typeof vi.fn> } }).gain.setValueAtTime.mock.lastCall![0] as number;

  it("is as before at the normal level, and gets louder with every step", () => {
    expect(loudness(NORMAL_LEVEL)).toBe(1);
    for (let n = 2; n <= 10; n++) expect(loudness(n)).toBeGreaterThan(loudness(n - 1));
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
