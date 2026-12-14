// Fails the build if the web app's files name the voice service's address, its key header, or anything shaped
// like its key. The tutorial audio is made on the developer's machine; the game never talks to the service.
// Usage: node scripts/check-secrets.mjs <dist dir>
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const FORBIDDEN = [/api\.elevenlabs\.io/i, /xi-api-key/i, /\bsk_[0-9a-f]{32,}\b/i];
const TEXT = /\.(html|js|mjs|css|json|txt|svg|map|webmanifest)$/i;

function walk(d) {
  return readdirSync(d).flatMap((name) => {
    const p = join(d, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** The files under `dir` that contain a forbidden pattern. */
export function findSecrets(dir) {
  return walk(dir)
    .filter((p) => TEXT.test(p))
    .filter((p) => {
      const s = readFileSync(p, "utf8");
      return FORBIDDEN.some((re) => re.test(s));
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.argv[2] ?? "dist";
  const bad = findSecrets(dir);
  if (bad.length) {
    console.error(`check-secrets: the build mentions the voice service's address or key in: ${bad.join(", ")}`);
    process.exit(1);
  }
  process.stdout.write("check-secrets: no voice service address or key in the build\n");
}
