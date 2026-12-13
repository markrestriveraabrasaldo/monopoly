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
const rows = files.map((p) => ({ p, bytes: PRECOMPRESSED.test(p) ? statSync(p).size : gzipSync(readFileSync(p)).length }));
const total = rows.reduce((n, r) => n + r.bytes, 0);
const kb = (n) => (n / 1024).toFixed(1);
for (const r of rows.sort((a, b) => b.bytes - a.bytes).slice(0, 8)) process.stdout.write(`  ${kb(r.bytes).padStart(7)} KB  ${r.p}\n`);
process.stdout.write(`check-size: ${kb(total)} KB compressed in ${rows.length} files (limit ${limitKb} KB)\n`);
if (total > limitKb * 1024) {
  console.error(`check-size: over the ${limitKb} KB budget by ${kb(total - limitKb * 1024)} KB`);
  process.exit(1);
}
