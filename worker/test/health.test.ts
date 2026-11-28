import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { app } from "../src/index";

describe("worker skeleton (5.1)", () => {
  it("applies the migration: users, sessions, progress and usage exist", async () => {
    const res = await app.request("/api/health", {}, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, tables: 4 });
  });

  it("answers unknown /api routes with a short JSON 404", async () => {
    const res = await app.request("/api/nope", {}, env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });

  it("enforces foreign keys and cascades user deletion", async () => {
    const db = env.DB;
    await expect(
      db.prepare("INSERT INTO progress (user_id, subject, data, ver, rev, updated_at) VALUES ('ghost', 'reti', '{}', 1, 1, 0)").run(),
    ).rejects.toThrow();

    await db.prepare("INSERT INTO users (id, code_hash, created_at, last_seen) VALUES ('u1', 'h1', 0, 0)").run();
    await db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('t1', 'u1', 1)").run();
    await db.prepare("INSERT INTO progress (user_id, subject, data, ver, rev, updated_at) VALUES ('u1', 'reti', '{}', 1, 1, 0)").run();
    await db.prepare("INSERT INTO progress (user_id, subject, data, ver, rev, updated_at) VALUES ('u1', 'fisica2', '{}', 1, 1, 0)").run();
    await db.prepare("DELETE FROM users WHERE id = 'u1'").run();
    const s = await db.prepare("SELECT count(*) AS n FROM sessions").first<{ n: number }>();
    const p = await db.prepare("SELECT count(*) AS n FROM progress").first<{ n: number }>();
    expect(s?.n).toBe(0);
    expect(p?.n).toBe(0);
  });
});
