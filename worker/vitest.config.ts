// Tests run inside the Workers runtime (Miniflare) with a local D1; migrations are applied per test file.
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  const migrations = await readD1Migrations("./migrations");
  return {
    plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.test.jsonc" }, miniflare: { bindings: { TEST_MIGRATIONS: migrations, HMAC_PEPPER: "test-pepper", INVITE_CODE: "test-invite-0123456789" } } })],
    test: { setupFiles: ["./test/apply-migrations.ts"] },
  };
});
