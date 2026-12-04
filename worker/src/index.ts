// Worker entry: Hono app with the /api routes (ARCHITECTURE.md §7). Middleware order: security headers, per-IP limit, daily brake, CSRF guard, routes.
import { Hono } from "hono";

import type { AppEnv } from "./env";
import { scheduled } from "./cron";
import { brake } from "./lib/brake";
import { guard } from "./lib/guard";
import { securityHeaders } from "./lib/headers";
import { ipLimit } from "./lib/ip-limit";
import { account } from "./routes/account";
import { auth } from "./routes/auth";
import { content } from "./routes/content";
import { progress } from "./routes/progress";

export const app = new Hono<AppEnv>();

app.use("*", securityHeaders);
app.use("/api/*", ipLimit);
app.use("/content/*", ipLimit);
app.use("/api/*", brake);
app.use("/content/*", brake);
app.use("/api/*", guard);

// Short errors without internal details on every /api route. The log names only the route and error type:
// never the URL, headers, body or client IP.
app.onError((err, c) => {
  console.error("internal", c.req.method, c.req.routePath, err instanceof Error ? err.name : "unknown");
  return c.json({ error: "internal" }, 500);
});
app.notFound((c) => c.json({ error: "not_found" }, 404));

app.route("/api", auth);
app.route("/api", progress);
app.route("/api", account);
app.route("/", content);

app.get("/api/health", async (c) => {
  const row = await c.env.DB.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('users', 'sessions', 'progress', 'usage')").first<{ n: number }>();
  return c.json({ ok: true, tables: row?.n ?? 0 });
});

export default { fetch: app.fetch, scheduled };
