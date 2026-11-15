// Bindings seen by the tests: the Worker's bindings plus the migrations passed by vitest.config.ts.
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}
