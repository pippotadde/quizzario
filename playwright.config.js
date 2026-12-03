const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "tests",
  testIgnore: ["unit/**", "smoke/**", "web/**"], // Vitest; the sample smoke suite and the web suite have their own configs
  timeout: 120000,
  fullyParallel: true,
  reporter: [["list"]],
  // Every test starts with Reti already chosen (no start screen); tests/subject.spec.js clears it where needed.
  use: {
    baseURL: "http://127.0.0.1:5173", trace: "retain-on-failure",
    storageState: { cookies: [], origins: [{ origin: "http://127.0.0.1:5173", localStorage: [{ name: "quizApp.subject", value: "reti" }] }] },
  },
  webServer: { command: "node dev/serve.js", url: "http://127.0.0.1:5173/", reuseExistingServer: true },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: "pc", use: { viewport: { width: 1440, height: 900 } } }
  ]
});
