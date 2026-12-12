import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { hmacHex, normalizeCode } from "../src/lib/crypto";
import { api, fakeLimiter, register, uniqueIp } from "./helpers";

const post = (body: unknown, ip: string = uniqueIp(), bindings: Env = env) =>
  api("/api/register", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: typeof body === "string" ? body : JSON.stringify(body) }, undefined, bindings);
const count = async () => (await env.DB.prepare("SELECT count(*) AS n FROM users").first<{ n: number }>())!.n;

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM users").run();
});

describe("POST /api/register", () => {
  it("registers with the invite and returns a code once, logged in", async () => {
    const res = await post({ invite: env.INVITE_CODE });
    expect(res.status).toBe(201);
    const { code } = (await res.json()) as { code: string };
    expect(code).toMatch(/^QR-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    const cookie = res.headers.get("Set-Cookie") ?? "";
    expect(cookie).toContain("__Host-qz=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=15552000");
    const s = await env.DB.prepare("SELECT count(*) AS n FROM sessions").first<{ n: number }>();
    expect(s!.n).toBe(1);
  });

  it("rejects a wrong invite", async () => {
    const res = await post({ invite: "nope" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "invite_invalid" });
    expect(await count()).toBe(0);
  });

  it("rejects a missing or non-string invite", async () => {
    for (const body of [{}, { invite: 5 }, { invite: null }, "not json"]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "bad_request" });
    }
    expect(await count()).toBe(0);
  });

  it("stores only the HMAC of the code", async () => {
    const { code } = await register();
    const norm = normalizeCode(code)!;
    const row = await env.DB.prepare("SELECT * FROM users").first<Record<string, unknown>>();
    expect(row!.code_hash).toBe(await hmacHex(env.HMAC_PEPPER, norm));
    for (const v of Object.values(row!)) expect(String(v)).not.toContain(norm);
  });

  it("never exceeds MAX_USERS, even with parallel requests", async () => {
    const capped = { ...env, MAX_USERS: "3" };
    const results = await Promise.all(Array.from({ length: 6 }, () => post({ invite: env.INVITE_CODE }, uniqueIp(), capped)));
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 201, 201, 409, 409, 409]);
    for (const r of results.filter((r) => r.status === 409)) expect(await r.json()).toEqual({ error: "full" });
    expect(await count()).toBe(3);
  });

  it("rate-limits registrations per IP", async () => {
    const bindings = { ...env, REGISTER_IP_LIMITER: fakeLimiter(3) };
    const ip = uniqueIp();
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) statuses.push((await post({ invite: "nope" }, ip, bindings)).status);
    expect(statuses.slice(0, 3)).not.toContain(429);
    expect(statuses[3]).toBe(429);
    const limited = await post({ invite: "nope" }, ip, bindings);
    expect(await limited.json()).toEqual({ error: "rate_limited" });
    expect((await post({ invite: "nope" }, uniqueIp(), bindings)).status).not.toBe(429);
  });

  it("two addresses in one IPv6 /64 share one registration bucket", async () => {
    const bindings = { ...env, REGISTER_IP_LIMITER: fakeLimiter(1) };
    expect((await post({ invite: "nope" }, "2001:db8:0:1::1", bindings)).status).not.toBe(429);
    expect((await post({ invite: "nope" }, "2001:db8:0:1:abcd::2", bindings)).status).toBe(429);
    expect((await post({ invite: "nope" }, "2001:db8:0:2::1", bindings)).status).not.toBe(429);
  });

  it("fails closed when INVITE_CODE is unset or too short", async () => {
    for (const invite of [undefined, "", "short-invite"]) {
      const bindings = { ...env, INVITE_CODE: invite } as unknown as Env;
      for (const sent of ["", "x", "short-invite", env.INVITE_CODE]) {
        const res = await post({ invite: sent }, uniqueIp(), bindings);
        expect(res.status, `${String(invite)}/${sent}`).toBe(403);
        expect(await res.json()).toEqual({ error: "invite_invalid" });
      }
    }
    expect(await count()).toBe(0);
  });

  it("an empty invite is a bad request even with INVITE_CODE set", async () => {
    const res = await post({ invite: "" });
    expect(res.status).toBe(400);
    expect(await count()).toBe(0);
  });

  it("fails closed with 500 internal when HMAC_PEPPER is missing", async () => {
    for (const pepper of [undefined, ""]) {
      const res = await post({ invite: env.INVITE_CODE }, uniqueIp(), { ...env, HMAC_PEPPER: pepper } as unknown as Env);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: "internal" });
    }
    expect(await count()).toBe(0);
  });

  it("rejects a 1 MB body with 413 too_large", async () => {
    const res = await post(JSON.stringify({ invite: env.INVITE_CODE, pad: "x".repeat(1024 * 1024) }));
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_large" });
    expect(await count()).toBe(0);
  });
});
