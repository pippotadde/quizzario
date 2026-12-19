import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { hmacHex, sha256Hex } from "../src/lib/crypto";
import type { Env } from "../src/env";
import { api, cookieOf, fakeLimiter, register, uniqueIp } from "./helpers";

const login = (code: unknown, ip: string = uniqueIp(), bindings: Env = env) =>
  api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify({ code }) }, undefined, bindings);
const me = (cookie?: string) => api("/api/me", {}, cookie);
const tokenHash = (cookie: string) => sha256Hex(cookie.split("=")[1]);

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM users").run();
  await env.DB.prepare("DELETE FROM sessions").run();
});

describe("POST /api/login", () => {
  it("logs in with the code in any sloppy form", async () => {
    // Two users: the per-code limiter allows only 5 attempts per code per minute.
    for (const split of [0, 1]) {
      const { code } = await register();
      const raw = code.slice(3).replace(/-/g, ""); // 12 chars, no prefix
      const forms = [code, code.toLowerCase(), code.replace(/-/g, " "), raw, raw.toLowerCase(), `qr ${raw.slice(0, 4)} ${raw.slice(4, 8)} ${raw.slice(8)}`, code.replace(/0/g, "O").replace(/1/g, "I")];
      for (const f of split ? forms.slice(4) : forms.slice(0, 4)) {
        const res = await login(f);
        expect(res.status, f).toBe(204);
        expect(res.headers.get("Set-Cookie")).toContain("__Host-qz=");
      }
    }
  }, 30_000);

  it("maps O to 0 and I/L to 1 for a known code containing both", async () => {
    // Canonical code 0011-ABCD-2345 inserted directly, so the test never depends on a random code.
    await env.DB.prepare("INSERT INTO users (id, code_hash, created_at, last_seen) VALUES (?1, ?2, ?3, ?3)")
      .bind(crypto.randomUUID(), await hmacHex(env.HMAC_PEPPER, "0011ABCD2345"), Date.now())
      .run();
    for (const typed of ["qr-ooii-abcd-2345", "QR ooLL ABCD 2345", "0011abcd2345"]) {
      const res = await login(typed);
      expect(res.status, typed).toBe(204);
      expect(res.headers.get("Set-Cookie")).toContain("__Host-qz=");
    }
  });

  it("ends the session of the cookie it arrives with: the old token is 401 afterwards", async () => {
    const a = await register(), b = await register();
    const res = await api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": uniqueIp() }, body: JSON.stringify({ code: b.code }) }, a.cookie);
    expect(res.status).toBe(204);
    expect(res.headers.get("Set-Cookie")).not.toContain("Max-Age=0");
    expect((await me(a.cookie)).status).toBe(401);
    expect(await env.DB.prepare("SELECT count(*) AS n FROM sessions WHERE token_hash = ?1").bind(await tokenHash(a.cookie)).first("n")).toBe(0);
    expect((await me(cookieOf(res))).status).toBe(200);
  });

  it("a request with the replaced cookie is 401 but does not clear the new cookie (B18)", async () => {
    // Two tabs: tab B logs in carrying tab A's cookie, so A's session row goes and the jar gets B's cookie.
    // A request tab A sent before that answers 401; a Max-Age=0 on it would wipe B's cookie from the jar.
    const a = await register(), b = await register();
    const res = await api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": uniqueIp() }, body: JSON.stringify({ code: b.code }) }, a.cookie);
    expect(res.status).toBe(204);
    const stale = await me(a.cookie);
    expect(stale.status).toBe(401);
    expect(stale.headers.get("Set-Cookie")).toBeNull();
    expect((await me("__Host-qz=garbage")).headers.get("Set-Cookie")).toBeNull();
    expect((await me(cookieOf(res))).status).toBe(200);
  });

  it("a wrong code leaves the cookie's session alone", async () => {
    const a = await register();
    const res = await api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": uniqueIp() }, body: JSON.stringify({ code: "QR-0000-0000-0000" }) }, a.cookie);
    expect(res.status).toBe(401);
    expect((await me(a.cookie)).status).toBe(200);
  });

  it("rejects an unknown code with 401 invalid_code", async () => {
    const res = await login("QR-0000-0000-0000");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "invalid_code" });
  });

  it("rejects a malformed body or code with 400", async () => {
    for (const code of [undefined, 5, "short", "", "Q".repeat(65)]) expect((await login(code)).status).toBe(400);
  });

  it("rejects a 1 MB body with 413 too_large", async () => {
    const res = await api("/api/login", { method: "POST", headers: { "CF-Connecting-IP": uniqueIp() }, body: JSON.stringify({ code: "QR-0000-0000-0000", pad: "x".repeat(1024 * 1024) }) });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_large" });
  });

  it("fails closed with 500 internal when HMAC_PEPPER is missing", async () => {
    const { code } = await register();
    for (const pepper of [undefined, ""]) {
      const res = await login(code, uniqueIp(), { ...env, HMAC_PEPPER: pepper } as unknown as Env);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: "internal" });
      expect(res.headers.get("Set-Cookie")).toBeNull();
    }
  });

  it("rate-limits repeated attempts on one code", async () => {
    const codeLimiter = fakeLimiter(5);
    const bindings = { ...env, LOGIN_CODE_LIMITER: codeLimiter };
    const ip = uniqueIp();
    for (let i = 0; i < 5; i++) {
      const res = await login("QR-1111-1111-1111", ip, bindings);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "invalid_code" });
    }
    const limited = await login("QR-1111-1111-1111", ip, bindings);
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: "rate_limited" });
    expect((await login("QR-2222-2222-2222", ip, bindings)).status).toBe(401);
    const distinct = new Set(codeLimiter.keys);
    expect(distinct.size).toBe(2);
    for (const k of distinct) expect(k).toMatch(/^login:[0-9a-f]{64}$/);
  });

  it("consults the per-IP limiter first", async () => {
    const res = await login("QR-3333-3333-3333", uniqueIp(), { ...env, LOGIN_IP_LIMITER: fakeLimiter(0) });
    expect(res.status).toBe(429);
  });
});

