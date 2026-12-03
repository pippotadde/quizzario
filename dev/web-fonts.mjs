// Self-hosted fonts for the web build: reads the Fontsource CSS from node_modules, keeps the latin
// and latin-ext @font-face blocks (all of them for STIX Two Math), woff2 only, URLs under `base`.
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Fontsource CSS files to use (relative to node_modules/@fontsource/<pkg>/). */
export const FONTS = [
  ...["400", "500", "600", "700", "400-italic"].map((w) => ({ pkg: "ibm-plex-sans", css: `${w}.css` })),
  ...["400", "600"].map((w) => ({ pkg: "ibm-plex-mono", css: `${w}.css` })),
  ...["400", "700"].map((w) => ({ pkg: "atkinson-hyperlegible", css: `${w}.css` })),
  ...["400", "600"].map((w) => ({ pkg: "source-serif-4", css: `${w}.css` })),
  { pkg: "stix-two-math", css: "400.css" },
];

/** CSS (`@font-face` blocks) and the woff2 files to copy; `base` is the public URL prefix. */
export function webFonts(root, base = "/fonts/") {
  const blocks = [];
  const files = new Map();
  for (const { pkg, css } of FONTS) {
    const dir = join(root, "node_modules", "@fontsource", pkg);
    const text = readFileSync(join(dir, css), "utf8");
    for (const [block] of text.matchAll(/@font-face\s*\{[^}]*\}/g)) {
      const name = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(block)?.[1];
      if (!name) throw new Error(`web-fonts: no woff2 url in an @font-face block of ${pkg}/${css}`);
      if (pkg !== "stix-two-math" && !/-latin(-ext)?-\d+-(normal|italic)\.woff2$/.test(name)) continue;
      files.set(name, join(dir, "files", name));
      const src = `src: url(${base}${name}) format('woff2');`;
      let out = block.replace(/src:[^;]*;/, src);
      // STIX Two Math is used for glyphs far outside Latin-1 (Greek, operators, math italic): no unicode-range.
      if (pkg === "stix-two-math") out = out.replace(/\s*unicode-range:[^;]*;/, "");
      blocks.push(out);
    }
  }
  return { css: blocks.join("\n") + "\n", files: [...files].map(([name, path]) => ({ name, path })) };
}
