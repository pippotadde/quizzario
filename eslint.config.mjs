// ESLint flat config: recommended rules for JavaScript and TypeScript.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/", "probe/", "node_modules/", "test-results/", "playwright-report/", "materiale/", "design/", "src/mappa/", "dev/", "content/tools/", "tests/*.js", "tests/smoke/", "playwright.config.js", "playwright.smoke.config.js"] },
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
    files: ["*.config.mjs", "probe/*.mjs"],
    languageOptions: { globals: { __dirname: "readonly", process: "readonly" } },
  },
);
