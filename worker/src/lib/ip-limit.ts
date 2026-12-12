// Per-IP limit in front of the daily brake: one client cannot burn the shared daily quota alone.
// Counts are approximate and local to each Cloudflare location. The IP (IPv6 reduced to its /64) is only the key, never logged.
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../env";
import { ipKey } from "./ip-key";

export const ipLimit = createMiddleware<AppEnv>(async (c, next) => {
  const { success } = await c.env.API_IP_LIMITER.limit({ key: ipKey(c.req.header("CF-Connecting-IP")) });
  if (!success) return c.json({ error: "rate_limited" }, 429, { "Retry-After": "60" });
  await next();
});
