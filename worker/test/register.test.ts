import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { hmacHex, normalizeCode } from "../src/lib/crypto";
import { api, fakeLimiter, register, uniqueIp } from "./helpers";

const post = (body: unknown, ip: string = uniqueIp(), bindings = env) =>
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
});
