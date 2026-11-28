import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { api, fakeLimiter, register, uniqueIp } from "./helpers";

const FIXED = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

const expectSecure = (res: Response, label: string) => {
  for (const [k, v] of Object.entries(FIXED)) expect(res.headers.get(k), `${label} ${k}`).toBe(v);
  expect(res.headers.get("Cache-Control"), label).toBe("no-store");
};

describe("security headers", () => {
  it("every API response carries the security headers", async () => {
    expectSecure(await api("/api/health"), "health 200");
    const unauth = await api("/api/me");
    expect(unauth.status).toBe(401);
    expectSecure(unauth, "401");
    const missing = await api("/api/nope");
    expect(missing.status).toBe(404);
    expectSecure(missing, "404");
    const post = await api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": uniqueIp() }, body: JSON.stringify({ code: "QR-1111-1111-1111" }) });
    expect(post.status).toBe(401);
    expectSecure(post, "POST");
    const csrf = await api("/api/login", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
    expect(csrf.status).toBe(415);
    expectSecure(csrf, "415");
  });

  it("carries them on a 429", async () => {
    const res = await api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": uniqueIp() }, body: JSON.stringify({ code: "QR-3333-3333-3333" }) }, undefined, { ...env, LOGIN_IP_LIMITER: fakeLimiter(0) } as Env);
    expect(res.status).toBe(429);
    expectSecure(res, "429");
  });

  it("carries them on a 500", async () => {
    const broken = { ...env, DB: { prepare: () => { throw new Error("boom"); } } } as unknown as Env;
    const res = await api("/api/health", {}, undefined, broken);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "internal" });
    expectSecure(res, "500");
  });

  it("carries them on a 503 from the brake", async () => {
    const bindings = { ...env, DAILY_LIMIT: "1" } as Env;
    await api("/api/health", {}, undefined, bindings); // the day's count is now at least 1
    const res = await api("/api/health", {}, undefined, bindings);
    expect(res.status).toBe(503);
    expectSecure(res, "503");
  });

  it("content gets the security headers but keeps its own cache policy", async () => {
    const { cookie } = await register();
    const ok = await api("/content/sample.0000.json", {}, cookie);
    expect(ok.status).toBe(200);
    for (const [k, v] of Object.entries(FIXED)) expect(ok.headers.get(k), k).toBe(v);
    expect(ok.headers.get("Cache-Control")).toBe("private, max-age=31536000, immutable");
    const denied = await api("/content/sample.0000.json");
    expect(denied.status).toBe(401);
    for (const [k, v] of Object.entries(FIXED)) expect(denied.headers.get(k), k).toBe(v);
    expect(denied.headers.get("Cache-Control")).not.toBe("no-store");
  });
});
