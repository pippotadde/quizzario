// Registration (and, from Task 4, login/logout).
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { hmacHex, newPersonalCode, normalizeCode, safeEqual } from "../lib/crypto";
import { startSession } from "../lib/session";

export const auth = new Hono<AppEnv>();

const RegisterBody = z.object({ invite: z.string() });

auth.post("/register", async (c) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "none";
  if (!(await c.env.REGISTER_IP_LIMITER.limit({ key: ip })).success) return c.json({ error: "rate_limited" }, 429);

  const body = RegisterBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request" }, 400);
  if (!safeEqual(body.data.invite, c.env.INVITE_CODE)) return c.json({ error: "invite_invalid" }, 403);

  const code = newPersonalCode();
  const hash = await hmacHex(c.env.HMAC_PEPPER, normalizeCode(code)!);
  const id = crypto.randomUUID();
  const res = await c.env.DB.prepare("INSERT INTO users (id, code_hash, created_at, last_seen) SELECT ?1, ?2, ?3, ?3 WHERE (SELECT count(*) FROM users) < ?4")
    .bind(id, hash, Date.now(), Number(c.env.MAX_USERS))
    .run();
  if (res.meta.changes === 0) return c.json({ error: "full" }, 409);

  await startSession(c, id);
  return c.json({ code }, 201);
});
