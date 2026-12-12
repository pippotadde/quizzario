import { afterEach, describe, expect, test, vi } from "vitest";
import { deleteRequest, exportRequest, getProgress, login, logoutRequest, me, putProgress, register, ERROR_TEXT, type ApiResult } from "../../src/web/api";
import { takeInvite } from "../../src/web/invite";
import { checkOwner, meLimit, offlineOwner, syncedKey, webKey, DEVICE_KEY, WEB_KEYS, type KV } from "../../src/web/owner";
import { chooseDevice, deviceFor, SECRET_KEY } from "../../src/web/device";
import { defaultState, histView, mergeState, migrate } from "../../shared/state";
import { NAV_TIMEOUT_MS } from "../../src/sw/policy";
import { clearContentCache } from "../../src/web/content-cache";
import { createStore } from "../../src/store/store";
import { readFileSync } from "node:fs";
import { SUBJECTS, type SubjectId } from "../../shared/subjects";
import { logout } from "../../src/web/logout";
import { deleteAccount, exportAccount, pushLocal } from "../../src/web/account";
import { headersFile, unhashedAssets } from "../../dev/vite-web.mjs";
import { CONTACT_EMAIL, PAGE_CSP } from "../../dev/legal-pages.mjs";
import { REPORT_INFO, SUMMARY_BUTTON, TOAST_CLAUDE, TOAST_WEB, TOO_LARGE_TEXT, fixToast, setWebTexts, showTooLarge } from "../../src/web/report-text";
import { workerRemote } from "../../src/store/worker-remote";

const reply = (status: number, body?: unknown) => (async () => new Response(body === undefined ? null : JSON.stringify(body), { status })) as unknown as typeof fetch;
const mem = (init: Record<string, string> = {}): KV & { m: Map<string, string> } => {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe("takeInvite", () => {
  test("takeInvite reads and strips the fragment", () => {
    const replaceState = vi.fn();
    const code = takeInvite({ hash: "#invito=abc%2Bdef", pathname: "/", search: "?x=1" }, { replaceState, state: { s: 1 } });
    expect(code).toBe("abc+def");
    expect(replaceState).toHaveBeenCalledWith({ s: 1 }, "", "/?x=1");
    const other = vi.fn();
    expect(takeInvite({ hash: "#c01", pathname: "/", search: "" }, { replaceState: other, state: null })).toBeNull();
    expect(other).not.toHaveBeenCalled();
  });
});

describe("api", () => {
  test("login maps 401 and 400 to invalid_code", async () => {
    expect(await login("x", reply(204))).toEqual({ ok: true, value: null });
    expect(await login("x", reply(401, { error: "invalid_code" }))).toEqual({ ok: false, error: "invalid_code" });
    expect(await login("x", reply(400, { error: "bad_request" }))).toEqual({ ok: false, error: "invalid_code" });
  });
  test("register maps 403/409/429", async () => {
    expect(await register("i", reply(201, { code: "ABC" }))).toEqual({ ok: true, value: { code: "ABC" } });
    expect(await register("i", reply(403, { error: "invite_invalid" }))).toEqual({ ok: false, error: "invite_invalid" });
    expect(await register("i", reply(409, { error: "full" }))).toEqual({ ok: false, error: "full" });
    expect(await register("i", reply(429, { error: "rate_limited" }))).toEqual({ ok: false, error: "rate_limited" });
  });
  test("503 daily_limit, fetch throwing is network, 500 is server", async () => {
    expect(await login("x", reply(503, { error: "daily_limit" }))).toEqual({ ok: false, error: "daily_limit" });
    expect(await login("x", (async () => { throw new TypeError("x"); }) as unknown as typeof fetch)).toEqual({ ok: false, error: "network" });
    expect(await login("x", reply(500))).toEqual({ ok: false, error: "server" });
    expect(await putProgress("reti", {}, reply(503, { error: "busy" }))).toBe(false);
  });
  test("me returns null on 401 and createdAt otherwise", async () => {
    expect(await me(reply(401))).toEqual({ ok: true, value: null });
    expect(await me(reply(200, { subjects: [], createdAt: 5 }))).toEqual({ ok: true, value: { createdAt: 5 } });
  });
  describe("me with a time limit", () => {
    afterEach(() => { vi.useRealTimers(); });
    const never = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;

    test("a /api/me slower than the limit is a network error, and its request is aborted", async () => {
      vi.useFakeTimers();
      let signal: AbortSignal | undefined;
      const f = ((_u: string, init?: RequestInit) => { signal = init?.signal ?? undefined; return new Promise<Response>(() => {}); }) as unknown as typeof fetch;
      let settled: unknown;
      void me(f, NAV_TIMEOUT_MS).then((r) => { settled = r; });
      await vi.advanceTimersByTimeAsync(NAV_TIMEOUT_MS - 1);
      expect(settled).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      expect(settled).toEqual({ ok: false, error: "network" });
      expect(signal?.aborted).toBe(true);
    });

    test("an answer within the limit is used as usual", async () => {
      vi.useFakeTimers();
      expect(await me(reply(200, { createdAt: 7 }), NAV_TIMEOUT_MS)).toEqual({ ok: true, value: { createdAt: 7 } });
      expect(await me(reply(401), NAV_TIMEOUT_MS)).toEqual({ ok: true, value: null });
    });

    test("without a limit /api/me waits as long as it takes", async () => {
      vi.useFakeTimers();
      let settled: unknown;
      void me(never).then((r) => { settled = r; });
      await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
      expect(settled).toBeUndefined();
    });

    test("the limit applies only when this browser has an offline owner", () => {
      expect(meLimit(null)).toBeUndefined();
      expect(meLimit(mem())).toBeUndefined();
      expect(meLimit(mem({ "quizWeb.owner": "123" }))).toBe(NAV_TIMEOUT_MS);
    });
  });

  test("logoutRequest sends JSON", async () => {
    const f = vi.fn(reply(204));
    expect(await logoutRequest(f as unknown as typeof fetch)).toEqual({ ok: true, value: null });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/logout");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(init.body).toBe("{}");
  });
  test("putProgress sends {data} as JSON", async () => {
    const f = vi.fn(reply(204));
    expect(await putProgress("fisica2", { a: 1 }, f as unknown as typeof fetch)).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/progress/fisica2");
    expect(init.method).toBe("PUT");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ data: { a: 1 } }));
  });
  test("error texts are in place", () => {
    expect(ERROR_TEXT.full).toBe("La classe è al completo: non si possono creare altri account.");
  });
});

