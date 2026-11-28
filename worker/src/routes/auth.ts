// Registration, login, logout and the current user.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { hmacHex, newPersonalCode, normalizeCode, safeEqual } from "../lib/crypto";
import { SUBJECTS } from "../../../shared/subjects";
import { endSession, requireUser, startSession } from "../lib/session";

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

const LoginBody = z.object({ code: z.string().max(64) });

auth.post("/login", async (c) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "none";
  if (!(await c.env.LOGIN_IP_LIMITER.limit({ key: ip })).success) return c.json({ error: "rate_limited" }, 429);

  const body = LoginBody.safeParse(await c.req.json().catch(() => null));
  const code = body.success ? normalizeCode(body.data.code) : null;
  if (!code) return c.json({ error: "bad_request" }, 400);

  const hash = await hmacHex(c.env.HMAC_PEPPER, code);
  if (!(await c.env.LOGIN_CODE_LIMITER.limit({ key: "login:" + hash })).success) return c.json({ error: "rate_limited" }, 429);

  const user = await c.env.DB.prepare("SELECT id FROM users WHERE code_hash = ?1").bind(hash).first<{ id: string }>();
  if (!user) return c.json({ error: "invalid_code" }, 401);

  await c.env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?1").bind(Date.now()).run();
  await startSession(c, user.id);
  return c.body(null, 204);
});

auth.post("/logout", async (c) => {
  await endSession(c);
  return c.body(null, 204);
});

auth.get("/me", requireUser, async (c) => {
  const user = await c.env.DB.prepare("SELECT created_at AS createdAt FROM users WHERE id = ?1").bind(c.var.userId).first<{ createdAt: number }>();
  if (!user) return c.json({ error: "no_session" }, 401);
  return c.json({ subjects: Object.keys(SUBJECTS), createdAt: user.createdAt });
});
