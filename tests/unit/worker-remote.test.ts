// Remote for the web app (src/store/worker-remote.ts) against a fake fetch that records calls and answers from a queue.
import { describe, expect, test, vi } from "vitest";
import { workerRemote } from "../../src/store/worker-remote";
import type { SyncStatus } from "../../src/store/remote";
import { defaultState, type State } from "../../shared/state";

type Call = { url: string; init: RequestInit };
type Answer = { status: number; body?: unknown } | Error | Promise<{ status: number; body?: unknown }>;

function fakeFetch(answers: Answer[]) {
  const calls: Call[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const a = answers.shift();
    if (a === undefined) throw new Error("no answer queued");
    if (a instanceof Error) throw a;
    const r = await a;
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status });
  }) as unknown as typeof fetch;
  return { calls, fn };
}

function setup(answers: Answer[]) {
  const f = fakeFetch(answers);
  const doc = Object.assign(new EventTarget(), { visibilityState: "hidden" as DocumentVisibilityState });
  const win = new EventTarget();
  const statuses: SyncStatus[] = [], got: unknown[] = [];
  const onExpired = vi.fn();
  const remote = workerRemote({ subject: "fisica2", onExpired, fetch: f.fn, doc, win });
  const connect = () => remote.connect(d => got.push(d), s => statuses.push(s));
  return { f, doc, win, statuses, got, onExpired, remote, connect };
}

