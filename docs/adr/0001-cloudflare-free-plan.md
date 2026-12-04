# ADR 0001: Cloudflare free plan limits and the daily brake

- Status: accepted
- Checked: 2026-12-04 (all numbers below were read again on the official Cloudflare docs on that date; first read 2026-12-03, no value changed)
- Revisit: before phase 7.10, because Cloudflare changes limits without notice

## Context

The web app runs as one Cloudflare Worker (static files plus an `/api` under it) with a D1 database,
a Rate Limiting binding and one Cron Trigger. The target is the free plan, so a cost of zero is a
requirement, not a preference. This record lists the limits that matter and shows that the daily brake
(`DAILY_LIMIT`, split between production and staging, see Decision) keeps the app below them. The free quotas are per account,
not per Worker: staging and production are two Workers on one account and share them.

## Limits (free plan)

| Resource | Limit | Source | Checked |
| --- | --- | --- | --- |
| Workers requests | 100,000 per day, resets at 00:00 UTC; over the limit Cloudflare answers with error 1027 | https://developers.cloudflare.com/workers/platform/limits/ | 2026-12-04 |
| Workers CPU time | 10 ms per HTTP request (the same 10 ms applies to each Cron Trigger invocation) | https://developers.cloudflare.com/workers/platform/limits/ | 2026-12-04 |
| Workers subrequests | 50 per invocation | https://developers.cloudflare.com/workers/platform/limits/ | 2026-12-04 |
| D1 rows read | 5 million per day | https://developers.cloudflare.com/d1/platform/pricing/ | 2026-12-04 |
| D1 rows written | 100,000 per day; over the limit queries are blocked until 00:00 UTC. Index updates count as extra rows written (see Decision) | https://developers.cloudflare.com/d1/platform/pricing/ | 2026-12-04 |
| D1 storage | 5 GB per account, 500 MB per database, 10 databases per account | https://developers.cloudflare.com/d1/platform/limits/ | 2026-12-04 |
| Static assets | 20,000 files per Worker version, 25 MiB per file | https://developers.cloudflare.com/workers/platform/limits/ (section "Static Assets") | 2026-12-04 |
| Static assets billing | requests to static assets are free and unlimited; requests that go through the Worker first (`run_worker_first`) count as Worker requests and get a 429 once the free request limit is exceeded | https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ | 2026-12-04 |
| Rate Limiting binding | `period` must be 10 or 60 seconds; counters are local to each Cloudflare location and approximate (eventually consistent); Wrangler 4.36.0 or later. Price and free-plan availability: not stated in the docs (see below) | https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ | 2026-12-04 |
| Cron Triggers | 5 per account | https://developers.cloudflare.com/workers/platform/limits/ | 2026-12-04 |
| D1 Time Travel | restore within the last 7 days on the free plan (30 days on the paid plan) | https://developers.cloudflare.com/d1/reference/time-travel/ | 2026-12-04 |

All values were first read on 2026-12-03 and read again on 2026-12-04: none changed. The Workers limits page also lists
100 Workers per account on the free plan (two are used: production and staging).

Two facts the docs do not settle:

- Rate Limiting binding on the free plan: the binding page, the Workers limits page and the Workers pricing page say nothing
  about price or plan availability (not stated in the docs). The binding is not documented as paid, and the pricing page lists no
  charge for it; Cloudflare's changelog only calls it stable. The first staging deploy (7.7) is the real test: if Cloudflare rejects
  the binding on the free plan, login and registration lose their limiter and the owner must decide.
- WAF and rate limiting rules on `*.workers.dev`: the workers.dev page states that every `workers.dev` request goes through Browser
  Integrity Check, which cannot be turned off, and that rules in your own zone do not affect it; it does not say whether WAF or
  rate limiting rules apply to `workers.dev` (not stated in the docs). The WAF overview does not mention `workers.dev` either.
  The app has no zone of its own, so it cannot rely on zone rules: the per-IP limit on login and registration is the Rate Limiting binding in the Worker.

