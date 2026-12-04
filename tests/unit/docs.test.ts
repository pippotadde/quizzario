// Keeps the Markdown docs in step with the code: npm scripts, repo paths, links, privacy rules, numbered articles.
// New documents are picked up by glob (see PUBLIC_DOCS / PRIVATE_DOCS): no list to update.
import { describe, expect, test } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { IS_SAMPLE } from "./content-mode";
import { CONTACT_EMAIL } from "../../dev/legal-pages.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p: string): string => readFileSync(join(root, p), "utf8");
const isDir = (p: string): boolean => existsSync(p) && statSync(p).isDirectory();

/** Every .md file under a directory (repo-relative paths, sorted). */
function markdownUnder(dir: string): string[] {
  if (!isDir(join(root, dir))) return [];
  const out: string[] = [];
  for (const name of readdirSync(join(root, dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (isDir(join(root, rel))) out.push(...markdownUnder(rel));
    else if (name.endsWith(".md")) out.push(rel);
  }
  return out;
}

const PUBLIC_DOCS: string[] = [
  ...["README.md", "CONTRIBUTING.md", "SECURITY.md", "content-sample/README.md"].filter(f => existsSync(join(root, f))),
  ...markdownUnder("docs"),
  ...markdownUnder(".github"),
];
// Private docs exist only when the content submodule is checked out and the run is not in sample mode.
const PRIVATE_DOCS: string[] = IS_SAMPLE ? [] : ["content/README.md", "content/GUIDA.md", "content/CONTRIBUIRE.md", "content/.github/pull_request_template.md"].filter(f => existsSync(join(root, f)));
// GitHub issue forms (YAML) are public text too: scanned for personal data and pronouns, not for links.
const PUBLIC_FORMS: string[] = existsSync(join(root, ".github/ISSUE_TEMPLATE"))
  ? readdirSync(join(root, ".github/ISSUE_TEMPLATE")).filter(n => n.endsWith(".yml")).sort().map(n => `.github/ISSUE_TEMPLATE/${n}`)
  : [];
const ALL_DOCS = [...PUBLIC_DOCS, ...PRIVATE_DOCS];

const REPO_PREFIXES = ["src/", "shared/", "worker/", "dev/", "tests/", "docs/", "content-sample/", ".github/"];
const CONTENT_PREFIXES = ["reti/", "fisica2/", "notes/"];
const REPO_URL = /^https:\/\/github\.com\/pippotadde\/quizzario\/(?:blob|tree)\/main\/([^\s#?]*)/;
const PLACEHOLDER_EMAIL = "[email da inserire]";

/**
 * Splits a document into prose and fenced blocks. Blocks marked `text` are examples and are ignored everywhere.
 * Other fenced blocks (sh, json, mermaid...) are only scanned for npm commands: their paths and links are
 * illustrative or syntax, not claims about the repo.
 */
function split(md: string): { prose: string; code: string } {
  let prose = "", code = "", fence: string | null = null, lang = "";
  for (const line of md.split("\n")) {
    const m = /^\s*(```+|~~~+)\s*(\S*)/.exec(line);
    if (m && fence === null) { fence = m[1]; lang = m[2]; continue; }
    if (m && fence !== null && line.trim().startsWith(fence) && m[2] === "") { fence = null; continue; }
    if (fence === null) prose += line + "\n";
    else if (lang !== "text") code += line + "\n";
  }
  return { prose, code };
}

const scriptsOf = (pkg: string): string[] => Object.keys((JSON.parse(read(pkg)) as { scripts: Record<string, string> }).scripts);
const ROOT_SCRIPTS = scriptsOf("package.json");
const WORKER_SCRIPTS = scriptsOf("worker/package.json");

const isPattern = (s: string): boolean => /[*<>{}]/.test(s);
const isPublic = (doc: string): boolean => PUBLIC_DOCS.includes(doc);

describe("docs", () => {
  test("the doc lists are not empty and include the README", () => {
    expect(PUBLIC_DOCS).toContain("README.md");
    expect(PUBLIC_DOCS).toContain("content-sample/README.md");
  });

  test("every npm script named in the docs exists", () => {
    const problems: string[] = [];
    for (const doc of ALL_DOCS) {
      const { prose, code } = split(read(doc));
      for (const line of (prose + code).split("\n")) {
        for (const m of line.matchAll(/npm run ([\w:.-]+)([^`\n]*)/g)) {
          const worker = /--prefix[ =]worker\b/.test(m[2]);
          if (!(worker ? WORKER_SCRIPTS : ROOT_SCRIPTS).includes(m[1])) problems.push(`${doc}: npm run ${m[1]}${worker ? " --prefix worker" : ""}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  test("every relative link and backticked repo path resolves", () => {
    const problems: string[] = [];
    for (const doc of ALL_DOCS) {
      const { prose } = split(read(doc));
      const docDir = dirname(join(root, doc));
      const pub = isPublic(doc);

      for (const m of prose.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const raw = m[1];
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith("#") || raw.startsWith("//")) continue;
        const target = raw.split("#")[0].split("?")[0];
        if (target === "" || isPattern(target)) continue;
        const abs = target.startsWith("/") ? join(root, target) : resolve(docDir, target);
        const rel = relative(root, abs);
        if (pub && (rel === "content" || rel.startsWith("content/"))) problems.push(`${doc}: public doc links into private content: ${raw}`);
        else if (!existsSync(abs)) problems.push(`${doc}: broken link ${raw}`);
      }

      for (const m of prose.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/gi)) {
        const raw = m[1];
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith("//")) continue;
        const abs = raw.startsWith("/") ? join(root, raw) : resolve(docDir, raw);
        if (!existsSync(abs.split("#")[0].split("?")[0])) problems.push(`${doc}: broken image ${raw}`);
      }

      // Private docs point at the public repository with absolute links: the path must exist here.
      if (!pub) {
        for (const m of prose.matchAll(/\]\((https:\/\/github\.com\/[^)\s]+)\)/g)) {
          const g = REPO_URL.exec(m[1]);
          if (g && g[1] !== "" && !existsSync(join(root, g[1]))) problems.push(`${doc}: broken link to the public repository ${m[1]}`);
        }
      }

      for (const m of prose.matchAll(/`([^`\n]+)`/g)) {
        const span = m[1].trim().replace(/:\d+(-\d+)?$/, "");
        if (/\s/.test(span) || isPattern(span)) continue;
        const inRepo = REPO_PREFIXES.some(p => span.startsWith(p));
        const inContent = !pub && CONTENT_PREFIXES.some(p => span.startsWith(p));
        if (!inRepo && !inContent && !(span.startsWith("content/") && !pub)) continue;
        // Private docs: public repo root first, then content/.
        const found = existsSync(join(root, span)) || (!pub && existsSync(join(root, "content", span)));
        if (!found) problems.push(`${doc}: missing path \`${span}\``);
      }
    }
    expect(problems).toEqual([]);
  });

  test("public docs contain no personal data", () => {
    const problems: string[] = [];
    for (const doc of [...ALL_DOCS, ...PUBLIC_FORMS]) {
      const text = read(doc);
      if (text.includes(PLACEHOLDER_EMAIL)) console.warn(`${doc}: contact email is still the placeholder ${PLACEHOLDER_EMAIL} (must be replaced before 7.10)`);
      if (!isPublic(doc) && !PUBLIC_FORMS.includes(doc)) continue;
      for (const m of text.matchAll(/[\w.+-]+@([\w-]+(?:\.[\w-]+)+)/g)) {
        if (m[0] !== CONTACT_EMAIL && m[1] !== "users.noreply.github.com" && m[1] !== "example.com") problems.push(`${doc}: email ${m[0]}`);
      }
      for (const bad of ["/root/", "/mnt/", "C:\\"]) if (text.includes(bad)) problems.push(`${doc}: local path ${bad}`);
    }
    expect(problems).toEqual([]);
  });

  test("public docs name the owner without a gendered pronoun and never claim permission", () => {
    const problems: string[] = [];
    for (const doc of [...PUBLIC_DOCS, ...PUBLIC_FORMS]) {
      const text = read(doc);
      for (const m of text.matchAll(/\b(he|his|him|she|her)\b/gi)) problems.push(`${doc}: pronoun "${m[0]}"`);
      for (const m of text.matchAll(/with permission|con il permesso/gi)) problems.push(`${doc}: "${m[0]}"`);
    }
    expect(problems).toEqual([]);
  });

  test("rule documents number their articles", () => {
    const rules = ["CONTRIBUTING.md", "SECURITY.md", "content/CONTRIBUIRE.md"].filter(f => ALL_DOCS.includes(f));
    for (const doc of rules) {
      const numbers = [...split(read(doc)).prose.matchAll(/^## Art\. (\d+)\b/gm)].map(m => Number(m[1]));
      expect(numbers, doc).toEqual(numbers.map((_, i) => i + 1));
      expect(numbers.length, `${doc} has no "## Art. N" headings`).toBeGreaterThan(0);
    }
  });
});
