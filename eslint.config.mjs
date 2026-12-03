// ESLint flat config: recommended rules for JavaScript and TypeScript.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/", "**/.wrangler/", "node_modules/", "test-results/", "playwright-report/", "design/", "src/mappa/", "dev/*", "!dev/vite-web.mjs", "content/tools/", "tests/*.js", "tests/smoke/", "tests/web/", "playwright.config.js", "playwright.smoke.config.js", "playwright.web.config.js"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // empty catch blocks are deliberate: storage and history may be unavailable inside the artifact
      "no-empty": ["error", { allowEmptyCatch: true }],
      "@typescript-eslint/no-unused-vars": ["error", { caughtErrors: "none" }],
    },
  },
  {
    // build configs run in Node (Vite provides __dirname in config files)
    files: ["*.config.mjs"],
    languageOptions: { globals: { __dirname: "readonly", process: "readonly" } },
  },
);