describe("checkOwner", () => {
  test("WEB_KEYS holds every subject's progress and the code", () => {
    for (const id of Object.keys(SUBJECTS)) expect(WEB_KEYS).toContain(`quizWeb.${id}.v1`);
    expect(WEB_KEYS).toContain("quizWeb.code");
  });
  test("checkOwner clears another user's data", () => {
    const s = mem({ "quizWeb.owner": "1", "quizWeb.reti.v1": "{}", "quizWeb.code": "c", "quizApp.subject": "reti" });
    checkOwner(s, 2);
    for (const k of WEB_KEYS) expect(s.m.has(k)).toBe(false);
    expect(s.m.get("quizWeb.owner")).toBe("2");
    expect(s.m.has("quizApp.subject")).toBe(true);
  });
  test("keeps the same user's data", () => {
    const s = mem({ "quizWeb.owner": "2", "quizWeb.reti.v1": "{}" });
    checkOwner(s, 2);
    expect(s.m.get("quizWeb.reti.v1")).toBe("{}");
    checkOwner(null, 3);
  });
  test("clears data that have no owner (left behind by a logout that raced a deletion)", () => {
    const t = mem({ "quizWeb.reti.v1": "{}", "quizWeb.code": "c", "quizApp.subject": "reti" });
    checkOwner(t, 3);
    for (const k of WEB_KEYS) expect(t.m.has(k)).toBe(false);
    expect(t.m.get("quizWeb.owner")).toBe("3");
    expect(t.m.has("quizApp.subject")).toBe(true);
  });
});

