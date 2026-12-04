// Bindings seen by the tests: the Worker's bindings plus what vitest.config.ts injects.
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    ASSETS: Fetcher;
    HMAC_PEPPER: string;
    INVITE_CODE: string;
    MAX_USERS: string;
    DAILY_LIMIT: string;
    LOGIN_CODE_LIMITER: RateLimit;
    LOGIN_IP_LIMITER: RateLimit;
    REGISTER_IP_LIMITER: RateLimit;
    API_IP_LIMITER: RateLimit;
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}
