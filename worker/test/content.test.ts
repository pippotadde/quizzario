import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import type { Env } from "../src/env";
import { api, register } from "./helpers";

const spied = () => {
  const fetch = vi.fn(async () => new Response("leak"));
  return { fetch, bindings: { ...env, ASSETS: { fetch } as unknown as Fetcher } as Env };
};

describe("/content/:file", () => {
  it("content needs a session", async () => {
    const { fetch, bindings } = spied();
    const res = await api("/content/sample.0000.json", {}, undefined, bindings);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "no_session" });
    expect(fetch).not.toHaveBeenCalled();

    const { cookie } = await register();
    const ok = await api("/content/sample.0000.json", {}, cookie);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ quiz: [] });
    expect(ok.headers.get("Cache-Control")).toBe("private, max-age=31536000, immutable");
  });

  it("content rejects odd names", async () => {
    const { cookie } = await register();
    const { fetch, bindings } = spied();
    for (const path of ["/content/../wrangler.jsonc", "/content/sample.json", "/content/%2e%2e%2fwrangler.jsonc", "/content/Sample.0000.json"]) {
      const res = await api(path, {}, cookie, bindings);
      expect(res.status, path).toBe(404);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("a missing but well-named file stays 404 without cache headers", async () => {
    const { cookie } = await register();
    const res = await api("/content/other.abcd.json", {}, cookie);
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBeNull();
    expect(await res.json()).toEqual({ error: "not_found" });
  });

  it("an ASSETS 404 for a valid name keeps the JSON error shape", async () => {
    const { cookie } = await register();
    const fetch = vi.fn(async () => new Response("Not Found", { status: 404, headers: { "Content-Type": "text/plain" } }));
    const res = await api("/content/other.abcd.json", {}, cookie, { ...env, ASSETS: { fetch } as unknown as Fetcher } as Env);
    expect(fetch).toHaveBeenCalledOnce();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("an immutable content response never carries Set-Cookie; /api/me still renews", async () => {
    const { cookie } = await register();
    await env.DB.prepare("UPDATE sessions SET expires_at = ?1").bind(Date.now() + 10 * 86_400_000).run();
    const res = await api("/content/sample.0000.json", {}, cookie);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, max-age=31536000, immutable");
    expect(res.headers.get("Set-Cookie")).toBeNull();
    const me = await api("/api/me", {}, cookie);
    expect(me.status).toBe(200);
    expect(me.headers.get("Set-Cookie")).toContain("Max-Age=15552000");
  });
});