describe("logout", () => {
  const ok = { ok: true, value: null } as const;
  test("logout sends unsent progress first", async () => {
    const s = mem({ "quizWeb.reti.v1": '{"a":1}' });
    const order: string[] = [];
    const r = await logout({
      storage: s,
      putProgress: async (id, data) => { order.push("put:" + id + JSON.stringify(data)); return true; },
      logoutRequest: async () => { order.push("logout"); return ok; },
      confirmUnsent: async () => true,
      clearCache: async () => {},
    });
    expect(r).toBe("done");
    expect(order).toEqual(['put:reti{"a":1}', "logout"]);
  });
  test("logout cancelled keeps everything", async () => {
    const s = mem({ "quizWeb.reti.v1": "{}", "quizWeb.owner": "1" });
    const lr = vi.fn(async () => ok);
    const r = await logout({ storage: s, putProgress: async () => false, logoutRequest: lr, confirmUnsent: async () => false, clearCache: async () => {} });
    expect(r).toBe("cancelled");
    expect(lr).not.toHaveBeenCalled();
    expect(s.m.size).toBe(2);
  });
  test("logout server failure keeps local data", async () => {
    const s = mem({ "quizWeb.reti.v1": "{}", "quizWeb.owner": "1" });
    const r = await logout({ storage: s, putProgress: async () => true, logoutRequest: async () => ({ ok: false, error: "network" }), confirmUnsent: async () => true, clearCache: async () => {} });
    expect(r).toBe("network");
    expect(s.m.size).toBe(2);
  });
  test("logout done clears the keys", async () => {
    const s = mem({ "quizWeb.reti.v1": "{}", "quizWeb.code": "c", "quizWeb.owner": "1", "quizApp.subject": "reti" });
    const r = await logout({ storage: s, putProgress: async () => true, logoutRequest: async () => ok, confirmUnsent: async () => true, clearCache: async () => {} });
    expect(r).toBe("done");
    expect([...s.m.keys()]).toEqual(["quizApp.subject"]);
  });
  test("logout removes the device id (S12): left alone, the store would make a new one", async () => {
    const s = mem({ [DEVICE_KEY]: "d1", "quizApp.subject": "reti" });
    const first = createStore({ storage: s, key: "k", deviceKey: DEVICE_KEY, randomId: () => "x" });
    first.load();
    expect(first.device).toBe("d1");
    await logout({ storage: s, putProgress: async () => true, logoutRequest: async () => ok, confirmUnsent: async () => true, clearCache: async () => {} });
    expect(s.m.has(DEVICE_KEY)).toBe(false);
    const next = createStore({ storage: s, key: "k", deviceKey: DEVICE_KEY, randomId: () => "d2" });
    next.load();
    expect(next.device).toBe("d2");
  });
  test("two failing subjects ask once", async () => {
    const s = mem({ "quizWeb.reti.v1": "{}", "quizWeb.fisica2.v1": "{}", "quizWeb.owner": "1" });
    const confirm = vi.fn(async () => true);
    const put = vi.fn(async () => false);
    expect(await logout({ storage: s, putProgress: put, logoutRequest: async () => ok, confirmUnsent: confirm, clearCache: async () => {} })).toBe("done");
    expect(put).toHaveBeenCalledTimes(2);
    expect(confirm).toHaveBeenCalledTimes(1);
  });
  test("unparsable stored value counts as failed send", async () => {
    const s = mem({ "quizWeb.reti.v1": "{oops" });
    const confirm = vi.fn(async () => false);
    expect(await logout({ storage: s, putProgress: async () => true, logoutRequest: async () => ok, confirmUnsent: confirm, clearCache: async () => {} })).toBe("cancelled");
    expect(confirm).toHaveBeenCalled();
  });
});

