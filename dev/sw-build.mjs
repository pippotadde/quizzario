// Service worker of the web build: src/sw/sw.ts bundled on its own (IIFE) and written as dist/web/sw.js
// at the end of the web build, with the shell file list, the content list and the version prepended.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "vite";

/** @typedef {{ version: string, shell: string[], content: string[] }} SwConfig */

/** Bundles src/sw/sw.ts as one IIFE script; throws if any import or export is left. */
export async function buildSwCode(root) {
  const out = await build({
    configFile: false,
    root,
    logLevel: "silent",
    publicDir: false,
    build: {
      write: false,
      minify: true,
      lib: { entry: resolve(root, "src/sw/sw.ts"), formats: ["iife"], name: "qzsw" },
    },
  });
  const outputs = (Array.isArray(out) ? out : [out]).flatMap((o) => o.output);
  const chunks = outputs.filter((o) => o.type === "chunk");
  if (chunks.length !== 1) throw new Error(`sw-build: expected one chunk, got ${chunks.length}`);
  const code = chunks[0].code;
  if (/(^|[;{}\n])\s*(import|export)\s/.test(code)) throw new Error("sw-build: import/export left in the service worker");
  return code;
}

/** Output files (relative, with "/"), recursively. */
function walk(dir, prefix = "") {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((e) => {
    const rel = prefix ? prefix + "/" + e.name : e.name;
    return e.isDirectory() ? walk(dir, rel) : [rel];
  });
}

/** URL path of an output file: index.html is "/", other pages lose ".html". */
function urlPath(rel) {
  if (rel === "index.html") return "/";
  return "/" + rel.replace(/\.html$/, "");
}

/** Shell files as { url, rel } (everything but _headers, sw.js, source maps and content), sorted by url. */
function shellEntries(outDir) {
  return walk(outDir)
    .filter((f) => f !== "_headers" && f !== "sw.js" && !f.endsWith(".map") && !f.startsWith("content/"))
    .map((rel) => ({ url: urlPath(rel), rel }))
    .sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));
}

/** The shell: URL paths to precache, sorted. */
export function shellFiles(outDir) {
  return shellEntries(outDir).map((e) => e.url);
}

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** @returns {SwConfig} */
export function swConfig(outDir) {
  const entries = shellEntries(outDir);
  const content = walk(outDir)
    .filter((f) => f.startsWith("content/"))
    .map((f) => "/" + f)
    .sort();
  const h = createHash("sha256");
  for (const { url, rel } of entries) h.update(url + "\0" + sha256(readFileSync(join(outDir, rel))) + "\n");
  return { version: h.digest("hex").slice(0, 16), shell: entries.map((e) => e.url), content };
}

/** The sw.js file: the config as self.__QZ_SW__, then the bundled code. */
export function swSource(cfg, code) {
  return "self.__QZ_SW__=" + JSON.stringify(cfg) + ";\n" + code;
}
