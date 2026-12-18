import type { Smoothness } from "../anim/motion";
import { median, SLOW_FRAME_MS, TRIM_FRAME_MS } from "../anim/motion";
import type { MotionLevel } from "../anim/plan";
import type { MotionReason } from "../board/useAnimatedBoard";

/** Plain words for the Screen check. Nothing here may hold a name, cash, the page address or a code. */

export const NOT_AVAILABLE = "Not available";

const BROWSERS: [RegExp, string][] = [
  [/SamsungBrowser\/(\d+)/, "Samsung Internet"],
  [/Edg\w*\/(\d+)/, "Edge"],
  [/OPR\/(\d+)/, "Opera"],
  [/Firefox\/(\d+)/, "Firefox"],
  [/Chrom(?:e|ium)\/(\d+)/, "Chrome"],
  [/Version\/(\d+).*Safari/, "Safari"],
];

const DEVICES: [RegExp, string][] = [
  [/Tizen ([\d.]+)/i, "Samsung TV (Tizen $1)"],
  [/Web0S|webOS/i, "LG TV (webOS)"],
  // What the browser of a 2024 LG TV says, although it runs webOS.
  [/NetCast/i, "LG TV"],
  [/Android TV|GoogleTV|BRAVIA/i, "Android TV"],
  [/\bAFT\w+/, "Fire TV"],
  [/Android ([\d.]+)/, "Android $1"],
  [/Macintosh/, "Mac"],
  [/Windows/, "Windows"],
  [/CrOS/, "Chromebook"],
  [/Linux/, "Linux"],
];

/** A television, as far as its browser says. */
export const isTv = (ua: string | undefined): boolean => /Tizen|NetCast|Web0S|webOS|Android TV|GoogleTV|BRAVIA|\bAFT\w+|SMART-TV|SmartTV/i.test(ua ?? "");

/** "Chrome 94 on Samsung TV (Tizen 6.0)", or what can be told of it. */
export function browserName(ua: string | undefined): string {
  if (!ua) return NOT_AVAILABLE;
  const b = BROWSERS.map(([re, name]) => ({ m: re.exec(ua), name })).find((x) => x.m);
  // Samsung TVs and others also carry the version of Chrome they are built on, which says what they can draw.
  const base = /Chrom(?:e|ium)\/(\d+)/.exec(ua)?.[1];
  const d = DEVICES.map(([re, name]) => ({ m: re.exec(ua), name })).find((x) => x.m);
  const browser = b ? `${b.name} ${b.m![1]}${base && b.name !== "Chrome" ? `, built on Chrome ${base}` : ""}` : "Unknown browser";
  return d ? `${browser} on ${d.name.replace("$1", d.m![1] ?? "")}` : browser;
}

export function screenSize(w: Partial<Pick<Window, "innerWidth" | "innerHeight" | "devicePixelRatio">>): string {
  if (!w.innerWidth || !w.innerHeight) return NOT_AVAILABLE;
  const ratio = w.devicePixelRatio;
  return `${w.innerWidth} by ${w.innerHeight}${ratio ? `, pixel ratio ${Math.round(ratio * 100) / 100}` : ""}`;
}

export const fps = (ms: number): number => Math.round(1000 / ms);

export type Verdict = "smooth" | "a little slow" | "too slow";
/** 40 frames a second or more looks smooth; below 25 the board starts reducing its motion. */
export const verdict = (typicalMs: number): Verdict => (typicalMs <= TRIM_FRAME_MS ? "smooth" : typicalMs <= SLOW_FRAME_MS ? "a little slow" : "too slow");

export function smoothnessText(s: Smoothness | null): string {
  if (!s) return "Nothing measured yet. Press Run test.";
  const v = verdict(s.typicalMs);
  return `${v === "smooth" ? "Running smoothly" : v === "a little slow" ? "A little slow" : "Too slow"}: ${fps(s.typicalMs)} frames a second, longest wait ${Math.round(s.slowestMs)} ms`;
}

export function motionText(level: MotionLevel, trimmed: boolean): string {
  if (level === "full") return trimmed ? "Full, with small extras left out" : "Full";
  return level === "simple" ? "Simple" : "Off";
}

export function reasonWords(r: MotionReason): string {
  const at = r.seen ? ` It measured ${fps(r.seen.typicalMs)} frames a second.` : "";
  if (r.why === "trimmed") return `The board left out small extras because this screen was slow.${at}`;
  if (r.why === "simple") return `The board switched to Simple because this screen was slow.${at}`;
  if (r.why === "chosen") return "Someone chose this level.";
  return "It has not changed since the board opened.";
}

/** Page features the board's look and motion rely on, in plain words. */
export function missingFeatures(): string[] | null {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") return null;
  const needs: [string, boolean][] = [
    ["sizes that follow the board", CSS.supports("width", "1cqw")],
    ["separate move and turn steps", CSS.supports("translate", "1px")],
    ["styles that react to what is inside", CSS.supports("selector(:has(a))")],
    ["outlines around drawings", CSS.supports("filter", "drop-shadow(0 0 1px #000)")],
    ["scripted animation", typeof Element.prototype.animate === "function"],
  ];
  return needs.filter(([, ok]) => !ok).map(([name]) => name);
}

/** The result of a list of frame times, or null when too few were seen (the screen was hidden). */
export function testResult(frames: readonly number[]): Smoothness | null {
  return frames.length < 5 ? null : { typicalMs: median(frames), slowestMs: Math.max(...frames) };
}
