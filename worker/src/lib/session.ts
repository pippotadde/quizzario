// Session creation: a random token in an HttpOnly cookie, only its SHA-256 stored server side.
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { AppEnv } from "../env";
import { newToken, sha256Hex } from "./crypto";

export const SESSION_MS = 180 * 86_400_000;
export const COOKIE = "__Host-qz";

const RENEW_BELOW_MS = 90 * 86_400_000;
const LAST_SEEN_EVERY_MS = 3_600_000;
const COOKIE_OPTS = { httpOnly: true, secure: true, sameSite: "Strict", path: "/" } as const;

const setSessionCookie = (c: Context<AppEnv>, token: string): void => {
  setCookie(c, COOKIE, token, { ...COOKIE_OPTS, maxAge: SESSION_MS / 1000 });
};

/** Same attributes as the session cookie, Max-Age=0. */
export const clearSessionCookie = (c: Context<AppEnv>): void => {
  deleteCookie(c, COOKIE, COOKIE_OPTS);
};

export async function startSession(c: Context<AppEnv>, userId: string): Promise<void> {
  const token = newToken();
  await c.env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?1, ?2, ?3)")
    .bind(await sha256Hex(token), userId, Date.now() + SESSION_MS)
    .run();
  setSessionCookie(c, token);
}

/** Deletes the session row of the request's cookie, if any; the cookie itself is left to the caller. */
export async function dropSession(c: Context<AppEnv>): Promise<void> {
  const token = getCookie(c, COOKIE);
  if (token) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?1").bind(await sha256Hex(token)).run();
}

/** Ends the session of the request's cookie, if any (idempotent). */
export async function endSession(c: Context<AppEnv>): Promise<void> {
  await dropSession(c);
  clearSessionCookie(c);
}

/** Requires a valid session: sets c.var.userId, renews sessions with under 90 days left (if `renew`), else 401 no_session (the cookie is left alone). */
const sessionCheck = (renew: boolean) => createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, COOKIE);
  const now = Date.now();
  const hash = token ? await sha256Hex(token) : null;
  // The join on users rejects a session whose user is gone, even if the row survived.
  const row = hash
    ? await c.env.DB.prepare("SELECT s.user_id AS userId, s.expires_at AS expiresAt, u.last_seen AS lastSeen FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?1 AND s.expires_at > ?2")
        .bind(hash, now)
        .first<{ userId: string; expiresAt: number; lastSeen: number }>()
    : null;
  // B18: no Max-Age=0 here. The request may carry a cookie another tab has already replaced,
  // and clearing it would wipe that tab's new cookie from the shared jar. A dead cookie is harmless.
  if (!token || !row) return c.json({ error: "no_session" }, 401);
  if (renew && row.expiresAt - now < RENEW_BELOW_MS) {
    await c.env.DB.prepare("UPDATE sessions SET expires_at = ?1 WHERE token_hash = ?2").bind(now + SESSION_MS, hash).run();
    setSessionCookie(c, token);
  }
  if (now - row.lastSeen > LAST_SEEN_EVERY_MS) await c.env.DB.prepare("UPDATE users SET last_seen = ?1 WHERE id = ?2").bind(now, row.userId).run();
  c.set("userId", row.userId);
  await next();
});

export const requireUser = sessionCheck(true);
/** For responses cached as immutable: same check, but never sets a cookie on success. */
export const requireUserNoRenew = sessionCheck(false);
