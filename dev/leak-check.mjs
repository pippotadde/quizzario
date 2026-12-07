// Leak checker: proves that no real content text (quizzes, chapters, exercises) is in a git history.
// Phrases = every window of 8 consecutive normalized words of every string value under the content dirs
// (JSON: string values, not keys; JS/TS: string literals and the literal pieces of template literals;
// any other file: its whole text). Every blob reachable from any ref and every commit message is
// normalized the same way and its 8-word windows are looked up in the phrase set (linear time).
//
//   node dev/leak-check.mjs --content <dir> [--content <dir>…] --repo <path> [--allow-path <prefix>…]
//
// Exit 0: no disallowed match; 1: at least one; 2: usage error (or no phrases, unreadable content/repo).
// A match is reported once per (blob path, phrase) — per (commit, phrase) for commit messages (path
// "<message>") and per (tag object, phrase) for annotated tag messages (path "<tag>", commit = tag SHA);
// neither is ever allowed by --allow-path; runs of
// overlapping matching windows are merged into one phrase. A blob is reported under EVERY path it has
// in any reachable commit, each with the oldest commit (in `git log --all --reverse` order) whose diff
// (against each parent, roots included) puts it at that path; a blob no commit tree holds (e.g. only
// tagged) falls back to its `git rev-list --objects --all` path and commit "unknown". A path is allowed
// when it is an --allow-path directory or lies under one (whole path segments). Each blob is also
// scanned after decoding \uXXXX escapes and HTML character references. Replace refs are ignored:
// the objects scanned are the ones a push sends.
import ts from "typescript";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const N = 8;
const MESSAGE = "<message>";
const TAG = "<tag>";
const TS_EXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const CHUNK_BYTES = 128 * 1024 * 1024; // cat-file --batch output read per spawn

/** NFC, lowercase, every non-letter/non-digit becomes a separator; returns the words. */
export function normalize(text) {
  return text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function addPhrases(text, file, phrases) {
  const w = normalize(text);
  for (let i = 0; i + N <= w.length; i++) {
    const p = w.slice(i, i + N).join(" ");
    if (!phrases.has(p)) phrases.set(p, file);
  }
}

// Each string is added both decoded and as written in the source (escapes like \n split words differently).
function stringsOfJson(code, file) {
  const out = [];
  const walk = v => {
    if (typeof v === "string") out.push(v, JSON.stringify(v).slice(1, -1));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  try { walk(JSON.parse(code)); } catch (e) { throw new Error(`Invalid JSON in ${file}: ${e.message}`); }
  return out;
}

function stringsOfTs(code, file) {
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const out = [];
  const visit = node => {
    if (ts.isStringLiteral(node)) out.push(node.text, node.getText(sf).slice(1, -1));
    else if (ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      out.push(node.text, node.rawText ?? node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

function filesUnder(dir) {
  const st = statSync(dir); // throws on a missing dir
  if (!st.isDirectory()) return [dir];
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === ".git" || name === "node_modules") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...filesUnder(p));
    else out.push(p);
  }
  return out;
}

/** phrase → content file it first comes from (files walked in sorted order, dirs in the given order). */
export function phrasesFrom(dirs) {
  const phrases = new Map();
  for (const dir of dirs) {
    for (const file of filesUnder(dir)) {
      const code = readFileSync(file, "utf8");
      const strings = file.endsWith(".json") ? stringsOfJson(code, file)
        : TS_EXT.test(file) ? stringsOfTs(code, file)
        : [code];
      for (const s of strings) addPhrases(s, file, phrases);
    }
  }
  return phrases;
}

// git sees the repository as stored: no replace refs, no inherited repository location from the environment
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) =>
  !["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_COMMON_DIR", "GIT_NAMESPACE", "GIT_REPLACE_REF_BASE"].includes(k)));
GIT_ENV.GIT_NO_REPLACE_OBJECTS = "1";