describe("headersFile", () => {
  test("the service worker is always revalidated", () => {
    const lines = headersFile("H").split("\n");
    const i = lines.indexOf("/sw.js");
    expect(i).toBeGreaterThan(-1);
    expect(lines[i + 1]).toBe("  Cache-Control: no-cache");
  });

  test("hashed files under /assets are cached for a year, immutable", () => {
    const lines = headersFile("H").split("\n");
    const i = lines.indexOf("/assets/*");
    expect(i).toBeGreaterThan(-1);
    expect(lines[i + 1]).toBe("  Cache-Control: public, max-age=31536000, immutable");
  });

  test("only /assets/* is cached long (the shell, pages and service worker are not)", () => {
    const lines = headersFile("H").split("\n");
    lines.forEach((l, i) => {
      if (/max-age=31536000/.test(l)) expect(lines[i - 1]).toBe("/assets/*");
    });
  });

  test("unhashedAssets flags files under assets/ without a hash", () => {
    expect(unhashedAssets(["assets/index-DTht74ZD.js", "assets/math-B54ulcek.css", "assets/store-Bk_o-3CR.js", "index.html", "fonts/a.woff2"])).toEqual([]);
    expect(unhashedAssets(["assets/logo.svg", "assets/app.js", "assets/short-abc.js"])).toEqual(["assets/logo.svg", "assets/app.js", "assets/short-abc.js"]);
  });

  test("the Mappa CSP carries the script hash", () => {
    expect(headersFile("H")).toContain("script-src 'sha256-H'");
  });

  test("the Mappa CSP sandboxes the page even when it is opened on its own", () => {
    const lines = headersFile("H").split("\n");
    expect(lines[lines.indexOf("/mappa") + 1]).toMatch(/; sandbox allow-scripts(;|$)/);
  });

  test.each(["/privacy", "/termini", "/crediti"])("%s gets the CSP of the pages", (path) => {
    const lines = headersFile("H").split("\n");
    const i = lines.indexOf(path);
    expect(i).toBeGreaterThan(-1);
    expect(lines[i + 1]).toBe("  Content-Security-Policy: " + PAGE_CSP);
  });
});

describe("offlineOwner", () => {
  test("null storage or missing key gives null", () => {
    expect(offlineOwner(null)).toBeNull();
    expect(offlineOwner(mem())).toBeNull();
  });
  test("a positive integer is returned as a number", () => {
    expect(offlineOwner(mem({ "quizWeb.owner": "1733220000000" }))).toBe(1733220000000);
  });
  test.each(["abc", "0", "-5", "1.5", ""])("%j gives null", v => {
    expect(offlineOwner(mem({ "quizWeb.owner": v }))).toBeNull();
  });
});

describe("logout clears the content cache", () => {
  const ok = { ok: true, value: null } as const;
  test("once, after the keys are removed, on success", async () => {
    const s = mem({ "quizWeb.owner": "1", "quizWeb.code": "x" });
    const seen: boolean[] = [];
    const clearCache = vi.fn(async () => { seen.push(s.m.size === 0); });
    expect(await logout({ storage: s, putProgress: async () => true, logoutRequest: async () => ok, confirmUnsent: async () => true, clearCache })).toBe("done");
    expect(clearCache).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([true]);
  });
  test("not called when the request fails or the user cancels", async () => {
    const clearCache = vi.fn(async () => {});
    const s = mem({ "quizWeb.reti.v1": "{}" });
    await logout({ storage: s, putProgress: async () => true, logoutRequest: async () => ({ ok: false, error: "network" }), confirmUnsent: async () => true, clearCache });
    await logout({ storage: s, putProgress: async () => false, logoutRequest: async () => ok, confirmUnsent: async () => false, clearCache });
    expect(clearCache).not.toHaveBeenCalled();
  });
  test("a rejecting clearCache still gives done", async () => {
    const r = await logout({ storage: mem(), putProgress: async () => true, logoutRequest: async () => ok, confirmUnsent: async () => true, clearCache: async () => { throw new Error("x"); } });
    expect(r).toBe("done");
  });
});

describe("clearContentCache", () => {
  test("deletes the content cache by name", async () => {
    const spy = vi.fn(async () => true);
    await clearContentCache({ delete: spy });
    expect(spy).toHaveBeenCalledWith("qz-content");
  });
  test("resolves when delete rejects", async () => {
    await expect(clearContentCache({ delete: async () => { throw new Error("x"); } })).resolves.toBeUndefined();
  });
  test("resolves with no argument and no global caches", async () => {
    await expect(clearContentCache()).resolves.toBeUndefined();
  });
});