Source for the two paragraphs: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/,
https://developers.cloudflare.com/workers/configuration/routing/workers-dev/, https://developers.cloudflare.com/waf/.

## Decision: how the brake stays under the limits

The brake (`worker/src/lib/brake.ts`) is a per-UTC-day counter in D1, stored in the `usage` table.
It runs on the Worker-first paths (`/api/*`, `/content/*`) and answers 503 with `Retry-After` once
the count passes `DAILY_LIMIT`.

`DAILY_LIMIT` is set per Worker, but the quotas are per account, so the two values are chosen together:

| Worker | `DAILY_LIMIT` |
| --- | --- |
| production | 27,000 |
| staging | 3,000 |
| sum | 30,000 |

- Workers requests: the sum, 30,000 counted requests, is 30% of the 100,000 allowed. The rest is headroom for requests the
  brake does not count (static assets are free, and a request rejected by the brake still costs one Worker request) and for retries.
- D1 rows written: the D1 pricing page states that an index adds one written row when the write includes the indexed column
  ("one to the table itself, and one to the index"), so index updates count. The usage upsert names `day`, which is the
  primary key of `usage` and has an index: it is counted as 2 rows per request, conservatively, so the brake alone is at most
  60,000 writes per day for 30,000 counted requests. Progress saves add about one row per request (an update that does not
  touch an indexed column); registration and login write more rows (users and sessions have indexes), but they are
  bounded by `MAX_USERS` (300), by the Rate Limiting binding and by the same request cap. Worst case, about
  90,000 rows written per day against 100,000. The earlier 50,000 + 5,000 split could reach 100,000 from the brake alone, which is why both values were lowered.
- D1 rows read: 5 million per day against at most 30,000 requests allows over 160 rows read per request, far above what
  the primary-key and unique-index lookups of these routes need.
- D1 storage and static assets: the data is one row per user and subject plus sessions, 300 users at most, and
  the cron job deletes inactive users, expired sessions and old `usage` rows; the build is far below 20,000 files and 25 MiB each.
  Storage is counted across all databases of the account.
- CPU time: 10 ms is a design constraint, not a quota. The routes do one or two D1 calls and a hash. Measuring the
  real CPU time on a deployed Worker is a task for 7.7.
- Cron: one trigger (`17 3 * * *`) per Worker against 5 allowed per account, so staging and production together use 2.
- Backups: D1 Time Travel keeps 7 days on the free plan.

The ordinary load of a class (hundreds of users, tens of requests each per day) is well under the 27,000 of production.
The brake exists for the abnormal day, so that the app degrades with a clear 503 instead of hitting Cloudflare's hard
stop at 100,000 requests or 100,000 rows written.

## Consequences

- If a limit above changes, this table and `DAILY_LIMIT` are updated together.
- Moving to the paid plan would remove the daily limits; the brake would then protect the bill instead of the quota.

## CI deploy token

CI deploys with a Cloudflare API token stored as the `CLOUDFLARE_API_TOKEN` secret. Cloudflare's GitHub Actions page
(https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) says to create a custom token with the
"Edit Cloudflare Workers" permission, limited to the account where the Worker deploys. The docs do not list the exact
permissions needed for D1 migrations, rate limit bindings or cron triggers (not stated in the docs). From the permission names in
https://developers.cloudflare.com/fundamentals/api/reference/permissions/, the intended minimum is an account token
(https://developers.cloudflare.com/fundamentals/api/get-started/create-token/) restricted to this one account with:

- Account, Workers Scripts, Edit: `wrangler deploy` (Worker, static assets, bindings, cron trigger, `workers.dev` route);
- Account, D1, Edit: `wrangler d1 migrations apply --remote`;
- Account, Account Settings, Read: commonly cited as needed by Wrangler (third-party sources only, not confirmed on the official pages).

No Zone permission is needed while the Worker only uses `workers.dev` (Workers Routes is a zone permission, for custom routes).
The minimum is not confirmed on the official pages: the first CI deploy (7.7) checks it, and a missing permission shows as an authorization error.
