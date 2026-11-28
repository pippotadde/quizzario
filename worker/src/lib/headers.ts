// Security headers on every Worker response, including errors, 401s, 429s and 503s.
import { createMiddleware } from "hono/factory";

const FIXED: Record<string, string> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export const securityHeaders = createMiddleware(async (c, next) => {
  await next();
  for (const [k, v] of Object.entries(FIXED)) c.res.headers.set(k, v);
  if (new URL(c.req.url).pathname.startsWith("/api/")) c.res.headers.set("Cache-Control", "no-store");
});
