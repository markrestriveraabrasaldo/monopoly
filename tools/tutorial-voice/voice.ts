/**
 * Makes the voice tutorial's audio: one MP3 per line and language, from the script in the web app. Only lines
 * whose text changed since the last run are sent (the free plan allows about 10,000 characters a month). The
 * key is read by the caller and passed in; this module never prints, logs or writes it.
 */
import { createHash } from "node:crypto";

export const VOICE_ID = "hpp4J3VqNfWAUOO0d1Us"; // Bella, a built-in ElevenLabs voice
export const MODEL_ID = "eleven_multilingual_v2";
export const OUTPUT_FORMAT = "mp3_22050_32";
const KBPS = 32;
const API = "https://api.elevenlabs.io/v1/text-to-speech";

/** The Tagalog lines use the model that can be told how to sound: a tag such as [excited] at the start of the text. */
export const TL_MODEL_ID = "eleven_v4";

export type Lang = "en" | "tl";
export type Mood = "happy" | "excited" | "sad";
export interface ScriptLine {
  id: string;
  en: string;
  tl: string;
  /** Sent instead of `tl` when the voice needs a word spelled out by sound. */
  tlSay?: string;
  mood?: Mood;
}

/** What is sent for one line. The tag is only a direction: it is not spoken and never shows in the caption. */
export function request(lang: Lang, line: ScriptLine): { text: string; model_id: string } {
  return lang === "en" ? { text: line.en, model_id: MODEL_ID } : { text: `[${line.mood ?? "friendly"}] ${line.tlSay ?? line.tl}`, model_id: TL_MODEL_ID };
}

export interface ManifestEntry {
  hash: string;
  bytes: number;
  seconds: number;
}
/** "en/goal-1" → what was generated for it. */
export type Manifest = Record<string, ManifestEntry>;

export interface Deps {
  /** POSTs JSON and returns the response body as bytes, or throws with the status. */
  post(url: string, headers: Record<string, string>, body: string): Promise<Uint8Array>;
  readManifest(): Promise<Manifest>;
  writeFile(path: string, bytes: Uint8Array): Promise<void>;
  writeManifest(m: Manifest): Promise<void>;
  /** Lines the user sees; never given the key. */
  say(text: string): void;
}

export const hashOf = (lang: Lang, line: ScriptLine) => {
  const { text, model_id } = request(lang, line);
  return createHash("sha256").update(`${VOICE_ID}|${model_id}|${OUTPUT_FORMAT}|${lang}|${text}`).digest("hex").slice(0, 16);
};

/** The lines whose audio is missing or out of date. */
export function plan(lines: ScriptLine[], manifest: Manifest): { lang: Lang; line: ScriptLine; key: string; hash: string }[] {
  const out = [];
  for (const lang of ["en", "tl"] as const)
    for (const line of lines) {
      const key = `${lang}/${line.id}`;
      const hash = hashOf(lang, line);
      if (manifest[key]?.hash !== hash) out.push({ lang, line, key, hash });
    }
  return out;
}

/** Generates what is missing or changed, saving the manifest after each file so a stop loses nothing. */
export async function generate(lines: ScriptLine[], key: string, deps: Deps): Promise<{ made: number; skipped: number; chars: number }> {
  const manifest = await deps.readManifest();
  // Entries for lines that no longer exist are dropped.
  const wanted = new Set(lines.flatMap((l) => [`en/${l.id}`, `tl/${l.id}`]));
  const gone = Object.keys(manifest).filter((k) => !wanted.has(k));
  for (const k of gone) delete manifest[k];
  if (gone.length) await deps.writeManifest(manifest);
  const todo = plan(lines, manifest);
  const chars = todo.reduce((n, t) => n + request(t.lang, t.line).text.length, 0);
  deps.say(`${todo.length} of ${wanted.size} lines to make (${chars} characters); ${wanted.size - todo.length} unchanged.`);
  let made = 0;
  for (const t of todo) {
    let bytes: Uint8Array;
    try {
      bytes = await deps.post(`${API}/${VOICE_ID}?output_format=${OUTPUT_FORMAT}`, { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" }, JSON.stringify(request(t.lang, t.line)));
    } catch (err) {
      // The error never carries the key: only our own message and the status. No cause, since it could hold the key.
      // eslint-disable-next-line preserve-caught-error
      throw new Error(`Could not make ${t.key}: ${err instanceof Error ? err.message.replaceAll(key, "[key]") : "request failed"}`);
    }
    await deps.writeFile(`${t.key}.mp3`, bytes);
    manifest[t.key] = { hash: t.hash, bytes: bytes.length, seconds: Math.round(((bytes.length * 8) / (KBPS * 1000)) * 10) / 10 };
    await deps.writeManifest(manifest);
    made++;
    deps.say(`made ${t.key}`);
  }
  return { made, skipped: wanted.size - todo.length, chars };
}
