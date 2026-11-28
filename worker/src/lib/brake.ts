// Daily request brake: a global per-UTC-day counter that protects the free-tier quota.
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../env";

const DAY_MS = 86_400_000;

export const brake = createMiddleware<AppEnv>(async (c, next) => {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const row = await c.env.DB.prepare("INSERT INTO usage(day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 RETURNING n")
    .bind(day)
    .first<{ n: number }>();
  if ((row?.n ?? 0) > Number(c.env.DAILY_LIMIT)) {
    const retryAfter = Math.max(1, Math.ceil((DAY_MS - (now % DAY_MS)) / 1000));
    return c.json({ error: "daily_limit" }, 503, { "Retry-After": String(retryAfter) });
  }
  await next();
});
