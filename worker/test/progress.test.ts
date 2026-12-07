import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { defaultState, migrate, recordAnswer, sameState, type State } from "../../shared/state";
import type { Env } from "../src/env";
import { sha256Hex } from "../src/lib/crypto";
import { BodyError, MAX_BODY, readJson } from "../src/lib/body";
import { MAX_PROGRESS_BYTES, saveProgress } from "../src/routes/progress";
import { api, register } from "./helpers";

const get = (subject: string, cookie?: string) => api(`/api/progress/${subject}`, {}, cookie);
const put = (subject: string, body: BodyInit, cookie?: string, headers: HeadersInit = {}, bindings: Env = env) =>
  api(`/api/progress/${subject}`, { method: "PUT", headers, body }, cookie, bindings);
const putData = (subject: string, data: unknown, cookie?: string, bindings: Env = env) => put(subject, JSON.stringify({ data }), cookie, {}, bindings);

const answered = (device: string, quiz: number, ok: boolean, now = 1_000): State => {
  const s = defaultState();
  recordAnswer(s, quiz, ok, device, now);
  return s;
};

async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Response(text).body!.pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const userIdOf = async (cookie: string): Promise<string> =>
  (await env.DB.prepare("SELECT user_id AS id FROM sessions WHERE token_hash = ?1").bind(await sha256Hex(cookie.split("=")[1])).first<{ id: string }>())!.id;

/** A D1 handle whose next `times` progress writes are each preceded by `competitor`, so the conditional write loses the race. */
function racingDb(db: D1Database, competitor: () => Promise<unknown>, times: number): D1Database {
  let left = times;
  return {
    prepare(sql: string) {
      const stmt = db.prepare(sql);
      if (!/^(UPDATE|INSERT INTO) progress/.test(sql)) return stmt;
      return {
        bind: (...args: unknown[]) => {
          const bound = stmt.bind(...args);
          return { run: async () => { if (left-- > 0) await competitor(); return bound.run(); } };
        },
      };
    },
  } as unknown as D1Database;
}

/** Distinct keys `prefix0`, `prefix1`, … with value 1, at least `bytes` long once serialised. */
function keys(prefix: string, bytes: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 0, len = 2; len < bytes; i++) {
    const k = `${prefix}${i}`;
    out[k] = 1;
    len += k.length + 5; // "k":1,
  }
  return out;
}

const totals = (s: State) => Object.values(s.h).flatMap(e => Object.values(e.n)).reduce((t, c) => ({ ok: t.ok + c.ok, ko: t.ko + c.ko }), { ok: 0, ko: 0 });

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM users").run();
  await env.DB.prepare("DELETE FROM sessions").run();
  await env.DB.prepare("DELETE FROM progress").run();
});

