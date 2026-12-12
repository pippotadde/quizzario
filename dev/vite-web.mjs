// Vite plugin of the web build (dist/web, served by the Worker): same index.html as the claude.ai
// build with the web entry and no Google Fonts, content as hashed JSON downloaded after sign-in,
// self-hosted fonts, the Mappa as its own page, and the security headers (_headers).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { createServer } from "vite";
import { buildContentJson } from "./content-json.mjs";
import { contentDir } from "./content-dir.mjs";
import { PAGE_CSP, PAGES, legalPages, pagesCss } from "./legal-pages.mjs";
import { buildSwCode, swConfig, swSource } from "./sw-build.mjs";
import { webFonts } from "./web-fonts.mjs";

const CONTENT_ID = "virtual:qz-content";
const FONTS_ID = "virtual:qz-fonts.css";
const EX_LIST_ID = "virtual:qz-ex-list";

/** EX_LIST (exercise ids per deck) of the Fisica 2 exercises module, without the exercises themselves. */
async function loadExList(file) {
  const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
  try {
    const { EX_LIST } = await server.ssrLoadModule(file);
    if (!EX_LIST || typeof EX_LIST !== "object") throw new Error("vite-web: EX_LIST not found in " + file);
    return EX_LIST;
  } finally {
    await server.close();
  }
}

/** Content Security Policy of the app (index.html). */
export const APP_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/** Replaces `from` with `to` in `text`; throws if `from` is not there (the source changed under us). */
function replaceOrThrow(text, from, to, what) {
  if (!text.includes(from)) throw new Error(`vite-web: ${what} not found`);
  return text.replace(from, to);
}

/** Removes the Google Fonts <link> elements (preconnect and stylesheet); throws if a kind is missing. */
function dropGoogleFonts(html, what, preconnect) {
  let out = html;
  if (preconnect) {
    const before = out;
    out = out.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n?/, "");
    if (out === before) throw new Error(`vite-web: Google Fonts preconnect not found in ${what}`);
  }
  const before = out;
  out = out.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^"]*">\n?/, "");
  if (out === before) throw new Error(`vite-web: Google Fonts stylesheet not found in ${what}`);
  if (out.includes("fonts.googleapis")) throw new Error(`vite-web: leftover Google Fonts reference in ${what}`);
  return out;
}

/** The Mappa page for the web build and the hash of its only inline script (for its CSP). */
export function mappaPage(html, fontsCss) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1 || (html.match(/<script\b/g) ?? []).length !== 1) throw new Error("vite-web: mappa.html must have exactly one inline <script>");
  const hash = createHash("sha256").update(scripts[0][1], "utf8").digest("base64");
  const page = replaceOrThrow(dropGoogleFonts(html, "mappa.html", false), "</head>", `<style>\n${fontsCss}</style></head>`, "</head> in mappa.html");
  return { page, hash };
}

/** The _headers file of Cloudflare static assets. */
export function headersFile(mappaScriptHash) {
  return [
    "/*",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: no-referrer",
    "  Strict-Transport-Security: max-age=63072000; includeSubDomains",
    "  Cross-Origin-Opener-Policy: same-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()",
    "/",
    `  Content-Security-Policy: ${APP_CSP}`,
    // sandbox: an opaque origin even when /mappa is opened on its own, not only in the app's sandboxed iframe.
    "/mappa",
    `  Content-Security-Policy: default-src 'none'; script-src 'sha256-${mappaScriptHash}'; style-src 'unsafe-inline'; font-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts`,
    ...PAGES.flatMap(p => ["/" + p.name, `  Content-Security-Policy: ${PAGE_CSP}`]),
    // The Mappa runs in a sandboxed iframe (opaque origin): its font requests are cross-origin.
    "/fonts/*",
    "  Access-Control-Allow-Origin: *",
    // Every file under /assets/ has a content hash in its name (generateBundle fails the build otherwise),
    // so a changed file always gets a new URL and the old one can be cached for a year.
    "/assets/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    // The browser checks for a new service worker on every start: never a stale copy from the HTTP cache.
    "/sw.js",
    "  Cache-Control: no-cache",
    "",
  ].join("\n");
}

/** Files under assets/ whose name does not end in the shape of Rollup's default hashed name (`name-` plus 8 URL-safe
 *  characters, then the extension, e.g. `name-AbC123_x.ext`): they must not be cached for a year. It checks the shape of
 *  the name only, not that the 8 characters are a real hash. */
export function unhashedAssets(fileNames) {
  return fileNames.filter(f => f.startsWith("assets/") && !/-[A-Za-z0-9_-]{8}\.[A-Za-z0-9]+$/.test(f));
}

