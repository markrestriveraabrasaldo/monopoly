import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generate, hashOf, MODEL_ID, request, TL_MODEL_ID, VOICE_ID, type Deps, type Manifest } from "../voice.ts";

const KEY = "sk_test_not_a_real_key_0123456789";

function fakeDeps(manifest: Manifest = {}, fail: number | null = null) {
  const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
  const files = new Map<string, Uint8Array>();
  const said: string[] = [];
  let saved: Manifest = structuredClone(manifest);
  const deps: Deps = {
    async post(url, headers, body) {
      calls.push({ url, headers, body });
      if (fail !== null && calls.length === fail) throw new Error(`ElevenLabs answered 401 for key ${KEY}`);
      return new Uint8Array(4000);
    },
    readManifest: async () => structuredClone(saved),
    writeFile: async (p, b) => void files.set(p, b),
    writeManifest: async (m) => void (saved = structuredClone(m)),
    say: (t) => void said.push(t),
  };
  return { deps, calls, files, said, saved: () => saved };
}

const lines = [
  { id: "goal-1", en: "Welcome!", tl: "Maligayang pagdating!", mood: "excited" as const },
  { id: "goal-2", en: "Everyone starts with cash.", tl: "Bawat isa ay may pera." },
];

describe("tutorial voice generator (add-voice-tutorial 2.3)", () => {
  it("makes every line in both languages with Bella, the Tagalog ones with their mood, and writes a manifest", async () => {
    const f = fakeDeps();
    const r = await generate(lines, KEY, f.deps);
    expect(r).toEqual({ made: 4, skipped: 0, chars: 8 + 26 + (21 + 10) + (22 + 11) });
    expect(f.calls).toHaveLength(4);
    expect(f.calls[0]!.url).toBe(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_22050_32`);
    expect(JSON.parse(f.calls[0]!.body)).toEqual({ text: "Welcome!", model_id: MODEL_ID });
    expect(JSON.parse(f.calls[2]!.body)).toEqual({ text: "[excited] Maligayang pagdating!", model_id: TL_MODEL_ID });
    expect(JSON.parse(f.calls[3]!.body).text).toBe("[friendly] Bawat isa ay may pera.");
    expect([...f.files.keys()].sort()).toEqual(["en/goal-1.mp3", "en/goal-2.mp3", "tl/goal-1.mp3", "tl/goal-2.mp3"]);
    expect(f.saved()["tl/goal-1"]).toEqual({ hash: hashOf("tl", lines[0]!), bytes: 4000, seconds: 1 });
  });

  it("skips unchanged lines and only remakes the line whose text changed", async () => {
    const first = fakeDeps();
    await generate(lines, KEY, first.deps);
    const again = fakeDeps(first.saved());
    const changed = [lines[0]!, { ...lines[1]!, tl: "Bawat isa ay nagsisimula sa pera." }];
    const r = await generate(changed, KEY, again.deps);
    expect(r.made).toBe(1);
    expect(r.skipped).toBe(3);
    expect(again.calls.map((c) => JSON.parse(c.body).text)).toEqual(["[friendly] Bawat isa ay nagsisimula sa pera."]);
  });

  it("remakes a Tagalog line when only its mood changes, and leaves the English one alone", () => {
    const happy = { ...lines[0]!, mood: "happy" as const };
    expect(hashOf("tl", happy)).not.toBe(hashOf("tl", lines[0]!));
    expect(hashOf("en", happy)).toBe(hashOf("en", lines[0]!));
    expect(request("en", happy).text).toBe("Welcome!");
  });

  it("sends the spelled-out sound of a word when a line has one, and remakes the line when only that changes", () => {
    const said = { ...lines[1]!, tlSay: "/baˈwat/ isa ay may pera." };
    expect(request("tl", said).text).toBe("[friendly] /baˈwat/ isa ay may pera.");
    expect(request("en", said)).toEqual(request("en", lines[1]!));
    expect(hashOf("tl", said)).not.toBe(hashOf("tl", lines[1]!));
  });

  it("the command reads the real script, and every line in it is recorded as written", () => {
    const out = execFileSync(process.execPath, [fileURLToPath(new URL("../generate.ts", import.meta.url)), "--dry-run"], { encoding: "utf8" });
    expect(out).toBe("0 lines would be made, 0 characters:\n");
  });

  it("drops lines that left the script from the manifest", async () => {
    const first = fakeDeps();
    await generate(lines, KEY, first.deps);
    const again = fakeDeps(first.saved());
    await generate([lines[0]!], KEY, again.deps);
    expect(Object.keys(again.saved()).sort()).toEqual(["en/goal-1", "tl/goal-1"]);
  });

  it("the key goes only in the request header: never in a file, the manifest, a message or an error", async () => {
    const f = fakeDeps({}, 3);
    const err = await generate(lines, KEY, f.deps).catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).not.toContain(KEY);
    expect((err as Error).message).toContain("Could not make");
    expect(f.calls.every((c) => c.headers["xi-api-key"] === KEY && !c.url.includes(KEY) && !c.body.includes(KEY))).toBe(true);
    expect(JSON.stringify(f.saved())).not.toContain(KEY);
    expect(f.said.join("\n")).not.toContain(KEY);
    for (const b of f.files.values()) expect(Buffer.from(b).toString("latin1")).not.toContain(KEY);
    // What was made before the failure is kept.
    expect(Object.keys(f.saved())).toHaveLength(2);
  });
});
