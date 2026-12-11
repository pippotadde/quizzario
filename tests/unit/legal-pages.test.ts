// Privacy, Termini, Crediti: static pages of the web build, built from the fragments in src/web/pages.
import { afterAll, describe, expect, test } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTACT_EMAIL, EXTERNAL_LINKS, PAGES, legalPages, pagesCss } from "../../dev/legal-pages.mjs";
import { findPlaceholder } from "../../dev/check-placeholder.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pages = legalPages(root);
const html = (file: string) => pages.find(p => p.file === file)!.html;
const FONT_NAMES = ["Atkinson Hyperlegible", "IBM Plex Sans", "IBM Plex Mono", "Source Serif 4", "STIX Two Math"];

const tmp: string[] = [];
afterAll(() => { for (const d of tmp) rmSync(d, { recursive: true, force: true }); });

describe("legalPages", () => {
  test("one page per entry of PAGES, in order", () => {
    expect(pages.map(p => p.file)).toEqual(["privacy.html", "termini.html", "crediti.html"]);
    expect(PAGES.map(p => p.name + ".html")).toEqual(pages.map(p => p.file));
  });

  test.each(PAGES.map(p => p.name))("%s: shell, links, no script, no external resource", (name) => {
    const page = html(name + ".html");
    expect(page.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(page).toContain('<html lang="it">');
    expect(page.match(/<h1/g)).toHaveLength(1);
    expect(page).toContain('href="/"');
    expect(page).toContain('href="/pages.css"');
    for (const other of PAGES) if (other.name !== name) expect(page).toContain(`href="/${other.name}"`);
    expect(page).toContain(`href="/${name}" aria-current="page"`);
    for (const banned of ["<script", "{{", "style=", "fonts.googleapis", "permesso"]) expect(page).not.toContain(banned);
    const external = [...page.matchAll(/href="(http[^"]*)"/g)].map(m => m[1]);
    for (const url of external) expect(EXTERNAL_LINKS).toContain(url);
  });

  test.each(PAGES.map(p => p.name))("%s: declares the app icon, so the browser does not ask for /favicon.ico (404)", (name) => {
    expect(html(name + ".html")).toContain('<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">');
  });

  test("privacy names the controller and the facts of the code", () => {
    const page = html("privacy.html");
    for (const s of ["Filippo Taddei", CONTACT_EMAIL, "Cloudflare", "3 mesi", "180 giorni", "__Host-qz", "localStorage", "art. 6", "Garante", "Scarica i miei dati", "Cancella account", "7 giorni", "indirizzo IP", "art. 6, par. 1, lett. b", "art. 6, par. 1, lett. f"]) expect(page).toContain(s);
  });

  test("privacy: the IP sentence says every request, and the date is the day of the change (S8)", () => {
    const page = html("privacy.html");
    expect(page).toContain("Il tuo indirizzo IP, a ogni richiesta al server. Serve solo per un momento, per limitare gli abusi. L'app non lo salva.");
    expect(page).toContain("10 dicembre 2026");
  });

  test("termini: reports, the user cap, no redistribution, no link with the university", () => {
    const page = html("termini.html");
    for (const s of ["Segnala", "300", "ridistribu", "università", "senza scopo di lucro", CONTACT_EMAIL]) expect(page).toContain(s);
  });

  test("termini and crediti carry no personal name and no GitHub link", () => {
    for (const file of ["termini.html", "crediti.html"]) {
      expect(html(file)).not.toContain("Taddei");
      expect(html(file).toLowerCase()).not.toContain("github");
    }
  });

  test("crediti lists the textbook, the fonts and their license, the software", () => {
    const page = html("crediti.html");
    expect(page.match(/<h3>Fonti consultate<\/h3>/g)).toHaveLength(2);
    for (const s of ["Mazzoldi", "Open Font License", ...FONT_NAMES, "Hono", "Zod", "Temml", "MIT", "Claude Code", CONTACT_EMAIL]) expect(page).toContain(s);
  });

  test("a placeholder left in a fragment is an error", () => {
    const dir = mkdtempSync(join(tmpdir(), "legal-pages-"));
    tmp.push(dir);
    mkdirSync(join(dir, "src", "web", "pages"), { recursive: true });
    for (const p of PAGES) writeFileSync(join(dir, "src", "web", "pages", p.name + ".html"), `<h1>${p.title}</h1><p>{{EMAIL}} {{UPDATED}}</p>`);
    expect(() => legalPages(dir)).not.toThrow();
    writeFileSync(join(dir, "src", "web", "pages", "termini.html"), "<h1>T</h1><p>{{ALTRO}}</p>");
    expect(() => legalPages(dir)).toThrow(/termini/);
  });
});

describe("pagesCss", () => {
  test("the fonts first, then the reading style with a dark scheme", () => {
    const css = pagesCss("@font-face{x}");
    expect(css.startsWith("@font-face{x}")).toBe(true);
    expect(css).toContain("prefers-color-scheme: dark");
  });
});

describe("contact email", () => {
  test("CONTACT_EMAIL is the real address", () => {
    expect(CONTACT_EMAIL).toBe("filippo.taddei.dev@gmail.com");
  });

  test("findPlaceholder finds the placeholder", () => {
    const dir = mkdtempSync(join(tmpdir(), "qz-placeholder-"));
    tmp.push(dir);
    mkdirSync(join(dir, "sub"));
    writeFileSync(join(dir, "ok.html"), "<p>filippo.taddei.dev@gmail.com</p>");
    expect(findPlaceholder(dir)).toEqual([]);
    writeFileSync(join(dir, "sub", "privacy.html"), "<p>[email da inserire]</p>");
    const found = findPlaceholder(dir);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("privacy.html");
  });
});
