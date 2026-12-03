// Web app suite: dist/web served by the Worker on `wrangler dev` (local D1, test secrets).
// localhost, not 127.0.0.1: Chromium treats it as secure, so the Secure __Host- cookie works over http.
const { defineConfig } = require("@playwright/test");
const base = require("./playwright.config.js");
const URL = "http://localhost:8787";
module.exports = defineConfig({
  ...base,
  testDir: "tests/web",
  testIgnore: undefined,
  use: {
    ...base.use, baseURL: URL,
    serviceWorkers: "block", // 7.4 tests run without the service worker; tests/web/pwa.spec.js allows it
    storageState: { cookies: [], origins: [{ origin: URL, localStorage: [{ name: "quizApp.subject", value: "reti" }] }] },
  },
  webServer: { command: "node dev/web-e2e-server.mjs", url: URL + "/", reuseExistingServer: false, timeout: 120000 },
});