describe("/api/progress/:subject", () => {
  it("GET with no saved progress returns data null, rev 0", async () => {
    const { cookie } = await register();
    const res = await get("reti", cookie);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: null, rev: 0 });
  });

  it("PUT then GET returns the merged state", async () => {
    const { cookie } = await register();
    const s = answered("devA", 1, true);
    const res = await putData("reti", s, cookie);
    expect(res.status).toBe(200);
    const put1 = (await res.json()) as { data: State; rev: number };
    expect(put1.rev).toBe(1);
    expect(sameState(put1.data, s)).toBe(true);

    const got = (await (await get("reti", cookie)).json()) as { data: State; rev: number };
    expect(got.rev).toBe(1);
    expect(sameState(got.data, s)).toBe(true);
    const row = await env.DB.prepare("SELECT ver FROM progress").first<{ ver: number }>();
    expect(row?.ver).toBe(2);
  });

  it("subjects are separate", async () => {
    const { cookie } = await register();
    expect((await putData("reti", answered("devA", 1, true), cookie)).status).toBe(200);
    expect(await (await get("fisica2", cookie)).json()).toEqual({ data: null, rev: 0 });
  });

  it("users are separate", async () => {
    const a = await register(), b = await register();
    expect((await putData("reti", answered("devA", 1, true), a.cookie)).status).toBe(200);
    expect(await (await get("reti", b.cookie)).json()).toEqual({ data: null, rev: 0 });
  });

  it("unknown subject is 404 unknown_subject", async () => {
    const { cookie } = await register();
    for (const res of [await get("chimica", cookie), await putData("chimica", defaultState(), cookie)]) {
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: "unknown_subject" });
    }
  });

  it("repeating the same PUT changes nothing and keeps rev", async () => {
    const { cookie } = await register();
    const s = answered("devA", 1, true);
    await putData("reti", s, cookie);
    const before = await env.DB.prepare("SELECT data, rev, updated_at AS at FROM progress").first();
    const res = await putData("reti", s, cookie);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { rev: number }).rev).toBe(1);
    expect(await env.DB.prepare("SELECT data, rev, updated_at AS at FROM progress").first()).toEqual(before);
  });

  it("two parallel PUTs from two devices lose no answers", async () => {
    const { cookie } = await register();
    const a = answered("devA", 1, true), b = answered("devB", 2, false);
    const [ra, rb] = await Promise.all([putData("reti", a, cookie), putData("reti", b, cookie)]);
    expect([ra.status, rb.status]).toEqual([200, 200]);
    const got = (await (await get("reti", cookie)).json()) as { data: State; rev: number };
    expect(Object.keys(got.data.h).sort()).toEqual(["1", "2"]);
    expect(totals(got.data)).toEqual({ ok: 1, ko: 1 });
  });

  it("accepts a gzip body", async () => {
    const { cookie } = await register();
    const s = answered("devA", 7, true);
    const res = await put("reti", await gzip(JSON.stringify({ data: s })), cookie, { "Content-Encoding": "gzip" });
    expect(res.status).toBe(200);
    expect(sameState(((await res.json()) as { data: State }).data, s)).toBe(true);
  });

  it("rejects a body over 512 KB with 413", async () => {
    const { cookie } = await register();
    const res = await put("reti", JSON.stringify({ data: { pad: "x".repeat(MAX_BODY) } }), cookie);
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_large" });
  });

  it("rejects a gzip bomb with 413", async () => {
    const { cookie } = await register();
    const bomb = await gzip(JSON.stringify({ data: "0".repeat(10 * 1024 * 1024) }));
    expect(bomb.byteLength).toBeLessThan(64 * 1024);
    const res = await put("reti", bomb, cookie, { "Content-Encoding": "gzip" });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_large" });
    expect(await env.DB.prepare("SELECT count(*) AS n FROM progress").first("n")).toBe(0);
  });

  it("rejects a corrupt gzip stream and an unknown encoding with 400", async () => {
    const { cookie } = await register();
    const good = await gzip(JSON.stringify({ data: defaultState() }));
    const corrupt = good.slice(0, 20);
    for (const [body, enc] of [[corrupt, "gzip"], [new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), "gzip"], [JSON.stringify({ data: {} }), "br"]] as const) {
      const res = await put("reti", body, cookie, { "Content-Encoding": enc });
      expect(res.status, enc).toBe(400);
      expect(await res.json()).toEqual({ error: "bad_request" });
    }
  });

  it("rejects malformed JSON and a missing data field with 400", async () => {
    const { cookie } = await register();
    for (const body of ["{", "", "null", "[]", JSON.stringify({ other: 1 }), new Uint8Array([0xff, 0xfe])]) {
      const res = await put("reti", body, cookie);
      expect(res.status, String(body)).toBe(400);
      expect(await res.json()).toEqual({ error: "bad_request" });
    }
  });

  it("garbage inside data is sanitised by migrate, not stored raw", async () => {
    const { cookie } = await register();
    const garbage = { h: "x", epoch: "y" };
    const res = await putData("reti", garbage, cookie);
    expect(res.status).toBe(200);
    const row = await env.DB.prepare("SELECT data FROM progress").first<{ data: string }>();
    expect(sameState(JSON.parse(row!.data), migrate(garbage))).toBe(true);
  });

  it("a corrupt stored row never 500s: GET returns a valid state, PUT merges over it", async () => {
    const { cookie } = await register();
    const id = await userIdOf(cookie);
    await env.DB.prepare("INSERT INTO progress (user_id, subject, data, ver, rev, updated_at) VALUES (?1, 'reti', 'not json{', 2, 4, 0)").bind(id).run();

    const got = await get("reti", cookie);
    expect(got.status).toBe(200);
    const g = (await got.json()) as { data: State; rev: number };
    expect(g.rev).toBe(4);
    expect(sameState(g.data, migrate(null))).toBe(true);

    const s = answered("devA", 3, true);
    const res = await putData("reti", s, cookie);
    expect(res.status).toBe(200);
    const p = (await res.json()) as { data: State; rev: number };
    expect(p.rev).toBe(5);
    expect(sameState(p.data, s)).toBe(true);
    const row = await env.DB.prepare("SELECT data FROM progress WHERE user_id = ?1").bind(id).first<{ data: string }>();
    expect(sameState(JSON.parse(row!.data), s)).toBe(true);
  });

  it("a PUT that would grow the saved row past MAX_PROGRESS_BYTES is 413 and leaves the row unchanged", async () => {
    const { cookie } = await register();
    // Chapter keys: each PUT is under MAX_BODY, but the union of the two is over the row cap.
    const chapters = (prefix: string, bytes: number) => ({ ...defaultState(), cs: keys(prefix, bytes) });
    const first = await putData("reti", chapters("a", MAX_PROGRESS_BYTES * 0.6), cookie);
    expect(first.status).toBe(200);
    const before = await env.DB.prepare("SELECT data, rev, updated_at AS at FROM progress").first();

    const res = await putData("reti", chapters("b", MAX_PROGRESS_BYTES * 0.6), cookie);
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too_large" });
    expect(await env.DB.prepare("SELECT data, rev, updated_at AS at FROM progress").first()).toEqual(before);

    // A normal answer still goes through.
    expect((await putData("reti", answered("devA", 1, true), cookie)).status).toBe(200);
  });

  it("a first PUT whose state alone is over MAX_PROGRESS_BYTES writes no row", async () => {
    const { cookie } = await register();
    const userId = await userIdOf(cookie);
    const cs = keys("c", MAX_PROGRESS_BYTES + 1);
    expect(await saveProgress(env.DB, userId, "reti", { ...defaultState(), cs })).toBe("too_large");
    expect(await env.DB.prepare("SELECT count(*) AS n FROM progress").first("n")).toBe(0);
  });

  it("PUT without a session is 401", async () => {
    const res = await putData("reti", defaultState());
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "no_session" });
    expect((await get("reti")).status).toBe(401);
  });
});