describe("account export and deletion", () => {
  const okNull = { ok: true, value: null } as const;
  test("exportRequest returns the body as text", async () => {
    const f = vi.fn(async () => new Response('{"app":"quizzario"}', { status: 200 }));
    expect(await exportRequest(f as unknown as typeof fetch)).toEqual({ ok: true, value: '{"app":"quizzario"}' });
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe("/api/export");
    expect((await exportRequest(reply(401, { error: "no_session" }))).ok).toBe(false);
    const down = (async () => { throw new TypeError("offline"); }) as unknown as typeof fetch;
    expect(await exportRequest(down)).toEqual({ ok: false, error: "network" });
  });
  test("deleteRequest sends the confirm word as JSON", async () => {
    const f = vi.fn(reply(204));
    expect(await deleteRequest(f as unknown as typeof fetch)).toEqual({ ok: true, value: null });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/me");
    expect(init.method).toBe("DELETE");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(init.body).toBe('{"confirm":"CANCELLA"}');
    expect(await deleteRequest(reply(400, { error: "confirm_required" }))).toEqual({ ok: false, error: "server" });
  });
  test("a 401 on export or delete is an expired session", async () => {
    expect(await exportRequest(reply(401, { error: "no_session" }))).toEqual({ ok: false, error: "session_expired" });
    expect(await deleteRequest(reply(401, { error: "no_session" }))).toEqual({ ok: false, error: "session_expired" });
    expect(await exportRequest(reply(401))).toEqual({ ok: false, error: "session_expired" });
    expect(ERROR_TEXT.session_expired).toBe("Sessione scaduta: entra di nuovo con il tuo codice.");
  });

  test("pushLocal with nothing stored is true and calls nothing", async () => {
    const put = vi.fn(async () => true);
    expect(await pushLocal(mem(), put)).toBe(true);
    expect(await pushLocal(null, put)).toBe(true);
    expect(put).not.toHaveBeenCalled();
  });
  test("pushLocal is false when a subject fails or is unreadable", async () => {
    expect(await pushLocal(mem({ "quizWeb.reti.v1": "{}" }), async () => false)).toBe(false);
    const put = vi.fn(async () => true);
    expect(await pushLocal(mem({ "quizWeb.reti.v1": "not json" }), put)).toBe(false);
    expect(await pushLocal(mem({ "quizWeb.reti.v1": "{}" }), async () => { throw new Error("x"); })).toBe(false);
  });

  test("exportAccount with an unsent subject saves the file and says it is incomplete", async () => {
    const save = vi.fn();
    const r = await exportAccount({ storage: mem({ "quizWeb.reti.v1": "{}" }), putProgress: async () => false, exportRequest: async () => ({ ok: true, value: "TEXT" }), save });
    expect(r).toEqual({ ok: true, complete: false });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("TEXT");
  });
  test("exportAccount with everything sent is complete", async () => {
    const save = vi.fn();
    const r = await exportAccount({ storage: mem({ "quizWeb.reti.v1": "{}" }), putProgress: async () => true, exportRequest: async () => ({ ok: true, value: "T" }), save });
    expect(r).toEqual({ ok: true, complete: true });
    expect(save).toHaveBeenCalledTimes(1);
  });
  test("exportAccount failure saves nothing", async () => {
    const save = vi.fn();
    const r = await exportAccount({ storage: mem(), putProgress: async () => true, exportRequest: async () => ({ ok: false, error: "network" }), save });
    expect(r).toEqual({ ok: false, error: "network" });
    expect(save).not.toHaveBeenCalled();
  });

  test("deleteAccount done removes the keys, then clears the cache", async () => {
    const init: Record<string, string> = { "quizWeb.owner": "1" };
    for (const k of WEB_KEYS) init[k] = "x";
    const s = mem(init);
    const order: string[] = [];
    const r = await deleteAccount({ storage: s, deleteRequest: async () => okNull, clearCache: async () => { order.push("cache:" + s.m.size); } });
    expect(r).toBe("done");
    expect(s.m.size).toBe(0);
    expect(order).toEqual(["cache:0"]);
  });
  test("deleteAccount removes the device id too (S12)", async () => {
    const s = mem({ [DEVICE_KEY]: "d1", "quizWeb.owner": "1" });
    expect(await deleteAccount({ storage: s, deleteRequest: async () => okNull, clearCache: async () => {} })).toBe("done");
    expect(s.m.has(DEVICE_KEY)).toBe(false);
  });
  test("DEVICE_KEY is the key the shared store uses", () => {
    expect(readFileSync("src/ui/store.ts", "utf8")).toContain(`deviceKey: "${DEVICE_KEY}"`);
  });
  test("deleteAccount failure keeps local data", async () => {
    for (const error of ["network", "server"] as const) {
      const s = mem({ "quizWeb.owner": "1", "quizWeb.reti.v1": "{}" });
      const clearCache = vi.fn(async () => {});
      expect(await deleteAccount({ storage: s, deleteRequest: async () => ({ ok: false, error }), clearCache })).toBe(error);
      expect(s.m.size).toBe(2);
      expect(clearCache).not.toHaveBeenCalled();
    }
  });
  test("a rejecting clearCache still gives done", async () => {
    expect(await deleteAccount({ storage: mem(), deleteRequest: async () => okNull, clearCache: async () => { throw new Error("x"); } })).toBe("done");
  });
  test("deleteAccount with null storage gives done", async () => {
    const clearCache = vi.fn(async () => {});
    expect(await deleteAccount({ storage: null, deleteRequest: async () => okNull, clearCache })).toBe("done");
    expect(clearCache).toHaveBeenCalledTimes(1);
  });
});

