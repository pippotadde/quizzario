// CSRF defence for /api/*: state-changing requests must be same-origin JSON.
import { createMiddleware } from "hono/factory";

export const guard = createMiddleware(async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    if (c.req.header("Origin") !== new URL(c.req.url).origin) return c.json({ error: "bad_origin" }, 403);
    if (!(c.req.header("Content-Type") ?? "").startsWith("application/json")) return c.json({ error: "bad_type" }, 415);
  }
  await next();
});
