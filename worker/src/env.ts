// Bindings and per-request variables of the Worker.
export type Env = {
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
};

export type AppEnv = { Bindings: Env; Variables: { userId: string } };