const tick = () => new Promise<void>(r => setTimeout(r, 0));
const headers = (c: Call) => c.init.headers as Record<string, string>;
const ok = (body: unknown) => ({ status: 200, body });
const gunzip = async (b: Uint8Array) =>
  JSON.parse(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
const bigState = (n: number): State => ({ ...defaultState(), junk: "x".repeat(n) } as unknown as State);

describe("connect", () => {
  test("connect GETs the subject and hands data to onRemote", async () => {
    const t = setup([ok({ data: { a: 1 }, rev: 3 })]);
    await t.connect();
    expect(t.f.calls[0].url).toBe("/api/progress/fisica2");
    expect(t.f.calls[0].init.credentials).toBe("same-origin");
    expect(t.statuses[0]).toBe("connecting");
    expect(t.got).toEqual([{ a: 1 }]);
  });

  test("connect with 401 calls onExpired and never onRemote", async () => {
    const t = setup([{ status: 401 }]);
    await t.connect();
    expect(t.onExpired).toHaveBeenCalledTimes(1);
    expect(t.got).toEqual([]);
    expect(t.statuses).toContain("unavailable");
  });

  test("other statuses are failed", async () => {
    const t = setup([{ status: 500 }]);
    await t.connect();
    expect(t.statuses.at(-1)).toBe("failed");
    expect(t.got).toEqual([]);
  });

  test("network error is unreachable, then visible retries and delivers", async () => {
    const t = setup([new Error("offline"), ok({ data: { b: 2 }, rev: 1 })]);
    await t.connect();
    expect(t.statuses.at(-1)).toBe("unreachable");
    t.doc.visibilityState = "visible";
    t.doc.dispatchEvent(new Event("visibilitychange"));
    await tick();
    expect(t.f.calls).toHaveLength(2);
    expect(t.got).toEqual([{ b: 2 }]);
  });

  test("online event retries too", async () => {
    const t = setup([new Error("offline"), ok({ data: null, rev: 0 })]);
    await t.connect();
    t.win.dispatchEvent(new Event("online"));
    await tick();
    expect(t.f.calls).toHaveLength(2);
    expect(t.got).toEqual([null]);
  });

  test("hidden does not retry", async () => {
    const t = setup([new Error("offline")]);
    await t.connect();
    t.doc.dispatchEvent(new Event("visibilitychange"));
    await tick();
    expect(t.f.calls).toHaveLength(1);
  });

  test("no overlapping GETs", async () => {
    let release: (v: { status: number; body?: unknown }) => void = () => {};
    const pending = new Promise<{ status: number; body?: unknown }>(r => { release = r; });
    const t = setup([pending, ok({ data: null, rev: 0 })]);
    const c = t.connect();
    t.doc.visibilityState = "visible";
    t.doc.dispatchEvent(new Event("visibilitychange"));
    t.doc.dispatchEvent(new Event("visibilitychange"));
    await tick();
    expect(t.f.calls).toHaveLength(1);
    release(ok({ data: { z: 1 }, rev: 1 }));
    await c;
    expect(t.got).toEqual([{ z: 1 }]);
  });
});

describe("push", () => {
  test("push PUTs JSON and passes the merged state back", async () => {
    const t = setup([ok({ data: null, rev: 0 }), ok({ data: { merged: true }, rev: 2 })]);
    await t.connect();
    const s = defaultState();
    await t.remote.push(s);
    const c = t.f.calls[1];
    expect(c.url).toBe("/api/progress/fisica2");
    expect(c.init.method).toBe("PUT");
    expect(headers(c)["Content-Type"]).toBe("application/json");
    expect(c.init.body).toBe(JSON.stringify({ data: s }));
    expect(t.got).toEqual([null, { merged: true }]);
  });

  test("push gzips a large body", async () => {
    const t = setup([ok({ data: null, rev: 1 })]);
    const s = bigState(5000);
    await t.remote.push(s);
    const c = t.f.calls[0];
    expect(headers(c)["Content-Encoding"]).toBe("gzip");
    expect(headers(c)["Content-Type"]).toBe("application/json");
    expect(await gunzip(c.init.body as Uint8Array)).toEqual({ data: s });
  });

  test("push rejects on 401 and calls onExpired", async () => {
    const t = setup([{ status: 401 }]);
    await expect(t.remote.push(defaultState())).rejects.toThrow();
    expect(t.onExpired).toHaveBeenCalledTimes(1);
  });

  test("push rejects on server and network errors", async () => {
    const t = setup([{ status: 503 }, new Error("offline")]);
    await expect(t.remote.push(defaultState())).rejects.toThrow();
    await expect(t.remote.push(defaultState())).rejects.toThrow();
    expect(t.onExpired).not.toHaveBeenCalled();
  });

  test("push rejects on 413 too_large like any failed PUT: no onExpired, no merged state", async () => {
    const t = setup([ok({ data: null, rev: 0 }), { status: 413, body: { error: "too_large" } }]);
    await t.connect();
    await expect(t.remote.push(defaultState())).rejects.toThrow("push failed: 413");
    expect(t.onExpired).not.toHaveBeenCalled();
    expect(t.got).toEqual([null]);
  });

  test("onTooLarge is called on 413 only", async () => {
    const f = fakeFetch([{ status: 413 }, { status: 503 }, { status: 429 }, ok({ data: null, rev: 1 })]);
    const onTooLarge = vi.fn();
    const remote = workerRemote({ subject: "reti", onExpired: vi.fn(), onTooLarge, fetch: f.fn });
    await expect(remote.push(defaultState())).rejects.toThrow("push failed: 413");
    expect(onTooLarge).toHaveBeenCalledTimes(1);
    await expect(remote.push(defaultState())).rejects.toThrow("push failed: 503");
    await expect(remote.push(defaultState())).rejects.toThrow("push failed: 429");
    await remote.push(defaultState());
    expect(onTooLarge).toHaveBeenCalledTimes(1);
  });

  test("push rejects on 429 and keeps the state unsent", async () => {
    const t = setup([{ status: 429 }]);
    await expect(t.remote.push(defaultState())).rejects.toThrow("push failed: 429");
    expect(t.onExpired).not.toHaveBeenCalled();
  });
});

describe("flush", () => {
  test("flush sends a small state with keepalive before returning", () => {
    const t = setup([ok({})]);
    t.remote.flush(defaultState());
    expect(t.f.calls).toHaveLength(1);
    expect(t.f.calls[0].init.keepalive).toBe(true);
    expect(t.f.calls[0].init.method).toBe("PUT");
    expect(headers(t.f.calls[0])["Content-Type"]).toBe("application/json");
  });

  test("flush compresses a state over 60 KB", async () => {
    const t = setup([ok({})]);
    const s = bigState(70000);
    t.remote.flush(s);
    expect(t.f.calls).toHaveLength(0);
    await vi.waitFor(() => expect(t.f.calls).toHaveLength(1));
    expect(headers(t.f.calls[0])["Content-Encoding"]).toBe("gzip");
    expect(t.f.calls[0].init.keepalive).toBe(true);
    expect(await gunzip(t.f.calls[0].init.body as Uint8Array)).toEqual({ data: s });
  });

  test("flush ignores errors", async () => {
    const t = setup([new Error("offline")]);
    t.remote.flush(defaultState());
    await tick();
  });
});
