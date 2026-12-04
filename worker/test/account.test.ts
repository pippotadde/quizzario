import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { defaultState, recordAnswer } from "../../shared/state";
import { hmacHex, normalizeCode } from "../src/lib/crypto";
import { api, register } from "./helpers";

const put = (subject: string, cookie: string, data: unknown) => api(`/api/progress/${subject}`, { method: "PUT", body: JSON.stringify({ data }) }, cookie);
const del = (cookie: string | undefined, body: BodyInit | null) => api("/api/me", { method: "DELETE", body }, cookie);

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM users").run();
  await env.DB.prepare("DELETE FROM sessions").run();
  await env.DB.prepare("DELETE FROM progress").run();
});

describe("GET /api/export", () => {
  it("needs a session", async () => {
    expect((await api("/api/export")).status).toBe(401);
  });

  it("export contains every subject's progress and no code or token", async () => {
    const { code, cookie } = await register();
    const s = defaultState();
    recordAnswer(s, 7, true, "dev", 1_000);
    expect((await put("reti", cookie, s)).status).toBe(200);
    expect((await put("fisica2", cookie, s)).status).toBe(200);

    const res = await api("/api/export", {}, cookie);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="quizzario-export.json"');
    const text = await res.text();
    const body = JSON.parse(text);
    expect(body.app).toBe("quizzario");
    expect(Number.isNaN(Date.parse(body.exported))).toBe(false);
    expect(typeof body.user.createdAt).toBe("number");
    expect(typeof body.user.lastSeen).toBe("number");
    expect(Object.keys(body.progress).sort()).toEqual(["fisica2", "reti"]);
    expect(body.progress.reti.h["7"].n.dev).toEqual({ ok: 1, ko: 0 });

    const hash = await hmacHex(env.HMAC_PEPPER, normalizeCode(code)!);
    for (const secret of [code, hash, cookie.split("=")[1]]) expect(text).not.toContain(secret);
  });

  it("a corrupt stored row is exported as a default state, never a 500", async () => {
    const { cookie } = await register();
    const user = (await env.DB.prepare("SELECT id FROM users").first<{ id: string }>())!;
    await env.DB.prepare("INSERT INTO progress (user_id, subject, data, ver, rev, updated_at) VALUES (?1, 'reti', 'not json{', 2, 1, 0)").bind(user.id).run();
    const res = await api("/api/export", {}, cookie);
    expect(res.status).toBe(200);
    expect(Object.keys(((await res.json()) as { progress: Record<string, unknown> }).progress)).toEqual(["reti"]);
  });
});

describe("DELETE /api/me", () => {
  it("delete needs the confirm word", async () => {
    const { cookie } = await register();
    for (const body of [null, "not json", "{}", JSON.stringify({ confirm: "cancella" }), JSON.stringify({ confirm: 1 }), "[]"]) {
      const res = await del(cookie, body);
      expect(res.status, String(body)).toBe(400);
      expect(await res.json()).toEqual({ error: "confirm_required" });
    }
    expect((await api("/api/me", {}, cookie)).status).toBe(200);
  });

  it("delete rejects a 1 MB body with 413 too_large and keeps the account", async () => {
    const { cookie } = await register();
    const res = await del(cookie, JSON.stringify({ confirm: "CANCELLA", pad: "x".repeat(1024 * 1024) }));
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_large" });
    expect((await api("/api/me", {}, cookie)).status).toBe(200);
  });

  it("delete needs a session", async () => {
    expect((await del(undefined, JSON.stringify({ confirm: "CANCELLA" }))).status).toBe(401);
  });

  it("delete removes user, sessions and progress; the old cookie is 401", async () => {
    const { cookie } = await register();
    const other = await register();
    await put("reti", cookie, defaultState());
    await put("reti", other.cookie, defaultState());

    const res = await del(cookie, JSON.stringify({ confirm: "CANCELLA" }));
    expect(res.status).toBe(204);
    expect(res.headers.get("Set-Cookie")).toMatch(/Max-Age=0/);
    expect(res.headers.get("Clear-Site-Data")).toBe('"cache"');

    const count = async (t: string) => (await env.DB.prepare(`SELECT count(*) AS n FROM ${t}`).first<{ n: number }>())!.n;
    expect(await count("users")).toBe(1);
    expect(await count("sessions")).toBe(1);
    expect(await count("progress")).toBe(1);
    expect((await api("/api/me", {}, cookie)).status).toBe(401);
    expect((await api("/api/me", {}, other.cookie)).status).toBe(200);
  });
});
