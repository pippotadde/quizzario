// Wrangler config of the web e2e suite (dev/web-e2e-server.mjs): worker/wrangler.jsonc with only the
// production per-IP API limit raised. The suite is one client (127.0.0.1) making about 700 /api and
// /content requests, about 600 in its first minute on a fast CI runner; with the production 600 a
// minute (wall-clock windows in wrangler dev) a sign-in got a 429 halfway (CI run 48986244564).
// The login and registration limiters stay as in production: tests/web/helpers.js counts on them.

export const E2E_API_IP_LIMIT = 100000;

const LINE = /("name": "API_IP_LIMITER", "namespace_id": "1004", "simple": \{ "limit": )\d+/g;

/** `text` (worker/wrangler.jsonc) with the top-level API_IP_LIMITER limit set to E2E_API_IP_LIMIT. */
export function e2eWranglerConfig(text) {
  const found = text.match(LINE)?.length ?? 0;
  if (found !== 1) throw new Error(`worker/wrangler.jsonc: expected one top-level API_IP_LIMITER, found ${found}`);
  return text.replace(LINE, `$1${E2E_API_IP_LIMIT}`);
}
