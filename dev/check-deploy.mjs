// Post-deploy check: the headers that dist/web/_headers promises are really served, /api/health is
// healthy, and no spelling of a content path answers 200 without a session.
// Usage: node dev/check-deploy.mjs <baseUrl> <path/to/_headers>   (exit 1 when there are problems)
// The content check uses a real file: the first *.json in the `content` folder next to the _headers file.
// Only GET requests, no cookies, nothing that creates users or writes data; nothing sensitive is printed.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import http from "node:http";
import https from "node:https";
import { fileURLToPath } from "node:url";

// Spellings of the same content path. The "//" and "../" ones need a raw request: fetch/URL would normalise them.
const contentVariants = (file) => [
  `/content/${file}`,
  `/%63ontent/${file}`,
  `/content%2F${file}`,
  `//content/${file}`,
  `/Content/${file}`,
  `/content/../content/${file}`,
];
// Every static response needs these; HTML pages also need a CSP (assets and fonts have none by design).
const CORE = ["Strict-Transport-Security", "X-Content-Type-Options"];
const PAGES = ["/", "/mappa", "/privacy", "/termini", "/crediti"];

/** Parses a Cloudflare `_headers` file into blocks: a path pattern and its [name, value] pairs. */
function parseHeaders(text) {
  const blocks = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) { blocks.push({ pattern: line.trim(), headers: [] }); continue; }
    const i = line.indexOf(":");
    if (i > 0 && blocks.length) blocks.at(-1).headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
  return blocks;
}

// Exact path, or a trailing `*` splat (the only forms the file uses).
function matches(pattern, path) {
  return pattern.endsWith("*") ? path.startsWith(pattern.slice(0, -1)) : pattern === path;
}

/** Headers expected for a path: every matching block, `/*` included. */
function expectedFor(blocks, path) {
  return blocks.filter((b) => matches(b.pattern, path)).flatMap((b) => b.headers);
}

/** GET with the exact raw request path (no URL normalisation), no redirect following, no cookies. */
export function rawRequest(baseUrl, path) {
  const u = new URL(baseUrl);
  const lib = u.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request({ method: "GET", hostname: u.hostname, port: u.port || undefined, path }, (res) => {
      res.resume();
      resolve({ status: res.statusCode ?? 0, location: res.headers.location });
    });
    req.on("error", reject);
    req.setTimeout(15000, () => req.destroy(new Error("timeout")));
    req.end();
  });
}

/** Returns the list of problems (empty when the deploy is as `headersText` promises). */
export async function checkDeploy(baseUrl, headersText, contentFile, f = fetch, raw = rawRequest) {
  const base = baseUrl.replace(/\/+$/, "");
  const blocks = parseHeaders(headersText);
  const problems = [];
  const variants = contentVariants(contentFile);
  const rawVariants = new Set([variants[3], variants[5]]);
  // String concatenation, never new URL(path, base): the path must reach the server as written.
  const get = (path) => f(base + path, { method: "GET", redirect: "manual", headers: {} });

  const checkHeaders = (path, res, expected) => {
    for (const [name, value] of expected) {
      const got = res.headers.get(name);
      if (got === null) problems.push(`${path}: header ${name} is missing`);
      else if (got !== value) problems.push(`${path}: header ${name} differs (expected "${value}", got "${got}")`);
    }
  };
  const staticCheck = async (path) => {
    try {
      const res = await get(path);
      if (res.status !== 200) problems.push(`${path}: status ${res.status}, expected 200`);
      const expected = expectedFor(blocks, path);
      // Hard floor, independent of the _headers under test: an empty or stripped file must not pass.
      for (const name of PAGES.includes(path) ? [...CORE, "Content-Security-Policy"] : CORE) {
        if (!expected.some(([n]) => n.toLowerCase() === name.toLowerCase())) problems.push(`${path}: _headers does not promise ${name}`);
      }
      checkHeaders(path, res, expected);
      return res;
    } catch (e) {
      problems.push(`${path}: request failed (${e instanceof Error ? e.message : "error"})`);
      return null;
    }
  };

  let indexHtml = "";
  for (const path of PAGES) {
    const res = await staticCheck(path);
    if (path === "/" && res) indexHtml = await res.text();
  }

  const js = indexHtml.match(/\/assets\/[^"'\s]+\.js/)?.[0];
  if (js) await staticCheck(js);
  else problems.push("/: no /assets/*.js linked");

  const css = indexHtml.match(/\/assets\/[^"'\s]+\.css/)?.[0];
  let font;
  if (css) {
    try {
      const res = await get(css);
      if (res.status !== 200) problems.push(`${css}: status ${res.status}, expected 200 (needed to find a font)`);
      else font = (await res.text()).match(/\/fonts\/[^)"'\s]+/)?.[0];
    } catch (e) {
      problems.push(`${css}: request failed (${e instanceof Error ? e.message : "error"})`);
    }
  }
  if (font) await staticCheck(font);
  else if (!css || !problems.some((p) => p.startsWith(css))) problems.push("/: no /fonts/ file found through the linked CSS");

  // /api/health: healthy, and the security headers come from the Worker (not from _headers).
  try {
    const res = await get("/api/health");
    if (res.status !== 200) problems.push(`/api/health: status ${res.status}, expected 200`);
    const body = await res.json().catch(() => null);
    if (body?.ok !== true || body?.tables !== 4) problems.push("/api/health: body is not { ok: true, tables: 4 }");
    const star = expectedFor(blocks, "/api/health").filter(([n]) => /^(strict-transport-security|x-content-type-options|referrer-policy)$/i.test(n));
    checkHeaders("/api/health", res, [...star, ["Cache-Control", "no-store"]]);
  } catch (e) {
    problems.push(`/api/health: request failed (${e instanceof Error ? e.message : "error"})`);
  }

  // Content without a session: the plain path must be exactly 401 (the Worker is the gate; a 404 means the
  // file is not where the check looks). The other spellings must never be 200, and a redirect must not lead to content.
  for (const path of variants) {
    try {
      const res = rawVariants.has(path) ? await raw(base, path) : await get(path);
      const status = res.status;
      const location = rawVariants.has(path) ? res.location : res.headers.get("location");
      if (path === variants[0] && status !== 401) problems.push(`${path}: status ${status} without a session, expected 401`);
      if (status === 200) problems.push(`${path}: answers 200 without a session`);
      else if (status >= 300 && status < 400 && location) {
        const next = await f(new URL(location, base + "/").href, { method: "GET", redirect: "manual", headers: {} });
        if (next.status === 200) problems.push(`${path}: redirects (${status}) to a URL that answers 200 without a session`);
      }
    } catch (e) {
      problems.push(`${path}: request failed (${e instanceof Error ? e.message : "error"})`);
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [baseUrl, headersPath] = process.argv.slice(2);
  if (!baseUrl || !headersPath) {
    console.error("usage: node dev/check-deploy.mjs <baseUrl> <path/to/_headers>");
    process.exit(2);
  }
  const contentFile = readdirSync(join(dirname(headersPath), "content")).sort().find((n) => n.endsWith(".json"));
  if (!contentFile) {
    console.error(`no *.json file found in ${join(dirname(headersPath), "content")}: build the web app first`);
    process.exit(2);
  }
  const problems = await checkDeploy(baseUrl, readFileSync(headersPath, "utf8"), contentFile);
  if (problems.length) {
    for (const p of problems) console.log(`PROBLEM ${p}`);
    process.exit(1);
  }
  console.log("deploy check: ok");
}
