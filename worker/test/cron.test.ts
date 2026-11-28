import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { INACTIVE_MS, scheduled } from "../src/cron";

const DAY = 86_400_000;
const run = () => scheduled({} as ScheduledController, env, {} as ExecutionContext);
const count = async (table: string) => (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())!.n;
const day = (ago: number) => new Date(Date.now() - ago * DAY).toISOString().slice(0, 10);

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM users").run();
  await env.DB.prepare("DELETE FROM sessions").run();
  await env.DB.prepare("DELETE FROM usage").run();
});

describe("nightly clean-up", () => {
  it("cron deletes users inactive for more than 90 days with their data", async () => {
    expect(INACTIVE_MS).toBe(90 * DAY);
    const now = Date.now();
    for (const [id, seen] of [["old", now - 91 * DAY], ["fresh", now - 89 * DAY]] as const) {
      await env.DB.prepare("INSERT INTO users(id, code_hash, created_at, last_seen) VALUES (?, ?, ?, ?)").bind(id, `h-${id}`, now - 200 * DAY, seen).run();
      await env.DB.prepare("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(`t-${id}`, id, now + DAY).run();
      await env.DB.prepare("INSERT INTO progress(user_id, subject, data, ver, rev, updated_at) VALUES (?, 'reti', '{}', 1, 1, ?)").bind(id, now).run();
    }
    await run();
    const users = await env.DB.prepare("SELECT id FROM users").all<{ id: string }>();
    expect(users.results.map((r) => r.id)).toEqual(["fresh"]);
    const prog = await env.DB.prepare("SELECT user_id FROM progress").all<{ user_id: string }>();
    expect(prog.results.map((r) => r.user_id)).toEqual(["fresh"]);
    const sess = await env.DB.prepare("SELECT user_id FROM sessions").all<{ user_id: string }>();
    expect(sess.results.map((r) => r.user_id)).toEqual(["fresh"]);
  });

  it("cron deletes expired sessions and old usage rows", async () => {
    const now = Date.now();
    await env.DB.prepare("INSERT INTO users(id, code_hash, created_at, last_seen) VALUES ('u', 'h', ?, ?)").bind(now, now).run();
    for (const [t, exp] of [["expired", now - 1000], ["valid", now + DAY]] as const) {
      await env.DB.prepare("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, 'u', ?)").bind(t, exp).run();
    }
    for (const [d, n] of [[day(8), 1], [day(30), 1], [day(6), 2], [day(0), 3]] as const) {
      await env.DB.prepare("INSERT INTO usage(day, n) VALUES (?, ?)").bind(d, n).run();
    }
    await run();
    const sess = await env.DB.prepare("SELECT token_hash FROM sessions").all<{ token_hash: string }>();
    expect(sess.results.map((r) => r.token_hash)).toEqual(["valid"]);
    const usage = await env.DB.prepare("SELECT day FROM usage ORDER BY day").all<{ day: string }>();
    expect(usage.results.map((r) => r.day)).toEqual([day(6), day(0)]);
    expect(await count("users")).toBe(1);
  });
});
