// Pure caching policy of the service worker (src/sw/sw.ts): which requests it handles and how,
// which caches are stale, and the network-first race of navigations. No DOM or worker types here,
// so the unit tests run it as plain TypeScript.

/** Injected at build time by dev/sw-build.mjs. */
export type SwConfig = {
  /** 16 hex digits, derived from the shell files: a new version gets a new shell cache. */
  version: string;
  /** URL paths precached at install: "/", "/mappa", "/assets/…", "/fonts/…", "/icons/…", "/manifest.webmanifest". */
  shell: string[];
  /** URL paths of this build's content JSON: "/content/<subject>.<hash>.json". */
  content: string[];
};

export const SHELL_PREFIX = "qz-shell-";
export const CONTENT_CACHE = "qz-content";
/** How long a navigation waits for the network before using the cached page (if any). */
export const NAV_TIMEOUT_MS = 4000;
/** How long the install waits for each content file it refreshes (see fetchWithin). */
export const REFRESH_TIMEOUT_MS = 10000;

export type Route = "pass" | "navigate" | "content" | "shell";

/** How the service worker handles a request; "pass" means it does not touch it at all. */
export function routeOf(req: { method: string; mode: string; url: string }, origin: string, cfg: SwConfig): Route {
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== origin || url.pathname.startsWith("/api/")) return "pass";
  if (url.pathname.startsWith("/content/")) return "content";
  if (req.mode === "navigate") return "navigate";
  return cfg.shell.includes(url.pathname) ? "shell" : "pass";
}

/** Our shell caches of other versions (caches that are not ours are left alone). */
export function staleShellCaches(keys: string[], version: string): string[] {
  return keys.filter((k) => k.startsWith(SHELL_PREFIX) && k !== SHELL_PREFIX + version);
}

/** Cached content URLs (absolute) that are not part of this build. */
export function staleContent(urls: string[], cfg: SwConfig): string[] {
  return urls.filter((u) => !cfg.content.includes(new URL(u).pathname));
}

/** Subject of a content path or URL: the file name up to its first '.' ("/content/reti.ab12.json" → "reti"). */
const subjectOf = (pathname: string): string => (pathname.split("/").pop() ?? "").split(".")[0];

/**
 * This build's content paths to download at install: those of subjects that already have a cached
 * file (opened online before) and are not cached yet. With an empty cache (never opened, or after
 * logout) nothing.
 */
export function contentToRefresh(cachedUrls: string[], cfg: SwConfig): string[] {
  const paths = cachedUrls.map((u) => new URL(u).pathname);
  const subjects = new Set(paths.map(subjectOf));
  return cfg.content.filter((p) => subjects.has(subjectOf(p)) && !paths.includes(p));
}

/**
 * The network's answer, unless it fails or takes longer than `ms`: then the cached copy, if there
 * is one. Without a cached copy it keeps waiting for the network and, if that fails, rejects with
 * the network's error.
 */
export function raceNetwork<T>(net: Promise<T>, cached: () => Promise<T | undefined>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let done = false;
    const finish = (v: T) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(v);
    };
    const fromCache = (onMiss: () => void) =>
      cached().then(
        (v) => (v === undefined ? onMiss() : finish(v)),
        () => onMiss(),
      );
    const timer = setTimeout(() => void fromCache(() => {}), ms);
    net.then(finish, (err: unknown) => {
      clearTimeout(timer);
      void fromCache(() => {
        if (done) return;
        done = true;
        reject(err);
      });
    });
  });
}

/**
 * `f(path)` with a deadline: null if it fails or has not answered within `ms`, the response
 * otherwise. At the deadline the request is aborted, not just left behind, so a body still
 * downloading then fails too: the whole download fits in `ms`.
 */
export function fetchWithin<R>(
  f: (path: string, init: { signal: AbortSignal; credentials: "same-origin" }) => Promise<R>,
  path: string,
  ms: number,
): Promise<R | null> {
  const ctl = new AbortController();
  return new Promise<R | null>((resolve) => {
    // Not cleared on purpose: at the deadline the abort also stops a body still downloading.
    setTimeout(() => { ctl.abort(); resolve(null); }, ms);
    f(path, { signal: ctl.signal, credentials: "same-origin" }).then(resolve, () => resolve(null));
  });
}
