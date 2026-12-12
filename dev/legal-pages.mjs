// Privacy, Termini, Crediti pages of the web build: static HTML with no script, built from the
// <main> fragments in src/web/pages inside one shell, with their own style sheet (pages.css).
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Contact address on the pages and in SECURITY.md. */
export const CONTACT_EMAIL = "filippo.taddei.dev@gmail.com";

/** Date of «Ultimo aggiornamento» at the bottom of every page. */
export const PAGES_UPDATED = "12 dicembre 2026";

/** Content Security Policy of the pages: no script, only our own CSS and fonts. */
export const PAGE_CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/** The only links that may leave the site. */
export const EXTERNAL_LINKS = [
  "https://www.garanteprivacy.it/",
  "https://www.cloudflare.com/cloudflare-customer-dpa/",
  "https://www.cloudflare.com/privacypolicy/",
  "https://openfontlicense.org/",
];

/** The pages, in footer order: `name` is the fragment file and the URL path. */
export const PAGES = [
  { name: "privacy", title: "Privacy" },
  { name: "termini", title: "Termini d'uso" },
  { name: "crediti", title: "Crediti" },
];

/** The shell around a <main> fragment. */
function shell(page, main) {
  const links = PAGES.map(p => `<a href="/${p.name}"${p.name === page.name ? ' aria-current="page"' : ""}>${p.title}</a>`).join(" · ");
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<title>${page.title} — Quizzario</title>
<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
<link rel="stylesheet" href="/pages.css">
</head>
<body>
<header><p class="brand">Quizzario</p><a href="/">← Torna all'app</a></header>
<main>
${main.trim()}
</main>
<footer><p>${links}</p><p>Ultimo aggiornamento: {{UPDATED}}</p></footer>
</body>
</html>
`;
}

/** The three pages as files of the build; throws if a fragment keeps an unknown {{placeholder}}. */
export function legalPages(root) {
  return PAGES.map(page => {
    const main = readFileSync(join(root, "src", "web", "pages", page.name + ".html"), "utf8");
    const html = shell(page, main).replaceAll("{{EMAIL}}", CONTACT_EMAIL).replaceAll("{{UPDATED}}", PAGES_UPDATED);
    if (html.includes("{{")) throw new Error(`legal-pages: unknown placeholder in src/web/pages/${page.name}.html`);
    return { file: page.name + ".html", html };
  });
}

/** pages.css: the @font-face blocks of our own fonts, then the reading style (colors of src/styles/app.css). */
export function pagesCss(fontsCss) {
  return fontsCss + `
:root { --bg: #f3f5f4; --ink: #16201d; --muted: #56645f; --border: #d5ddda; --accent: #0b6e66; color-scheme: light dark; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #0f1413; --ink: #e4ebe8; --muted: #9aa9a4; --border: #2e3a37; --accent: #3cb8a9; }
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 17px/1.6 "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; overflow-wrap: break-word; }
header, main, footer { max-width: 68ch; margin: 0 auto; padding-inline: 16px; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 16px; padding-block: 16px; border-bottom: 1px solid var(--border); }
.brand { margin: 0; font-weight: 700; }
main { padding-block: 8px 32px; }
h1 { font-size: 1.75em; line-height: 1.25; margin: 24px 0 16px; }
h2 { font-size: 1.2em; line-height: 1.3; margin: 32px 0 8px; }
h3 { font-size: 1em; line-height: 1.4; margin: 12px 0 4px; }
p, ul { margin: 0 0 12px; }
ul { padding-left: 1.25em; }
li { margin-bottom: 6px; }
a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
code { font-family: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace; font-size: .9em; }
footer { padding-block: 16px 32px; border-top: 1px solid var(--border); color: var(--muted); }
footer p { font-size: .9em; }
footer a[aria-current="page"] { color: inherit; font-weight: 600; text-decoration: none; }
`;
}
