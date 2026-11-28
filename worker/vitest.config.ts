// Tests run inside the Workers runtime (Miniflare) with a local D1; migrations are applied per test file.
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  const migrations = await readD1Migrations("./migrations");
  return {
    plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" }, miniflare: { assets: { directory: "./test/fixtures/assets", binding: "ASSETS", routerConfig: { has_user_worker: true, invoke_user_worker_ahead_of_assets: false } }, bindings: { TEST_MIGRATIONS: migrations, HMAC_PEPPER: "test-pepper", INVITE_CODE: "test-invite-0123456789" } } })],
    test: { setupFiles: ["./test/apply-migrations.ts"], testTimeout: 20000 },
  };
});
