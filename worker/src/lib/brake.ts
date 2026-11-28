// Daily request brake: a global per-UTC-day counter that protects the free-tier quota.
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../env";

const DAY_MS = 86_400_000;
const DEFAULT_LIMIT = 50_000;

/** DAILY_LIMIT, or the default when it is not a finite positive number (never disables the brake). */
const limitOf = (raw: string | undefined): number => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_LIMIT;
};

export const brake = createMiddleware<AppEnv>(async (c, next) => {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const limit = limitOf(c.env.DAILY_LIMIT);
  // Counts up to limit + 1, then stops writing: no returned row means already over the limit.
  const row = await c.env.DB.prepare("INSERT INTO usage(day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 WHERE usage.n <= ?2 RETURNING n")
    .bind(day, limit)
    .first<{ n: number }>();
  if (!row || row.n > limit) {
    const retryAfter = Math.max(1, Math.ceil((DAY_MS - (now % DAY_MS)) / 1000));
    return c.json({ error: "daily_limit" }, 503, { "Retry-After": String(retryAfter) });
  }
  await next();
});
