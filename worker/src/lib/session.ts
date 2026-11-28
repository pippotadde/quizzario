// Session creation: a random token in an HttpOnly cookie, only its SHA-256 stored server side.
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import type { AppEnv } from "../env";
import { newToken, sha256Hex } from "./crypto";

export const SESSION_MS = 180 * 86_400_000;
export const COOKIE = "__Host-qz";

export async function startSession(c: Context<AppEnv>, userId: string): Promise<void> {
  const token = newToken();
  await c.env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?1, ?2, ?3)")
    .bind(await sha256Hex(token), userId, Date.now() + SESSION_MS)
    .run();
  setCookie(c, COOKIE, token, { httpOnly: true, secure: true, sameSite: "Strict", path: "/", maxAge: SESSION_MS / 1000 });
}