function git(repo, args, input, maxBuffer = 1 << 30) {
  const r = spawnSync("git", ["--no-replace-objects", "-C", repo, ...args], { input, maxBuffer, env: GIT_ENV });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed in ${repo}: ${r.stderr.toString().trim()}`);
  return r.stdout;
}

/** blob sha → (path → oldest commit whose diff puts that blob at that path), for every path. */
function blobPlaces(repo) {
  const out = git(repo, ["log", "--all", "--reverse", "--root", "-m", "--raw", "-z", "--no-abbrev", "--no-renames", "--format=%x01%H"]).toString("utf8");
  const places = new Map();
  let commit = "";
  const tokens = out.split("\0");
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i].replace(/^\n+/, "");
    if (t.startsWith("\x01")) commit = t.slice(1);
    else if (t.startsWith(":")) {
      const sha = t.split(" ")[3];
      const path = tokens[++i];
      if (/^0+$/.test(sha)) continue;
      if (!places.has(sha)) places.set(sha, new Map());
      const paths = places.get(sha);
      if (!paths.has(path)) paths.set(path, commit);
    }
  }
  return places;
}

const ACCENTS = { grave: "\u0300", acute: "\u0301", circ: "\u0302", tilde: "\u0303", uml: "\u0308" };
const ENTITIES = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", hellip: "…", ndash: "–", mdash: "—", deg: "°", middot: "·", times: "×", ccedil: "ç", Ccedil: "Ç",
};
for (const l of "aeiouAEIOUnN") for (const [name, mark] of Object.entries(ACCENTS)) ENTITIES[l + name] = (l + mark).normalize("NFC");

/** Decodes \uXXXX escapes (surrogate pairs included) and HTML character references. */
function decodeEscapes(text) {
  return text
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(x[0-9a-fA-F]+|[0-9]+);/g, (m, n) => {
      const cp = n[0] === "x" ? parseInt(n.slice(1), 16) : Number(n);
      return cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => ENTITIES[name] ?? m);
}

/** Yields [sha, type, content Buffer] for the given objects via git cat-file --batch, in chunks. */
function* readObjects(repo, objects) {
  for (let i = 0; i < objects.length;) {
    let bytes = 0;
    const chunk = [];
    while (i < objects.length && (chunk.length === 0 || bytes + objects[i].size <= CHUNK_BYTES)) {
      bytes += objects[i].size + 100;
      chunk.push(objects[i++].sha);
    }
    const buf = git(repo, ["cat-file", "--batch"], chunk.join("\n") + "\n", bytes + (1 << 20));
    let pos = 0;
    while (pos < buf.length) {
      const nl = buf.indexOf(10, pos);
      const [sha, type, size] = buf.subarray(pos, nl).toString("utf8").split(" ");
      if (type === "missing" || size === undefined) throw new Error(`git cat-file: object ${sha} missing`);
      const start = nl + 1;
      yield [sha, type, buf.subarray(start, start + Number(size))];
      pos = start + Number(size) + 1;
    }
  }
}

/** Merged runs of matching 8-word windows of text: [phrase, source] pairs. */
function findPhrases(text, phrases) {
  const w = normalize(text);
  if (w.length < N) return [];
  // windows are substrings of the joined words (no per-window array and join)
  const all = w.join(" ");
  const start = new Uint32Array(w.length + 1);
  for (let k = 0, pos = 0; k <= w.length; k++) { start[k] = pos; if (k < w.length) pos += w[k].length + 1; }
  const span = (a, b) => all.substring(start[a], start[b] - 1); // words a..b-1
  const found = [];
  let i = 0;
  while (i + N <= w.length) {
    const source = phrases.get(span(i, i + N));
    if (source === undefined) { i++; continue; }
    let j = i;
    while (j + 1 + N <= w.length && phrases.has(span(j + 1, j + 1 + N))) j++;
    found.push([span(i, j + N), source]);
    i = j + 1;
  }
  return found;
}

/** Scans every blob reachable from any ref (skipping blobs with a NUL byte) and every commit and annotated tag message. */
export function scanRepo(repo, phrases, allow) {
  const listed = git(repo, ["rev-list", "--objects", "--all"]).toString("utf8").split("\n").filter(Boolean);
  const pathOf = new Map();
  for (const line of listed) {
    const sp = line.indexOf(" ");
    if (sp < 0) pathOf.set(line, null);
    else pathOf.set(line.slice(0, sp), line.slice(sp + 1));
  }
  const shas = [...pathOf.keys()];
  const kinds = shas.length === 0 ? [] : git(repo, ["cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)"], shas.join("\n") + "\n")
    .toString("utf8").split("\n").filter(Boolean).map(l => l.split(" "));
  const wanted = kinds.filter(([, type]) => type === "blob" || type === "commit" || type === "tag").map(([sha, , size]) => ({ sha, size: Number(size) }));
  const placesOf = blobPlaces(repo);

  const blocked = [];
  const allowed = [];
  const seen = new Set();
  const dirs = allow.map(a => a.replace(/\/+$/, "")).filter(Boolean);
  const isAllowed = path => dirs.some(d => path === d || path.startsWith(d + "/"));
  const isPseudo = path => path === MESSAGE || path === TAG;
  const report = (path, commit, found) => {
    for (const [phrase, source] of found) {
      const key = isPseudo(path) ? `${path}\0${commit}\0${phrase}` : `${path}\0${phrase}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const m = { path, commit, phrase, source };
      (!isPseudo(path) && isAllowed(path) ? allowed : blocked).push(m);
    }
  };
  for (const [sha, type, data] of readObjects(repo, wanted)) {
    if (type === "commit" || type === "tag") {
      // message = everything after the first blank line (a PGP signature, if any, is part of it)
      const text = data.toString("utf8");
      const body = text.indexOf("\n\n");
      if (body >= 0) report(type === "tag" ? TAG : MESSAGE, sha, findPhrases(text.slice(body + 2), phrases));
    } else if (!data.includes(0)) {
      const text = data.toString("utf8");
      const decoded = decodeEscapes(text);
      const found = decoded === text ? findPhrases(text, phrases) : findPhrases(text, phrases).concat(findPhrases(decoded, phrases));
      if (!found.length) continue;
      const places = placesOf.get(sha) ?? new Map([[pathOf.get(sha) ?? "", "unknown"]]);
      for (const [path, commit] of places) report(path, commit, found);
    }
  }
  const order = (a, b) => a.path.localeCompare(b.path) || a.commit.localeCompare(b.commit) || a.phrase.localeCompare(b.phrase);
  return { blocked: blocked.sort(order), allowed: allowed.sort(order) };
}

