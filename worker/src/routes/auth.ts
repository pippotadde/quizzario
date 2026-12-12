// Registration, login, logout and the current user.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { BodyError, SMALL_BODY, tryReadJson } from "../lib/body";
import { hmacHex, newPersonalCode, normalizeCode, safeEqual } from "../lib/crypto";
import { SUBJECTS } from "../../../shared/subjects";
import { ipKey } from "../lib/ip-key";
import { dropSession, endSession, requireUser, startSession } from "../lib/session";

export const auth = new Hono<AppEnv>();

const RegisterBody = z.object({ invite: z.string().min(1).max(256) });
const MIN_INVITE = 16;

/** Fails closed: without a pepper every code would hash with an empty key. */
const pepperOf = (env: AppEnv["Bindings"]): string => {
  if (!env.HMAC_PEPPER) throw new Error("HMAC_PEPPER missing");
  return env.HMAC_PEPPER;
};

auth.post("/register", async (c) => {
  const ip = ipKey(c.req.header("CF-Connecting-IP")); // only the key (IPv6 as its /64), never logged
  if (!(await c.env.REGISTER_IP_LIMITER.limit({ key: ip })).success) return c.json({ error: "rate_limited" }, 429);

  // Fails closed: an unset or weak invite never lets anyone in.
  if (!c.env.INVITE_CODE || c.env.INVITE_CODE.length < MIN_INVITE) return c.json({ error: "invite_invalid" }, 403);
  const pepper = pepperOf(c.env);

  const raw = await tryReadJson(c.req.raw, SMALL_BODY);
  if (raw instanceof BodyError) return raw.code === "too_large" ? c.json({ error: "too_large" }, 413) : c.json({ error: "bad_request" }, 400);
  const body = RegisterBody.safeParse(raw);
  if (!body.success) return c.json({ error: "bad_request" }, 400);
  if (!safeEqual(body.data.invite, c.env.INVITE_CODE)) return c.json({ error: "invite_invalid" }, 403);

  const code = newPersonalCode();
  const hash = await hmacHex(pepper, normalizeCode(code)!);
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
  const ip = ipKey(c.req.header("CF-Connecting-IP")); // only the key (IPv6 as its /64), never logged
  if (!(await c.env.LOGIN_IP_LIMITER.limit({ key: ip })).success) return c.json({ error: "rate_limited" }, 429);

  const pepper = pepperOf(c.env);

  const raw = await tryReadJson(c.req.raw, SMALL_BODY);
  if (raw instanceof BodyError) return raw.code === "too_large" ? c.json({ error: "too_large" }, 413) : c.json({ error: "bad_request" }, 400);
  const body = LoginBody.safeParse(raw);
  const code = body.success ? normalizeCode(body.data.code) : null;
  if (!code) return c.json({ error: "bad_request" }, 400);

  const hash = await hmacHex(pepper, code);
  if (!(await c.env.LOGIN_CODE_LIMITER.limit({ key: "login:" + hash })).success) return c.json({ error: "rate_limited" }, 429);

  const user = await c.env.DB.prepare("SELECT id FROM users WHERE code_hash = ?1").bind(hash).first<{ id: string }>();
  if (!user) return c.json({ error: "invalid_code" }, 401);

  await c.env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?1").bind(Date.now()).run();
  await dropSession(c); // the cookie it arrives with (maybe another account's) is replaced: its row goes too
  await startSession(c, user.id);
  return c.body(null, 204);
});

auth.post("/logout", async (c) => {
  await endSession(c);
  // Also drops the HTTP cache, where the content JSON sits with a one-year max-age.
  c.header("Clear-Site-Data", '"cache"');
  return c.body(null, 204);
});

auth.get("/me", requireUser, async (c) => {
  const user = await c.env.DB.prepare("SELECT created_at AS createdAt FROM users WHERE id = ?1").bind(c.var.userId).first<{ createdAt: number }>();
  if (!user) return c.json({ error: "no_session" }, 401);
  return c.json({ subjects: Object.keys(SUBJECTS), createdAt: user.createdAt });
});
