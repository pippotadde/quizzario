/// <reference lib="webworker" />
// Service worker of the web app, built on its own by dev/sw-build.mjs (IIFE, no imports at run
// time) with the config (version, shell, content) prepended as self.__QZ_SW__. The decisions are
// in policy.ts; this file only wires them to the Cache API.
import { CONTENT_CACHE, contentToRefresh, fetchWithin, NAV_TIMEOUT_MS, raceNetwork, REFRESH_TIMEOUT_MS, routeOf, SHELL_PREFIX, staleContent, staleShellCaches, type SwConfig } from "./policy";

declare const self: ServiceWorkerGlobalScope & { __QZ_SW__: SwConfig };

const cfg = self.__QZ_SW__;
const SHELL_CACHE = SHELL_PREFIX + cfg.version;

/** The new hashed files of subjects already cached: activate deletes the old ones, so a subject that
 *  opened offline before this deploy still does. Best effort: never fails the install. */
async function refreshContent(): Promise<void> {
  try {
    const content = await caches.open(CONTENT_CACHE);
    const urls = (await content.keys()).map((r) => r.url);
    await Promise.all(
      contentToRefresh(urls, cfg).map(async (path) => {
        try {
          // A file that does not arrive in time must not hold the install (and the new version) forever.
          const res = await fetchWithin((p, init) => fetch(p, init), path, REFRESH_TIMEOUT_MS);
          if (res?.status === 200) await content.put(path, res);
        } catch { /* offline, quota: the subject downloads at its next online start */ }
      }),
    );
  } catch { /* no Cache API access: same */ }
}

// No skipWaiting(): a new version takes over at the next start of the app.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await (await caches.open(SHELL_CACHE)).addAll(cfg.shell);
      await refreshContent();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await Promise.all(staleShellCaches(await caches.keys(), cfg.version).map((k) => caches.delete(k)));
      const content = await caches.open(CONTENT_CACHE);
      const urls = (await content.keys()).map((r) => r.url);
      await Promise.all(staleContent(urls, cfg).map((u) => content.delete(u)));
      await self.clients.claim();
    })(),
  );
});

async function fromShell(request: Request): Promise<Response> {
  const hit = await (await caches.open(SHELL_CACHE)).match(request);
  return hit ?? fetch(request);
}

// The answer does not wait for the write: a failed put (quota, private mode) must not turn a 200 into an error.
async function fromContent(event: FetchEvent): Promise<Response> {
  const { request } = event;
  const cache = await caches.open(CONTENT_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.status === 200) event.waitUntil(cache.put(request, res.clone()).catch(() => {}));
  return res;
}

// Navigations never write to the cache: "/" and "/mappa" come only from this version's precache.
async function navigate(request: Request): Promise<Response> {
  const shell = await caches.open(SHELL_CACHE);
  return raceNetwork(fetch(request), () => shell.match(request, { ignoreSearch: true }), NAV_TIMEOUT_MS);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const route = routeOf(request, self.location.origin, cfg);
  if (route === "pass") return;
  if (route === "shell") event.respondWith(fromShell(request));
  else if (route === "content") event.respondWith(fromContent(event));
  else event.respondWith(navigate(request));
});
