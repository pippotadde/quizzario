import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTENT_CACHE, contentToRefresh, fetchWithin, NAV_TIMEOUT_MS, raceNetwork, REFRESH_TIMEOUT_MS, routeOf, SHELL_PREFIX, staleContent, staleShellCaches, type SwConfig } from "../../src/sw/policy";

const cfg: SwConfig = { version: "0123456789abcdef", shell: ["/", "/mappa", "/assets/a-1.js"], content: ["/content/reti.aaaa.json"] };
const O = "https://q.test";
const get = (path: string, mode = "cors") => ({ method: "GET", mode, url: O + path });

describe("constants", () => {
  it("has the fixed cache names and timeout", () => {
    expect(SHELL_PREFIX).toBe("qz-shell-");
    expect(CONTENT_CACHE).toBe("qz-content");
    expect(NAV_TIMEOUT_MS).toBe(4000);
    expect(REFRESH_TIMEOUT_MS).toBe(10000);
  });
});

describe("routeOf", () => {
  it("passes the API, non-GET requests and other origins", () => {
    expect(routeOf(get("/api/me"), O, cfg)).toBe("pass");
    expect(routeOf({ method: "PUT", mode: "cors", url: O + "/api/progress/reti" }, O, cfg)).toBe("pass");
    expect(routeOf({ method: "POST", mode: "cors", url: O + "/content/x" }, O, cfg)).toBe("pass");
    expect(routeOf({ method: "GET", mode: "cors", url: "https://altro.test/assets/a-1.js" }, O, cfg)).toBe("pass");
  });

  it("passes API navigations too", () => {
    expect(routeOf(get("/api/me", "navigate"), O, cfg)).toBe("pass");
  });

  it("routes /content/ to the content cache, listed or not", () => {
    expect(routeOf(get("/content/reti.aaaa.json"), O, cfg)).toBe("content");
    expect(routeOf(get("/content/reti.ffff.json"), O, cfg)).toBe("content");
  });

  it("routes every navigation to navigate", () => {
    for (const p of ["/", "/?x=1", "/mappa", "/privacy"]) expect(routeOf(get(p, "navigate"), O, cfg)).toBe("navigate");
  });

  it("serves only listed shell paths from the shell", () => {
    expect(routeOf(get("/assets/a-1.js"), O, cfg)).toBe("shell");
    expect(routeOf(get("/assets/altro.js"), O, cfg)).toBe("pass");
    expect(routeOf(get("/sw.js"), O, cfg)).toBe("pass");
  });
});

describe("staleShellCaches", () => {
  it("returns only our shell caches of other versions", () => {
    expect(staleShellCaches(["qz-shell-0123456789abcdef", "qz-shell-ffff000011112222", "qz-content", "altro"], "0123456789abcdef")).toEqual(["qz-shell-ffff000011112222"]);
  });
});

describe("staleContent", () => {
  it("returns cached content URLs not in this build", () => {
    expect(staleContent([O + "/content/reti.aaaa.json", O + "/content/reti.bbbb.json"], cfg)).toEqual([O + "/content/reti.bbbb.json"]);
  });
});

describe("contentToRefresh", () => {
  const two: SwConfig = { ...cfg, content: ["/content/reti.aaaa.json", "/content/fisica2.cccc.json"] };

  it("returns the new file of each subject already cached", () => {
    expect(contentToRefresh([O + "/content/reti.bbbb.json"], two)).toEqual(["/content/reti.aaaa.json"]);
    expect(contentToRefresh([O + "/content/reti.bbbb.json", O + "/content/fisica2.dddd.json"], two)).toEqual(["/content/reti.aaaa.json", "/content/fisica2.cccc.json"]);
  });

  it("skips files already cached", () => {
    expect(contentToRefresh([O + "/content/reti.aaaa.json"], two)).toEqual([]);
    expect(contentToRefresh([O + "/content/reti.aaaa.json", O + "/content/fisica2.dddd.json"], two)).toEqual(["/content/fisica2.cccc.json"]);
  });

  it("never downloads subjects that were never opened, nor anything with an empty cache", () => {
    expect(contentToRefresh([], two)).toEqual([]);
    expect(contentToRefresh([O + "/content/fisica2.dddd.json"], two)).toEqual(["/content/fisica2.cccc.json"]);
  });

  it("matches the whole subject name, not a prefix", () => {
    expect(contentToRefresh([O + "/content/reti2.bbbb.json"], two)).toEqual([]);
  });
});

describe("raceNetwork", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  const later = <T>(ms: number, v: T) => new Promise<T>((res) => setTimeout(() => res(v), ms));

  it("uses the network when it answers in time", async () => {
    const p = raceNetwork(later(1000, "net"), async () => "cache", NAV_TIMEOUT_MS);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(p).resolves.toBe("net");
  });

  it("falls back to the cache when the network fails", async () => {
    const p = raceNetwork(Promise.reject(new Error("offline")), async () => "cache", NAV_TIMEOUT_MS);
    await expect(p).resolves.toBe("cache");
  });

  it("uses the cache when the network is slower than the timeout", async () => {
    let settled: string | undefined;
    const p = raceNetwork(later(10000, "net"), async () => "cache", NAV_TIMEOUT_MS);
    void p.then((v) => { settled = v; });
    await vi.advanceTimersByTimeAsync(3999);
    expect(settled).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBe("cache");
    await expect(p).resolves.toBe("cache");
  });

  it("keeps waiting for a slow network when there is no cache", async () => {
    let settled: string | undefined;
    const p = raceNetwork(later(10000, "net"), async () => undefined, NAV_TIMEOUT_MS);
    void p.then((v) => { settled = v; });
    await vi.advanceTimersByTimeAsync(5000);
    expect(settled).toBeUndefined();
    await vi.advanceTimersByTimeAsync(5000);
    await expect(p).resolves.toBe("net");
  });

  it("rejects with the network error when the network fails and there is no cache", async () => {
    const err = new Error("offline");
    const p = raceNetwork<string>(Promise.reject(err), async () => undefined, NAV_TIMEOUT_MS);
    await expect(p).rejects.toBe(err);
  });
});

describe("fetchWithin", () => {
  afterEach(() => { vi.useRealTimers(); });
  type Init = { signal: AbortSignal; credentials: "same-origin" };

  it("gives null and aborts the request when the network does not answer in time", async () => {
    vi.useFakeTimers();
    let init: Init | undefined;
    const f = vi.fn((_p: string, i: Init) => { init = i; return new Promise<string>(() => {}); });
    let out: string | null | undefined;
    void fetchWithin(f, "/content/reti.bbbb.json", 10000).then((v) => { out = v; });
    expect(f).toHaveBeenCalledWith("/content/reti.bbbb.json", expect.objectContaining({ credentials: "same-origin" }));
    await vi.advanceTimersByTimeAsync(9999);
    expect(out).toBeUndefined();
    expect(init?.signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(out).toBeNull();
    expect(init?.signal.aborted).toBe(true);
  });

  it("gives the response when it arrives in time, null on a network error", async () => {
    expect(await fetchWithin(async () => "RES", "/x", 1000)).toBe("RES");
    expect(await fetchWithin(async () => { throw new TypeError("offline"); }, "/x", 1000)).toBeNull();
  });
});
