// Smoke suite: runs on the sample build only (npm run test:smoke builds it into dist/sample first); asserts no real-content text.
// Own port and never an existing server, so a running real-content server (5173) is never tested by mistake.
const { defineConfig } = require("@playwright/test");
const base = require("./playwright.config.js");
const URL = "http://127.0.0.1:5174";
module.exports = defineConfig({
  ...base,
  testDir: "tests/smoke",
  testIgnore: undefined,
  use: {
    ...base.use, baseURL: URL,
    storageState: { cookies: [], origins: [{ origin: URL, localStorage: [{ name: "quizApp.subject", value: "reti" }] }] },
  },
  webServer: { command: "node dev/serve.js", url: URL + "/", reuseExistingServer: false, env: { PORT: "5174", QZ_DIST: "dist/sample" } },
});
