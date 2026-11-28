import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { guard } from "../src/lib/guard";

const app = new Hono();
app.use("/api/*", guard);
app.post("/api/x", (c) => c.json({ ok: true }));
app.get("/api/x", (c) => c.json({ ok: true }));

const post = (headers: Record<string, string>) => app.request("http://example.test/api/x", { method: "POST", headers, body: "{}" });

describe("request guard", () => {
  it("rejects a POST from another origin", async () => {
    const res = await post({ Origin: "https://evil.example", "Content-Type": "application/json" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "bad_origin" });
  });
  it("rejects a POST without Origin", async () => {
    const res = await post({ "Content-Type": "application/json" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "bad_origin" });
  });
  it("rejects a POST that is not JSON", async () => {
    const res = await post({ Origin: "http://example.test", "Content-Type": "text/plain" });
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({ error: "bad_type" });
  });
  it("lets a same-origin JSON POST and any GET through", async () => {
    expect((await post({ Origin: "http://example.test", "Content-Type": "application/json; charset=utf-8" })).status).toBe(200);
    expect((await app.request("http://example.test/api/x")).status).toBe(200);
  });
});