const USAGE = "usage: node dev/leak-check.mjs --content <dir> [--content <dir>…] --repo <path> [--allow-path <prefix>…]";

function parseArgs(argv) {
  const opts = { content: [], repo: [], allow: [] };
  const flags = { "--content": opts.content, "--repo": opts.repo, "--allow-path": opts.allow };
  for (let i = 0; i < argv.length; i += 2) {
    const list = flags[argv[i]];
    if (!list || argv[i + 1] === undefined || argv[i + 1].startsWith("--")) return null;
    list.push(argv[i + 1]);
  }
  if (opts.content.length === 0 || opts.repo.length !== 1) return null;
  return opts;
}

function main(argv) {
  const opts = parseArgs(argv);
  if (!opts) { console.error(USAGE); return 2; }
  let phrases, result;
  try {
    phrases = phrasesFrom(opts.content);
    if (phrases.size === 0) { console.error(`leak-check: no ${N}-word phrases under ${opts.content.join(", ")}`); return 2; }
    result = scanRepo(opts.repo[0], phrases, opts.allow);
  } catch (e) {
    console.error(`leak-check: ${e.message}`);
    return 2;
  }
  const line = m => `${m.path}@${m.commit}  "${m.phrase}"  ← ${m.source}`;
  for (const m of result.blocked) console.log(line(m));
  if (result.allowed.length) {
    console.log("ALLOWED");
    for (const m of result.allowed) console.log(line(m));
  }
  console.error(`leak-check: ${result.blocked.length} blocked, ${result.allowed.length} allowed (${phrases.size} phrases)`);
  return result.blocked.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