describe("optimistic concurrency", () => {
  it("a write that loses the race re-reads, merges and keeps both changes", async () => {
    const { cookie } = await register();
    const userId = await userIdOf(cookie);
    const mine = answered("devA", 1, true), theirs = answered("devB", 2, false);
    const db = racingDb(env.DB, () => saveProgress(env.DB, userId, "reti", theirs), 1);
    const out = await saveProgress(db, userId, "reti", mine);
    if (!out || out === "too_large") throw new Error(`unexpected ${out}`);
    expect(out.rev).toBe(2);
    const got = (await (await get("reti", cookie)).json()) as { data: State; rev: number };
    expect(got.rev).toBe(2);
    expect(Object.keys(got.data.h).sort()).toEqual(["1", "2"]);
    expect(totals(got.data)).toEqual({ ok: 1, ko: 1 });
  });

  it("an UPDATE that loses the race also retries", async () => {
    const { cookie } = await register();
    const userId = await userIdOf(cookie);
    await saveProgress(env.DB, userId, "reti", answered("devA", 1, true));
    let n = 0;
    const db = racingDb(env.DB, () => saveProgress(env.DB, userId, "reti", answered(`devB${n}`, 10 + n++, true)), 2);
    const out = await saveProgress(db, userId, "reti", answered("devC", 3, false));
    if (!out || out === "too_large") throw new Error(`unexpected ${out}`);
    expect(out.rev).toBe(4); // 1 + two competitor writes + ours
    expect(Object.keys(out.data.h).sort()).toEqual(["1", "10", "11", "3"]);
  });

  it("after 3 lost attempts the route answers 503 busy", async () => {
    const { cookie } = await register();
    const userId = await userIdOf(cookie);
    let n = 0;
    const db = racingDb(env.DB, () => saveProgress(env.DB, userId, "reti", answered(`other${n}`, 100 + n++, true)), 3);
    const res = await putData("reti", answered("devA", 1, true), cookie, { ...env, DB: db });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "busy" });
    expect(n).toBe(3);
    const got = (await (await get("reti", cookie)).json()) as { data: State; rev: number };
    expect(got.rev).toBe(3);
    expect(got.data.h["1"]).toBeUndefined();
  });
});

describe("readJson", () => {
  const req = (body: BodyInit, headers: HeadersInit = {}) => new Request("http://localhost/", { method: "PUT", body, headers });
  const code = (p: Promise<unknown>) => p.then(() => "ok", (e: unknown) => (e instanceof BodyError ? e.code : "other"));

  it("parses plain and gzip JSON", async () => {
    expect(await readJson(req('{"a":1}'), 100)).toEqual({ a: 1 });
    expect(await readJson(req(await gzip('{"a":2}'), { "Content-Encoding": "gzip" }), 100)).toEqual({ a: 2 });
  });

  it("caps raw and decompressed bytes", async () => {
    expect(await code(readJson(req("1".repeat(101)), 100))).toBe("too_large");
    expect(await code(readJson(req("1".repeat(100)), 100))).toBe("ok");
    expect(await code(readJson(req("1".repeat(50), { "Content-Length": "500" }), 100))).toBe("too_large");
    expect(await code(readJson(req(await gzip("1".repeat(101)), { "Content-Encoding": "gzip" }), 100))).toBe("too_large");
    expect(await code(readJson(req(await gzip("1".repeat(100)), { "Content-Encoding": "gzip" }), 100))).toBe("ok");
  });

  it("classifies bad JSON and bad encodings", async () => {
    expect(await code(readJson(req("{"), 100))).toBe("bad_json");
    expect(await code(readJson(req("x", { "Content-Encoding": "deflate" }), 100))).toBe("bad_encoding");
    expect(await code(readJson(req(new Uint8Array([9, 9, 9]), { "Content-Encoding": "gzip" }), 100))).toBe("bad_encoding");
  });
});
