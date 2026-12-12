import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { api, fakeLimiter } from "./helpers";

const today = () => new Date().toISOString().slice(0, 10);
const usageToday = () => env.DB.prepare("SELECT n FROM usage WHERE day = ?").bind(today()).first<{ n: number }>();

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM usage").run();
});

describe("per-IP limit", () => {
  it("over the per-IP limit answers 429 rate_limited with Retry-After 60", async () => {
    const res = await api("/api/health", {}, undefined, { ...env, API_IP_LIMITER: fakeLimiter(0) } as Env);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "rate_limited" });
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(res.headers.get("Strict-Transport-Security")).not.toBeNull();
  });

  it("a limited request is not counted by the brake", async () => {
    const bindings = { ...env, API_IP_LIMITER: fakeLimiter(0) } as Env;
    expect((await api("/api/health", {}, undefined, bindings)).status).toBe(429);
    expect((await api("/content/reti.0123456789abcdef.json", {}, undefined, bindings)).status).toBe(429);
    expect(await usageToday()).toBeNull();
  });

  it("the limiter key is CF-Connecting-IP, or none", async () => {
    const limiter = fakeLimiter(5);
    const bindings = { ...env, API_IP_LIMITER: limiter } as Env;
    await api("/api/health", { headers: { "CF-Connecting-IP": "203.0.113.7" } }, undefined, bindings);
    await api("/api/health", {}, undefined, bindings);
    expect(limiter.keys).toEqual(["203.0.113.7", "none"]);
  });

  it("two addresses in one IPv6 /64 share one bucket", async () => {
    const limiter = fakeLimiter(1);
    const bindings = { ...env, API_IP_LIMITER: limiter } as Env;
    const get = (ip: string) => api("/api/health", { headers: { "CF-Connecting-IP": ip } }, undefined, bindings);
    expect((await get("2001:db8:0:1::1")).status).toBe(200);
    expect((await get("2001:db8:0:1:abcd::2")).status).toBe(429);
    expect((await get("2001:db8:0:2::1")).status).toBe(200);
  });

  it("under the limit the request goes on", async () => {
    const res = await api("/api/health", {}, undefined, { ...env, API_IP_LIMITER: fakeLimiter(5) } as Env);
    expect(res.status).toBe(200);
  });
});