/** Web app manifest (installable PWA). */
export function webManifest() {
  return {
    name: "Quizzario",
    short_name: "Quizzario",
    description: "Quiz, corso ed esercizi per gli esami di Reti e Fisica 2.",
    lang: "it",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f5f4",
    theme_color: "#0b6e66",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

/** robots.txt: the app is only for the class, so no search engine. */
export const ROBOTS_TXT = "User-agent: *\nDisallow: /\n";

/** PNG icons copied from src/web/icons to icons/ in the build. */
const ICON_FILES = ["icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon.png"];

/** Lines added before </head> of the web build. */
const HEAD_LINES = [
  '<link rel="manifest" href="/manifest.webmanifest">',
  '<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">',
  '<meta name="theme-color" content="#f3f5f4" media="(prefers-color-scheme: light)">',
  '<meta name="theme-color" content="#0f1413" media="(prefers-color-scheme: dark)">',
  '<meta name="apple-mobile-web-app-title" content="Quizzario">',
];

/** @returns {import("vite").Plugin} */
export function webPlugin(root) {
  const indexTs = resolve(root, "src/content/index.ts");
  const indexWebTs = resolve(root, "src/content/index-web.ts");
  // src/ui/esercizi.ts imports EX_LIST from here; the module also holds every exercise, which must
  // not enter the bundle (they arrive with the content JSON): the import gets a module with EX_LIST only.
  const exercisesTs = join(contentDir(root), "fisica2", "esercizi", "index.ts");
  let exList = null;
  /** @type {{id: string, file: string, json: string}[]} */
  let content = [];
  /** @type {{css: string, files: {name: string, path: string}[]}} */
  let fonts = { css: "", files: [] };
  let outDir = "";

  return {
    name: "qz-web",
    // Before Vite's own resolver, which would otherwise resolve ../content to index.ts first.
    enforce: "pre",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async buildStart() {
      [content, exList] = await Promise.all([buildContentJson(root), loadExList(exercisesTs)]);
      fonts = webFonts(root);
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const out = dropGoogleFonts(html, "index.html", true);
        const web = replaceOrThrow(out, '<script type="module" src="./src/main-claude.ts">', '<script type="module" src="./src/main-web.ts">', "main-claude.ts script in index.html");
        return replaceOrThrow(web, "</head>", HEAD_LINES.join("\n") + "\n</head>", "</head> in index.html");
      },
    },
    async resolveId(source, importer, options) {
      if (source === CONTENT_ID || source === FONTS_ID) return "\0" + source;
      // The web build gets the content at run time: src/content/index.ts becomes index-web.ts.
      if (!importer || !/(^|\/)(content|esercizi)(\/index(\.ts)?)?$/.test(source)) return null;
      const r = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (r && r.id === indexTs) return indexWebTs;
      if (r && r.id === exercisesTs) return "\0" + EX_LIST_ID;
      return null;
    },
    load(id) {
      if (id === "\0" + CONTENT_ID) {
        if (!content.length) throw new Error("vite-web: content JSON not built");
        return `export default ${JSON.stringify(Object.fromEntries(content.map(c => [c.id, "/content/" + c.file])))};`;
      }
      if (id === "\0" + FONTS_ID) return fonts.css;
      if (id === "\0" + EX_LIST_ID) {
        if (!exList) throw new Error("vite-web: EX_LIST not loaded");
        return `export const EX_LIST = ${JSON.stringify(exList)};`;
      }
      return null;
    },
    generateBundle(_, bundle) {
      // No content in the bundle: it arrives only as the JSON under /content, after sign-in.
      const banned = [indexTs, resolve(root, "src/content/reti.ts"), resolve(root, "src/content/fisica2.ts")];
      const contentRoot = contentDir(root) + sep;
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        const bad = chunk.moduleIds.find(m => banned.includes(m) || m.startsWith(contentRoot));
        if (bad) throw new Error(`vite-web: content module ${bad} is in ${chunk.fileName}`);
      }
      // The `/assets/*` rule of _headers makes these files immutable: an unhashed name would never update.
      const unhashed = unhashedAssets(Object.keys(bundle));
      if (unhashed.length) throw new Error(`vite-web: no content hash in ${unhashed.join(", ")} (cached immutable under /assets/)`);
      for (const c of content) this.emitFile({ type: "asset", fileName: "content/" + c.file, source: c.json });
      for (const f of fonts.files) this.emitFile({ type: "asset", fileName: "fonts/" + f.name, source: readFileSync(f.path) });
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: JSON.stringify(webManifest()) });
      for (const f of ICON_FILES) this.emitFile({ type: "asset", fileName: "icons/" + f, source: readFileSync(join(root, "src/web/icons", f)) });
      const { page, hash } = mappaPage(readFileSync(join(root, "src/mappa/mappa.html"), "utf8"), fonts.css);
      this.emitFile({ type: "asset", fileName: "mappa.html", source: page });
      for (const p of legalPages(root)) this.emitFile({ type: "asset", fileName: p.file, source: p.html });
      this.emitFile({ type: "asset", fileName: "pages.css", source: pagesCss(fonts.css) });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: ROBOTS_TXT });
      this.emitFile({ type: "asset", fileName: "_headers", source: headersFile(hash) });
    },
    // After every file is written (never after a failed build, unlike closeBundle, which would hide
    // the real error): sw.js lists the shell and content files of this build.
    async writeBundle() {
      if (!existsSync(join(outDir, "index.html"))) throw new Error(`vite-web: ${outDir}/index.html not found, cannot write sw.js`);
      writeFileSync(join(outDir, "sw.js"), swSource(swConfig(outDir), await buildSwCode(root)));
    },
  };
}
