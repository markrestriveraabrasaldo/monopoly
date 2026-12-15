/**
 * Run on the developer's machine only: `pnpm --filter @mte/tutorial-voice generate`.
 * Reads the ElevenLabs key from ~/.elevenlabs-key (a private file, never committed), makes the audio for any new
 * or changed tutorial line, and writes it to apps/web/public/tutorial/<lang>/<id>.mp3 with a manifest.json.
 * Add --dry-run to see what would be made without calling ElevenLabs.
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate, plan, request, type Manifest } from "./voice.ts";

// The script reads square numbers from the rules engine, whose files import each other without an extension.
registerHooks({
  resolve(name, context, next) {
    try {
      return next(name, context);
    } catch (err) {
      if (!name.startsWith(".")) throw err;
      return next(`${name}.ts`, context);
    }
  },
});
const { allLines } = await import("../../apps/web/src/tutorial/script.ts");

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "../../apps/web/public/tutorial");
const MANIFEST = join(OUT, "manifest.json");

async function readManifest(): Promise<Manifest> {
  try {
    return JSON.parse(await readFile(MANIFEST, "utf8")) as Manifest;
  } catch {
    return {};
  }
}

async function main() {
  const lines = allLines().map(({ id, en, tl, tlSay, mood }) => ({ id, en, tl, tlSay, mood }));
  if (process.argv.includes("--dry-run")) {
    const todo = plan(lines, await readManifest());
    process.stdout.write(`${todo.length} lines would be made, ${todo.reduce((n, t) => n + request(t.lang, t.line).text.length, 0)} characters:\n`);
    for (const t of todo) process.stdout.write(`  ${t.key}\n`);
    return;
  }
  const keyFile = join(homedir(), ".elevenlabs-key");
  const mode = (await stat(keyFile)).mode & 0o777;
  if (mode & 0o077) throw new Error("~/.elevenlabs-key must be readable by you only (chmod 600 ~/.elevenlabs-key).");
  const key = (await readFile(keyFile, "utf8")).trim();
  if (!key) throw new Error("~/.elevenlabs-key is empty.");
  const r = await generate(lines, key, {
    async post(url, headers, body) {
      const res = await fetch(url, { method: "POST", headers, body });
      if (!res.ok) throw new Error(`ElevenLabs answered ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    },
    readManifest,
    async writeFile(path, bytes) {
      const file = join(OUT, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, bytes);
    },
    async writeManifest(m) {
      const sorted = Object.fromEntries(Object.entries(m).sort(([a], [b]) => a.localeCompare(b)));
      await writeFile(MANIFEST, JSON.stringify(sorted, null, 2) + "\n");
    },
    say: (t) => process.stdout.write(t + "\n"),
  });
  process.stdout.write(`Done: ${r.made} made, ${r.skipped} unchanged, ${r.chars} characters used.\n`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : "failed");
  process.exitCode = 1;
});
