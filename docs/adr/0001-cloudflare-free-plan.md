# ADR 0001: Cloudflare free plan limits and the daily brake

- Status: accepted
- Checked: 2026-12-03 (all numbers below were read on the official Cloudflare docs on that date)
- Revisit: before the first deploy (phase 7.7), because Cloudflare changes limits without notice

## Context

The web app runs as one Cloudflare Worker (static files plus an `/api` under it) with a D1 database,
a Rate Limiting binding and one Cron Trigger. The target is the free plan, so a cost of zero is a
requirement, not a preference. This record lists the limits that matter and shows that the daily brake
(`DAILY_LIMIT`, 50000 in `worker/wrangler.jsonc`) keeps the app below them.

## Limits (free plan)

| Resource | Limit | Source |
| --- | --- | --- |
| Workers requests | 100,000 per day, resets at 00:00 UTC; over the limit Cloudflare answers with error 1027 | https://developers.cloudflare.com/workers/platform/limits/ |
| Workers CPU time | 10 ms per HTTP request (the same 10 ms applies to each Cron Trigger invocation) | https://developers.cloudflare.com/workers/platform/limits/ |
| Workers subrequests | 50 per invocation | https://developers.cloudflare.com/workers/platform/limits/ |
| D1 rows read | 5 million per day | https://developers.cloudflare.com/d1/platform/pricing/ |
| D1 rows written | 100,000 per day; over the limit queries are blocked until 00:00 UTC | https://developers.cloudflare.com/d1/platform/pricing/ |
| D1 storage | 5 GB per account, 500 MB per database, 10 databases per account | https://developers.cloudflare.com/d1/platform/limits/ |
| Static assets | 20,000 files per Worker version, 25 MiB per file | https://developers.cloudflare.com/workers/platform/limits/ (section "Static Assets") |
| Static assets billing | requests to static assets are free and unlimited; requests that go through the Worker first (`run_worker_first`) count as Worker requests and get a 429 once the free request limit is exceeded | https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ |
| Rate Limiting binding | `period` must be 10 or 60 seconds; counters are local to each Cloudflare location and approximate; Wrangler 4.36.0 or later. The page says nothing about price or free-plan availability: to verify in 7.7 | https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ |
| Cron Triggers | 5 per account | https://developers.cloudflare.com/workers/platform/limits/ |
| D1 Time Travel | backups (point-in-time restore) kept for 7 days on the free plan (30 days on the paid plan); the Privacy page states 7 days | https://developers.cloudflare.com/d1/reference/time-travel/ |

All rows: checked 2026-12-03, except D1 Time Travel (added 2026-12-04 in phase 7.6, not re-read on the docs: to recheck in 7.9).

## Decision: how the brake stays under the limits

The brake (`worker/src/lib/brake.ts`) is a per-UTC-day counter in D1, stored in the `usage` table.
It runs on the Worker-first paths (`/api/*`, `/content/*`) and answers 503 with `Retry-After` once
the count passes `DAILY_LIMIT`.

- Workers requests: the brake stops at 50,000 counted requests, half of the 100,000 allowed. The other half is
  headroom for requests the brake does not count (static assets are free, and a request rejected by the brake
  still costs one Worker request) and for retries.
- D1 rows written: each counted request writes one row to `usage`, so the brake alone is at most 50,001 writes per day.
  Registration, sessions and progress saves write a few more rows, bounded by `MAX_USERS` (300) and by the same
  request cap. Whether D1 counts index updates as additional rows written is to verify in 7.7; if it does,
  `DAILY_LIMIT` is the number to lower.
- D1 rows read: 5 million per day against at most 50,000 requests allows 100 rows read per request, far above what
  the primary-key and unique-index lookups of these routes need.
- D1 storage and static assets: the data is one row per user and subject plus sessions, 300 users at most, and
  the cron job deletes inactive users, expired sessions and old `usage` rows; the build is far below 20,000 files and 25 MiB each.
- CPU time: 10 ms is a design constraint, not a quota. The routes do one or two D1 calls and a hash. Measuring the
  real CPU time on a deployed Worker is a task for 7.7.
- Cron: one trigger (`17 3 * * *`) against 5 allowed.

The ordinary load of a class (hundreds of users, tens of requests each per day) is an order of magnitude under 50,000.
The brake exists for the abnormal day, so that the app degrades with a clear 503 instead of hitting Cloudflare's hard
stop at 100,000 requests or 100,000 rows written.

## Consequences

- If a limit above changes, this table and `DAILY_LIMIT` are updated together.
- Moving to the paid plan would remove the daily limits; the brake would then protect the bill instead of the quota.
