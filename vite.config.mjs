// Build for the claude.ai artifact: one self-contained file, dist/claude/index.html.
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import mathPlugin from "./dev/vite-math.mjs";
import { contentDir } from "./dev/content-dir.mjs";

// JS is inlined into a <script> element, so "</script" or "<!--" inside it (the Mappa page is
// bundled as a string) would end or confuse the element. "<\/" and "<\!" mean the same in JS
// strings, templates and regexes, so escaping them is safe.
function inlineScriptSafe() {
  return {
    name: "inline-script-safe",
    enforce: "post",
    generateBundle(_, bundle) {
      for (const f of Object.values(bundle)) {
        if (f.type === "chunk") f.code = f.code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
      }
    },
  };
}

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: false,
  resolve: { alias: { "@content": contentDir(import.meta.dirname) } },
  plugins: [mathPlugin(), inlineScriptSafe(), viteSingleFile()],
  build: {
    outDir: "dist/claude",
    emptyOutDir: true,
    minify: false,
    modulePreload: { polyfill: false },
    rolldownOptions: { input: "index.html" },
  },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