describe("POST /api/login per-IP bucket", () => {
  it("two addresses in one IPv6 /64 share one login bucket", async () => {
    const bindings = { ...env, LOGIN_IP_LIMITER: fakeLimiter(1) };
    expect((await login("QR-3333-3333-3333", "2001:db8:0:1::1", bindings)).status).not.toBe(429);
    expect((await login("QR-3333-3333-3333", "2001:db8:0:1:abcd::2", bindings)).status).toBe(429);
    expect((await login("QR-3333-3333-3333", "2001:db8:0:2::1", bindings)).status).not.toBe(429);
  });
});

describe("GET /api/me", () => {
  it("returns subjects and createdAt with a session, 401 without", async () => {
    const { cookie } = await register();
    const res = await me(cookie);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { subjects: string[]; createdAt: number };
    expect(body.subjects).toEqual(["reti", "fisica2"]);
    expect(Math.abs(body.createdAt - Date.now())).toBeLessThan(60_000);
    const none = await me();
    expect(none.status).toBe(401);
    expect(await none.json()).toEqual({ error: "no_session" });
    expect((await me("__Host-qz=garbage")).status).toBe(401);
  });

  it("an expired session is 401, not 500", async () => {
    const { cookie } = await register();
    await env.DB.prepare("UPDATE sessions SET expires_at = ?1").bind(Date.now() - 1000).run();
    expect((await me(cookie)).status).toBe(401);
  });

  it("a cookie for a deleted user is 401, not 500", async () => {
    const { cookie } = await register();
    await env.DB.prepare("DELETE FROM users").run();
    expect((await me(cookie)).status).toBe(401);
    // Even if the session row survives (no cascade), the user join must reject it.
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?1, 'ghost', ?2)").bind(await tokenHash(cookie), Date.now() + 1e9).run().catch(() => {});
    expect((await me(cookie)).status).toBe(401);
  });

  it("renews a session with less than 90 days left", async () => {
    const { cookie } = await register();
    await env.DB.prepare("UPDATE sessions SET expires_at = ?1").bind(Date.now() + 10 * 86_400_000).run();
    const res = await me(cookie);
    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toContain("Max-Age=15552000");
    const row = await env.DB.prepare("SELECT expires_at FROM sessions WHERE token_hash = ?1").bind(await tokenHash(cookie)).first<{ expires_at: number }>();
    expect(Math.abs(row!.expires_at - (Date.now() + 180 * 86_400_000))).toBeLessThan(60_000);
  });

  it("refreshes users.last_seen when older than one hour, not more often", async () => {
    const { cookie } = await register();
    const lastSeen = async () => (await env.DB.prepare("SELECT last_seen AS t FROM users").first<{ t: number }>())!.t;
    await env.DB.prepare("UPDATE users SET last_seen = ?1").bind(Date.now() - 2 * 3_600_000).run();
    expect((await me(cookie)).status).toBe(200);
    expect(Math.abs((await lastSeen()) - Date.now())).toBeLessThan(5_000);

    const tenMinAgo = Date.now() - 10 * 60_000;
    await env.DB.prepare("UPDATE users SET last_seen = ?1").bind(tenMinAgo).run();
    expect((await me(cookie)).status).toBe(200);
    expect(await lastSeen()).toBe(tenMinAgo);
  });

  it("does not renew a fresh session", async () => {
    const { cookie } = await register();
    expect((await me(cookie)).headers.get("Set-Cookie")).toBeNull();
  });
});

describe("POST /api/logout", () => {
  it("ends the session: me is 401 afterwards", async () => {
    const { cookie } = await register();
    const res = await api("/api/logout", { method: "POST" }, cookie);
    expect(res.status).toBe(204);
    expect(res.headers.get("Set-Cookie")).toContain("Max-Age=0");
    expect(res.headers.get("Clear-Site-Data")).toBe('"cache"');
    expect((await me(cookie)).status).toBe(401);
  });

  it("works without a session", async () => {
    const res = await api("/api/logout", { method: "POST" });
    expect(res.status).toBe(204);
    expect(res.headers.get("Set-Cookie")).toContain("Max-Age=0");
    expect(res.headers.get("Clear-Site-Data")).toBe('"cache"');
  });

  it("login purges expired sessions", async () => {
    const { code } = await register();
    await env.DB.prepare("UPDATE sessions SET expires_at = 1").run();
    expect((await login(code)).status).toBe(204);
    const n = await env.DB.prepare("SELECT count(*) AS n FROM sessions WHERE expires_at < ?1").bind(Date.now()).first<{ n: number }>();
    expect(n!.n).toBe(0);
  });
});
