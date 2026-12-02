// Smoke suite: runs on the sample build only (npm run test:smoke builds it first); asserts no real-content text.
const { defineConfig } = require("@playwright/test");
const base = require("./playwright.config.js");
module.exports = defineConfig({
  ...base,
  testDir: "tests/smoke",
  testIgnore: undefined,
});