describe("web texts of the report (B15)", () => {
  test("the copied-summary toast loses «incollalo nella chat» in the web build only, and only that toast", () => {
    expect(TOAST_WEB).toBe("Riepilogo copiato negli appunti");
    expect(TOAST_WEB).not.toMatch(/chat|Claude/);
    const toast = (cls: string, text: string) => ({ nodeType: 1, classList: { contains: (c: string) => c === cls }, textContent: text });
    const a = toast("toast", TOAST_CLAUDE), b = toast("toast", "Copia non riuscita"), c = toast("other", TOAST_CLAUDE);
    for (const n of [a, b, c]) fixToast(n as unknown as Node);
    expect([a.textContent, b.textContent, c.textContent]).toEqual([TOAST_WEB, "Copia non riuscita", TOAST_CLAUDE]);
    expect(readFileSync("src/ui/home.ts", "utf8")).toContain(`toast("${TOAST_CLAUDE}")`); // the claude.ai text stays
  });
  test("the report box names the same contact address as the legal pages", () => {
    expect(REPORT_INFO).toContain(CONTACT_EMAIL);
    expect(REPORT_INFO).not.toMatch(/Claude/);
    expect(SUMMARY_BUTTON).toBe("Copia il riepilogo");
  });
  test("setWebTexts replaces the two texts, and does nothing when they are missing", () => {
    const button = { textContent: "Copia il riepilogo per Claude" }, info = { textContent: "Claude la legge" };
    const doc = { getElementById: (id: string) => (id === "report" ? button : null), querySelector: (sel: string) => (sel === "#qrep .rep-i" ? info : null) };
    setWebTexts(doc as unknown as Document);
    expect(button.textContent).toBe(SUMMARY_BUTTON);
    expect(info.textContent).toBe(REPORT_INFO);
    expect(() => setWebTexts({ getElementById: () => null, querySelector: () => null } as unknown as Document)).not.toThrow();
  });
});

describe("sync line after a 413 (B19)", () => {
  test("the text names the contact address", () => {
    expect(TOO_LARGE_TEXT).toBe(`I progressi di questa materia sono troppo grandi: scrivi a ${CONTACT_EMAIL}.`);
  });
  test("a PUT answered 413 leaves the too-large text, not the store's generic failure", async () => {
    const note = { textContent: "" };
    const doc = { getElementById: (id: string) => (id === "syncNote" ? note : null) } as unknown as Document;
    const answers = [{ status: 200, body: { data: null, rev: 0 } }, { status: 413, body: { error: "too_large" } }];
    const fetchFn = (async () => { const a = answers.shift()!; return new Response(JSON.stringify(a.body), { status: a.status }); }) as unknown as typeof fetch;
    const store = createStore({ storage: mem(), key: "k", deviceKey: "dev", delay: 0, randomId: () => "d1", onStatus: s => { note.textContent = s; } });
    store.load();
    await store.connect(workerRemote({ subject: "reti", onExpired: () => {}, fetch: fetchFn, onTooLarge: () => showTooLarge(doc) }));
    store.recordOne(1, true); store.save();
    await vi.waitFor(() => expect(note.textContent).toBe(TOO_LARGE_TEXT));
    expect(answers).toEqual([]);
  });
  test("no syncNote element: nothing happens", () => {
    let run: () => void = () => {};
    showTooLarge({ getElementById: () => null }, f => { run = f; });
    expect(run).not.toThrow();
  });
});

