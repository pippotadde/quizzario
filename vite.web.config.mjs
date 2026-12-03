// Build for the web app: dist/web, served as static assets by the Worker (worker/wrangler.jsonc).
// Same index.html and UI as the claude.ai build; dev/vite-web.mjs swaps the entry and the content.
import { defineConfig } from "vite";
import mathPlugin from "./dev/vite-math.mjs";
import { webPlugin } from "./dev/vite-web.mjs";
import { contentDir } from "./dev/content-dir.mjs";

const root = import.meta.dirname;

export default defineConfig({
  root,
  base: "/",
  publicDir: false,
  resolve: { alias: { "@content": contentDir(root) } },
  plugins: [mathPlugin(), webPlugin(root)],
  build: {
    outDir: "dist/web",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rolldownOptions: { input: "index.html" },
  },
});
