import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { api } from "./helpers";

const DAY = 86_400_000;
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - DAY).toISOString().slice(0, 10);
const limited = { ...env, DAILY_LIMIT: "5" } as Env;
const seed = (day: string, n: number) => env.DB.prepare("INSERT INTO usage(day, n) VALUES (?, ?)").bind(day, n).run();

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM usage").run();
});

describe("daily brake", () => {
  it("answers 503 daily_limit with Retry-After once the day's count is over the limit", async () => {
    await seed(today(), 5);
    const before = Date.now();
    const res = await api("/api/health", {}, undefined, limited);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "daily_limit" });
    const retry = Number(res.headers.get("Retry-After"));
    const secondsToMidnight = (DAY - (before % DAY)) / 1000;
    expect(Number.isInteger(retry)).toBe(true);
    expect(retry).toBeGreaterThan(0);
    expect(retry).toBeLessThanOrEqual(86_400);
    expect(Math.abs(retry - secondsToMidnight)).toBeLessThanOrEqual(3);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("lets requests through up to the limit and counts each one", async () => {
    for (let i = 0; i < 5; i++) expect((await api("/api/health", {}, undefined, limited)).status).toBe(200);
    expect((await api("/api/health", {}, undefined, limited)).status).toBe(503);
    const row = await env.DB.prepare("SELECT n FROM usage WHERE day = ?").bind(today()).first<{ n: number }>();
    expect(row?.n).toBe(6);
  });

  it("stops counting once over the limit", async () => {
    for (let i = 0; i < 9; i++) await api("/api/health", {}, undefined, limited);
    const row = await env.DB.prepare("SELECT n FROM usage WHERE day = ?").bind(today()).first<{ n: number }>();
    expect(row?.n).toBe(6);
  });

  it("a non-numeric or non-positive DAILY_LIMIT falls back to the default 27000, never disables the brake", async () => {
    for (const bad of ["abc", "", "0", "-5", "Infinity"]) {
      await env.DB.prepare("DELETE FROM usage").run();
      const bindings = { ...env, DAILY_LIMIT: bad } as Env;
      await seed(today(), 26_999);
      expect((await api("/api/health", {}, undefined, bindings)).status, bad).toBe(200);
      const res = await api("/api/health", {}, undefined, bindings);
      expect(res.status, bad).toBe(503);
      expect(res.headers.get("Retry-After")).not.toBeNull();
    }
  });

  it("also brakes /content", async () => {
    await seed(today(), 5);
    const res = await api("/content/sample.0000.json", {}, undefined, limited);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "daily_limit" });
  });

  it("counts per UTC day", async () => {
    await seed(yesterday(), 1_000_000);
    expect((await api("/api/health", {}, undefined, limited)).status).toBe(200);
    const row = await env.DB.prepare("SELECT n FROM usage WHERE day = ?").bind(today()).first<{ n: number }>();
    expect(row?.n).toBe(1);
  });
});
