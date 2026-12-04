// The post-deploy check (dev/check-deploy.mjs) against wrangler dev: it must find no problems.
const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");

test("the deploy check passes on wrangler dev", async () => {
  const { checkDeploy } = await import("../../dev/check-deploy.mjs");
  const problems = await checkDeploy("http://localhost:8787", readFileSync("dist/web/_headers", "utf8"));
  expect(problems).toEqual([]);
});