describe("device id per browser and account (B19)", () => {
  const okNull = { ok: true, value: null } as const;
  const out = (s: KV) => logout({ storage: s, putProgress: async () => true, logoutRequest: async () => okNull, confirmUnsent: async () => true, clearCache: async () => {} });
  /** A server copy of one subject, merged like the Worker does. */
  const server = () => {
    let saved = defaultState();
    return {
      get: vi.fn(async (): Promise<ApiResult<unknown>> => ({ ok: true, value: JSON.parse(JSON.stringify(saved)) })),
      put: (s: unknown) => { saved = mergeState(saved, migrate(s)); },
      get state() { return saved; },
    };
  };
  const pick = (storage: KV | null, createdAt: number, get: (s: SubjectId) => Promise<ApiResult<unknown>>, rnd = "rnd000000") =>
    chooseDevice({ storage, createdAt, subject: "reti", getProgress: get, randomId: () => rnd });
  const start = (storage: KV) => { const st = createStore({ storage, key: webKey("reti"), deviceKey: DEVICE_KEY, randomId: () => "storernd" }); st.load(); return st; };

  test("deviceFor: same secret and account give the same id, in the format of randomId", async () => {
    const a = await deviceFor("0123456789abcdef0123456789abcdef", 1000);
    expect(a).toMatch(/^[0-9a-z]{9}$/);
    expect(await deviceFor("0123456789abcdef0123456789abcdef", 1000)).toBe(a);
    expect(await deviceFor("0123456789abcdef0123456789abcdef", 1001)).not.toBe(a);
    expect(await deviceFor("fedcba9876543210fedcba9876543210", 1000)).not.toBe(a);
  });
  test("same browser and account: the same id across logout and sign-in", async () => {
    const s = mem(), srv = server();
    const first = await pick(s, 1000, srv.get);
    expect(first).toMatch(/^[0-9a-z]{9}$/);
    expect(first).not.toBe("rnd000000");
    expect(start(s).device).toBe(first);
    await out(s);
    expect(s.m.has(DEVICE_KEY)).toBe(false); // S12: the id itself still goes at logout
    expect(s.m.has(SECRET_KEY)).toBe(true); // the browser secret stays
    expect(await pick(s, 1000, srv.get)).toBe(first);
    expect(start(s).device).toBe(first);
  });
  test("two accounts on one browser get different ids; another browser gets another id", async () => {
    const s = mem(), srv = server();
    const a = await pick(s, 1000, srv.get);
    await out(s);
    const b = await pick(s, 2000, srv.get);
    expect(b).not.toBe(a);
    expect(await pick(mem(), 1000, srv.get)).not.toBe(a);
  });
  test("the secret never leaves the browser: no request carries it", async () => {
    const s = mem(), seen: unknown[] = [];
    await chooseDevice({ storage: s, createdAt: 1000, subject: "reti", getProgress: async (...args) => { seen.push(args); return { ok: true, value: null }; } });
    const secret = s.m.get(SECRET_KEY)!;
    expect(secret).toMatch(/^[0-9a-f]{32}$/);
    expect(JSON.stringify(seen)).not.toContain(secret);
  });
  test("an answer given before the first sync after a new sign-in is neither lost nor doubled", async () => {
    const s = mem(), srv = server();
    await pick(s, 1000, srv.get);
    const one = start(s);
    for (let i = 0; i < 3; i++) one.recordOne(1, true);
    one.save();
    srv.put(one.S);
    await out(s);
    await pick(s, 1000, srv.get); // signs in again: same id
    const two = start(s);
    two.recordOne(1, true); two.save(); // before the store's own GET (or offline)
    srv.put(two.S);
    expect(histView(srv.state, 1)).toMatchObject({ ok: 4, ko: 0 });
    srv.put(two.S); // the same copy again changes nothing
    expect(histView(srv.state, 1)).toMatchObject({ ok: 4, ko: 0 });
  });
  test("no server copy (offline, error): a fresh random id for this start, no answer lost", async () => {
    const s = mem(), srv = server();
    const id = await pick(s, 1000, srv.get);
    const one = start(s);
    one.recordOne(1, true); one.save();
    srv.put(one.S);
    await out(s);
    const failing = async (): Promise<ApiResult<unknown>> => ({ ok: false, error: "network" });
    expect(await pick(s, 1000, failing, "rnd111111")).toBe("rnd111111");
    expect(s.m.has(syncedKey("reti"))).toBe(false);
    const two = start(s);
    expect(two.device).toBe("rnd111111");
    two.recordOne(1, true); two.save();
    srv.put(two.S);
    expect(histView(srv.state, 1)).toMatchObject({ ok: 2 });
    // next start with the network: the server copy is merged first, then the stable id again
    expect(await pick(s, 1000, srv.get)).toBe(id);
    expect(histView(migrate(JSON.parse(s.m.get(webKey("reti"))!)), 1)).toMatchObject({ ok: 2 });
  });
  test("the server copy is read once per subject and sign-in; local data are merged, not replaced", async () => {
    const s = mem(), srv = server();
    const other = createStore({ storage: mem(), key: "k", deviceKey: "d", randomId: () => "phone0000" });
    other.load(); other.recordOne(7, false); other.save();
    srv.put(other.S);
    await pick(s, 1000, srv.get);
    expect(srv.get).toHaveBeenCalledTimes(1);
    expect(histView(start(s).S, 7)).toMatchObject({ ko: 1 });
    await pick(s, 1000, srv.get);
    expect(srv.get).toHaveBeenCalledTimes(1);
    checkOwner(s, 2000); // another account: its data, and the mark, go
    expect(s.m.has(syncedKey("reti"))).toBe(false);
    await pick(s, 2000, srv.get);
    expect(srv.get).toHaveBeenCalledTimes(2);
  });
  test("a GET that never answers on an online start: a random id within the time limit, nothing lost", async () => {
    vi.useFakeTimers();
    try {
      const s = mem();
      const p = pick(s, 1000, () => new Promise<ApiResult<unknown>>(() => {}), "rndhang00");
      await vi.advanceTimersByTimeAsync(NAV_TIMEOUT_MS);
      expect(await p).toBe("rndhang00");
      expect(s.getItem(DEVICE_KEY)).toBe("rndhang00");
      expect(s.getItem(syncedKey("reti"))).toBeNull();
    } finally { vi.useRealTimers(); }
  });
  test("no storage: null, the store makes its own id", async () => {
    expect(await pick(null, 1000, server().get)).toBeNull();
  });
  test("logout and account deletion remove the marks and keep the secret", async () => {
    for (const run of [out, (s: KV) => deleteAccount({ storage: s, deleteRequest: async () => okNull, clearCache: async () => {} })]) {
      const s = mem();
      await pick(s, 1000, server().get);
      expect(s.m.get(syncedKey("reti"))).toBe("1");
      await run(s);
      expect([...s.m.keys()]).toEqual([SECRET_KEY]);
    }
  });
  test("getProgress reads the data, maps 401 and gives up after the limit", async () => {
    expect(await getProgress("reti", reply(200, { data: { ver: 2 }, rev: 3 }))).toEqual({ ok: true, value: { ver: 2 } });
    expect(await getProgress("reti", reply(401))).toEqual({ ok: false, error: "session_expired" });
    expect(await getProgress("reti", reply(503, { error: "daily_limit" }))).toEqual({ ok: false, error: "daily_limit" });
    const never = (() => new Promise(() => {})) as unknown as typeof fetch;
    expect(await getProgress("reti", never, 10)).toEqual({ ok: false, error: "network" });
  });
});
