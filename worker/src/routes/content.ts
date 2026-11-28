// Quiz content bundles: served from the static assets only to signed-in users.
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { requireUserNoRenew } from "../lib/session";

export const content = new Hono<AppEnv>();

const NAME = /^[a-z0-9]+\.[0-9a-f]{4,16}\.json$/;

// The session check runs first: without it the asset is never fetched.
// No session renewal here: a Set-Cookie must never ride on an immutable, year-long cached response.
content.get("/content/:file", requireUserNoRenew, async (c) => {
  if (!NAME.test(c.req.param("file"))) return c.json({ error: "not_found" }, 404);
  const res = await c.env.ASSETS.fetch(c.req.raw);
  if (res.status === 404) return c.json({ error: "not_found" }, 404);
  const out = new Response(res.body, res); // mutable copy so later middleware can add headers
  if (res.status !== 200) return out;
  out.headers.set("Cache-Control", "private, max-age=31536000, immutable");
  return out;
});
