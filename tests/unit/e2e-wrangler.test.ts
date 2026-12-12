import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { E2E_API_IP_LIMIT, e2eWranglerConfig } from "../../dev/e2e-wrangler.mjs";

const REAL = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "worker", "wrangler.jsonc"), "utf8");

/** Lines of `after` that differ from `before` (same line count expected). */
function changed(before: string, after: string): string[] {
  const a = before.split("\n"), b = after.split("\n");
  expect(b.length).toBe(a.length);
  return b.filter((line, i) => line !== a[i]);
}

describe("wrangler config of the web e2e suite", () => {
  // The suite is one client making about 700 requests, about 600 in its first minute on a fast runner:
  // with the production limit the next sign-in got a 429 (CI run 48986244564).
  it("raises only the production per-IP API limit, well above what the suite makes", () => {
    const out = e2eWranglerConfig(REAL);
    expect(E2E_API_IP_LIMIT).toBeGreaterThanOrEqual(10_000);
    expect(changed(REAL, out)).toEqual([
      `    { "name": "API_IP_LIMITER", "namespace_id": "1004", "simple": { "limit": ${E2E_API_IP_LIMIT}, "period": 60 } }`,
    ]);
  });

  it("keeps the login and registration limiters as in production", () => {
    const out = e2eWranglerConfig(REAL);
    for (const name of ["LOGIN_CODE_LIMITER", "LOGIN_IP_LIMITER", "REGISTER_IP_LIMITER"]) {
      expect(out.split("\n").filter(l => l.includes(`"${name}"`))).toEqual(REAL.split("\n").filter(l => l.includes(`"${name}"`)));
    }
  });

  it("fails loudly when the production limiter line is not found", () => {
    expect(() => e2eWranglerConfig(REAL.replace(/"API_IP_LIMITER", "namespace_id": "1004"/, `"OTHER", "namespace_id": "1004"`))).toThrow(/API_IP_LIMITER/);
  });
});
