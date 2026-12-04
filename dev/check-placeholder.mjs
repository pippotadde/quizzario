// Fails (exit 1) if a file under <dir> still contains the contact email placeholder.
// Usage: node dev/check-placeholder.mjs <dir>
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PLACEHOLDER = "[email da inserire]";

/** Paths of the files under `dir` (recursive) that contain the placeholder. */
export function findPlaceholder(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...findPlaceholder(path));
    else if (readFileSync(path, "utf8").includes(PLACEHOLDER)) found.push(path);
  }
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: node dev/check-placeholder.mjs <dir>");
    process.exit(2);
  }
  const found = findPlaceholder(dir);
  for (const f of found) console.error(`${f}: contact email placeholder ${PLACEHOLDER}`);
  process.exit(found.length ? 1 : 0);
}
