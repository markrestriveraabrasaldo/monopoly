// Fails the build when the web app's compressed download grows past the budget.
// Usage: node scripts/check-size.mjs <dist dir> [limit in KB]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const dir = process.argv[2] ?? "dist";
const limitKb = Number(process.argv[3] ?? 500);
/** Already-compressed formats count at their real size; text is counted after gzip. */
const PRECOMPRESSED = /\.(woff2?|png|jpe?g|webp|avif|gif|mp3|ogg)$/i;

function walk(d) {
  return readdirSync(d).flatMap((name) => {
    const p = join(d, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

let files;
try {
  files = walk(dir);
} catch {
  console.error(`check-size: cannot read ${dir}`);
  process.exit(2);
}
// The tutorial's voice files load only when the tutorial or a tip plays, so they have their own budget.
const TUTORIAL = /[\\/]tutorial[\\/]/;
const TUTORIAL_LIMIT_KB = 5 * 1024;
const voice = files.filter((p) => TUTORIAL.test(p));
const voiceBytes = voice.reduce((n, p) => n + statSync(p).size, 0);
if (voice.length) process.stdout.write(`check-size: tutorial voice ${((voiceBytes / 1024) | 0)} KB in ${voice.length} files (limit ${TUTORIAL_LIMIT_KB} KB)\n`);
if (voiceBytes > TUTORIAL_LIMIT_KB * 1024) {
  console.error("check-size: the tutorial voice files are over their 5 MB budget");
  process.exit(1);
}
files = files.filter((p) => !TUTORIAL.test(p));
const rows = files.map((p) => ({ p, bytes: PRECOMPRESSED.test(p) ? statSync(p).size : gzipSync(readFileSync(p)).length }));
const total = rows.reduce((n, r) => n + r.bytes, 0);
const kb = (n) => (n / 1024).toFixed(1);
for (const r of rows.sort((a, b) => b.bytes - a.bytes).slice(0, 8)) process.stdout.write(`  ${kb(r.bytes).padStart(7)} KB  ${r.p}\n`);
process.stdout.write(`check-size: ${kb(total)} KB compressed in ${rows.length} files (limit ${limitKb} KB)\n`);
if (total > limitKb * 1024) {
  console.error(`check-size: over the ${limitKb} KB budget by ${kb(total - limitKb * 1024)} KB`);
  process.exit(1);
}
