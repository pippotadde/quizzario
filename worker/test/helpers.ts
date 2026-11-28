// Shared helpers: same-origin JSON requests against the app, plus registration with a unique client IP.
import { env } from "cloudflare:workers";
import { app } from "../src/index";
import type { Env } from "../src/env";

let ipCounter = 0;
/** A fresh fake client IP so the (stateful) rate limiter never leaks between tests. */
export const uniqueIp = (): string => `10.${(++ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;

export function api(path: string, init: RequestInit = {}, cookie?: string, bindings: Env = env): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Origin", "http://localhost");
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (cookie) headers.set("Cookie", cookie);
  return Promise.resolve(app.request(path, { ...init, headers }, bindings));
}

/** The `name=value` part of the session cookie set by a response, ready for a Cookie header. */
export function cookieOf(res: Response): string {
  const set = res.headers.get("Set-Cookie") ?? "";
  return set.split(";")[0];
}

export async function register(ip: string = uniqueIp(), bindings: Env = env): Promise<{ code: string; cookie: string }> {
  const res = await api("/api/register", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify({ invite: bindings.INVITE_CODE }) }, undefined, bindings);
  if (res.status !== 201) throw new Error(`register failed: ${res.status}`);
  const { code } = (await res.json()) as { code: string };
  return { code, cookie: cookieOf(res) };
}

/** Deterministic in-memory rate limiter: allows `max` calls per key, records every key it sees. Fresh per test. */
export function fakeLimiter(max: number): RateLimit & { keys: string[] } {
  const counts: Record<string, number> = {};
  const keys: string[] = [];
  return {
    keys,
    limit: async ({ key }: { key: string }) => {
      keys.push(key);
      counts[key] = (counts[key] ?? 0) + 1;
      return { success: counts[key] <= max };
    },
  };
}
