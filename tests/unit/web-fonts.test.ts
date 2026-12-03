import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FONTS, webFonts } from "../../dev/web-fonts.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const { css, files } = webFonts(root);
const urls = [...css.matchAll(/url\(([^)]*)\)/g)].map((m) => m[1]);

describe("webFonts", () => {
  it("lists the expected Fontsource CSS files", () => {
    expect(FONTS).toHaveLength(12);
  });

  it("every family is present", () => {
    const plain = css.replace(/['"]/g, "");
    for (const f of ["IBM Plex Sans", "IBM Plex Mono", "Atkinson Hyperlegible", "Source Serif 4", "STIX Two Math"]) {
      expect(plain).toContain(`font-family: ${f}`);
    }
  });

  it("only woff2 under base", () => {
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u).toMatch(/^\/fonts\/[^/]+\.woff2$/);
    expect(css).not.toMatch(/\.woff\b(?!2)/);
    expect(css).not.toContain("format('woff')");
  });

  it("honours a custom base", () => {
    expect(webFonts(root, "/x/").css).toContain("url(/x/ibm-plex-sans-latin-400-normal.woff2)");
  });

  it("no other subsets", () => {
    for (const f of files) {
      if (f.name.startsWith("stix-two-math")) continue;
      expect(f.name).not.toMatch(/cyrillic|greek|vietnamese/);
    }
    expect(css).toMatch(/ibm-plex-sans-latin-ext-400-normal/);
  });

  it("STIX Two Math has no unicode-range", () => {
    const stix = css.split("@font-face").filter((b) => b.includes("STIX Two Math"));
    expect(stix.length).toBeGreaterThan(0);
    for (const b of stix) expect(b).not.toContain("unicode-range");
    expect(css).toContain("unicode-range");
  });

  it("files exist", () => {
    for (const f of files) expect(existsSync(f.path)).toBe(true);
    const names = new Set(files.map((f: { name: string }) => f.name));
    for (const u of urls) expect(names.has(u.slice("/fonts/".length))).toBe(true);
    expect(names.size).toBe(files.length);
  });
});
