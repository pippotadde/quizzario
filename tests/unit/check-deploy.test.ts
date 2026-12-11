import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import { checkDeploy, rawRequest } from "../../dev/check-deploy.mjs";

const HEADERS = [
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: no-referrer",
  "  Strict-Transport-Security: max-age=63072000; includeSubDomains",
  ...["/", "/mappa", "/privacy", "/termini", "/crediti"].flatMap((p) => [p, "  Content-Security-Policy: default-src 'self'"]),
  "/assets/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "/fonts/*",
  "  Access-Control-Allow-Origin: *",
  "",
].join("\n");

const BASE = "https://example.test";
const FILE = "reti.0123456789abcdef.json";
const COMMON: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "strict-transport-security": "max-age=63072000; includeSubDomains",
};
const INDEX = `<html><link rel="stylesheet" href="/assets/app-1.css"><script src="/assets/app-1.js"></script></html>`;
const CSS = `@font-face{src:url(/fonts/a.woff2)}`;

/** A server that behaves correctly; `tweak` may change any response by path. */
function fakeFetch(tweak: (path: string, r: { status: number; headers: Record<string, string>; body: string }) => void = () => {}): typeof fetch {
  return (async (input: string | URL | Request) => {
    const path = String(input).slice(BASE.length);
    const r = { status: 200, headers: { ...COMMON } as Record<string, string>, body: "" };
    if (["/", "/mappa", "/privacy", "/termini", "/crediti"].includes(path)) r.headers["content-security-policy"] = "default-src 'self'";
    if (path === "/") r.body = INDEX;
    else if (path === "/assets/app-1.css") r.body = CSS;
    else if (path.startsWith("/assets/")) r.headers["cache-control"] = "public, max-age=31536000, immutable";
    else if (path.startsWith("/fonts/")) r.headers["access-control-allow-origin"] = "*";
    else if (path === "/api/health") { r.headers["cache-control"] = "no-store"; r.body = JSON.stringify({ ok: true, tables: 4 }); }
    else if (path.startsWith("/content") || path.startsWith("//content") || path.startsWith("/%63") || path.startsWith("/Content")) r.status = 401;
    tweak(path, r);
    return new Response(r.body, { status: r.status, headers: r.headers });
  }) as typeof fetch;
}
const rawStatus = (status = 401) => async () => ({ status });

describe("checkDeploy", () => {
  it("a clean server gives no problems", async () => {
    expect(await checkDeploy(BASE, HEADERS, FILE, fakeFetch(), rawStatus())).toEqual([]);
  });

  it("a missing header is a problem", async () => {
    const f = fakeFetch((path, r) => { if (path === "/privacy") delete r.headers["strict-transport-security"]; });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("/privacy");
    expect(problems[0]).toContain("Strict-Transport-Security");
  });

  it("an asset served without the long cache is a problem", async () => {
    const f = fakeFetch((path, r) => { if (path === "/assets/app-1.js") r.headers["cache-control"] = "public, max-age=0, must-revalidate"; });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("/assets/app-1.js");
    expect(problems[0]).toContain("Cache-Control");
  });

  it("a _headers without CSP is a problem", async () => {
    const noCsp = HEADERS.replaceAll("  Content-Security-Policy: default-src 'self'\n", "");
    const problems = await checkDeploy(BASE, noCsp, FILE, fakeFetch(), rawStatus());
    expect(problems.some((p) => p.includes("/") && p.includes("Content-Security-Policy"))).toBe(true);
  });

  it("an empty _headers is a problem", async () => {
    const problems = await checkDeploy(BASE, "", FILE, fakeFetch(), rawStatus());
    expect(problems.some((p) => p.includes("/privacy") && p.includes("Strict-Transport-Security"))).toBe(true);
    expect(problems.some((p) => p.includes("/privacy") && p.includes("X-Content-Type-Options"))).toBe(true);
  });

  it("a different header value is a problem", async () => {
    const f = fakeFetch((path, r) => { if (path === "/") r.headers["content-security-policy"] = "default-src *"; });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems.some((p) => p.includes("Content-Security-Policy"))).toBe(true);
  });

  it("a 200 on a content variant is a problem", async () => {
    const f = fakeFetch((path, r) => { if (path.startsWith("/Content/")) r.status = 200; });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("/Content/reti.0123456789abcdef.json");
  });

  it("a 200 on a raw content variant is a problem", async () => {
    const problems = await checkDeploy(BASE, HEADERS, FILE, fakeFetch(), async (_u: string, p: string) => ({ status: p.startsWith("//") ? 200 : 401 }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("//content/reti.0123456789abcdef.json");
  });

  it("plain /content without a session must be 401", async () => {
    const f = fakeFetch((path, r) => { if (path === `/content/${FILE}`) r.status = 404; });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("expected 401");
  });

  it("a redirect to something that serves content is a problem", async () => {
    const f = fakeFetch((path, r) => {
      if (path.startsWith("/content%2F")) { r.status = 308; r.headers.location = "/served"; }
      if (path === "/served") r.status = 200;
    });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("content%2F");
  });

  it("an unhealthy /api/health is a problem", async () => {
    const f = fakeFetch((path, r) => { if (path === "/api/health") r.body = JSON.stringify({ ok: true, tables: 3 }); });
    const problems = await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(problems.some((p) => p.includes("/api/health"))).toBe(true);
  });

  it("never sends cookies or writes", async () => {
    const seen: { method?: string; cookie: boolean }[] = [];
    const inner = fakeFetch();
    const f = (async (u: string, init?: RequestInit) => {
      seen.push({ method: init?.method, cookie: !!new Headers(init?.headers).get("cookie") });
      return inner(u, init);
    }) as typeof fetch;
    await checkDeploy(BASE, HEADERS, FILE, f, rawStatus());
    expect(seen.every((s) => (s.method ?? "GET") === "GET" && !s.cookie)).toBe(true);
  });
});

describe("raw requests", () => {
  it("send the exact path, without normalising dots or a double slash", async () => {
    const urls: string[] = [];
    const server = createServer((req, res) => { urls.push(req.url ?? ""); res.statusCode = 404; res.end(); });
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    const { port } = server.address() as { port: number };
    const base = `http://127.0.0.1:${port}`;
    try {
      await checkDeploy(base, HEADERS, FILE, (async () => new Response("", { status: 404 })) as unknown as typeof fetch);
      expect(urls).toContain("/content/../content/reti.0123456789abcdef.json");
      expect(urls).toContain("//content/reti.0123456789abcdef.json");
      expect((await rawRequest(base, "/a/../b")).status).toBe(404);
      expect(urls).toContain("/a/../b");
    } finally {
      server.close();
    }
  });
});
