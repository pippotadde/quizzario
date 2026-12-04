# ADR 0004: One Cloudflare Worker with D1, in TypeScript

- Status: accepted
- Date: 2026-11-11
- Recorded: 2026-12-04

## Context

The web app needs a small backend: sign-in, one progress document per user and subject, the course content behind the sign-in, and a nightly clean-up.
The load is one class: hundreds of users at most, a few saves per study session.
The cost must be zero, and there is no one to run a server, apply operating system updates or watch it at night.
The front end is TypeScript, and the merge of progress must run in the browser and on the server with the same code ([ADR 0002](0002-crdt-progress-merge.md)).

## Decision

- **One Cloudflare Worker serves everything** under one origin: the static files of `dist/web/` and the API under `/api`.
  Only `/api/*` and `/content/*` run the Worker first (`run_worker_first`); every other path is a static file served without it.
  One origin means no CORS, and the session cookie can be `SameSite=Strict`.
- **Hono** for the routes, with middleware in a fixed order: security headers, daily brake, CSRF guard, routes.
- **D1** (Cloudflare's SQLite) for the data: `users`, `sessions`, `progress` and the `usage` counter of the daily brake.
  Times are stored as milliseconds; deleting a user deletes its sessions and progress (`ON DELETE CASCADE`).
- **Cloudflare features instead of extra services**: the Rate Limiting binding for login and registration limits, a Cron Trigger for the nightly clean-up, static assets for the app and the content files.
- **TypeScript everywhere.** The Worker imports the shared code from `shared/` directly, so the merge, the state format and the subject list are the same code in the browser and on the server.
- **Zod** validates the small JSON bodies (register, login, account deletion). The progress body is validated by `migrate`, which never throws.
- The free plan's limits, and the daily brake that keeps the app under them, are in [ADR 0001](0001-cloudflare-free-plan.md).

## Consequences

- No server to run or patch. Cost zero on the free plan; the static files are free and unlimited.
- D1 has no interactive transactions, but a single statement is atomic. Concurrent progress writes use optimistic concurrency on a revision number (`UPDATE ... WHERE rev = ?`, up to 3 attempts).
  Registration enforces the user cap inside one `INSERT ... SELECT ... WHERE (SELECT count(*) FROM users) < ?`, so parallel requests cannot pass it.
- The free plan allows 10 ms of CPU per request. The routes are kept small: one or two D1 statements and a hash.
- The Worker is tested inside the real Workers runtime with a local D1 (`@cloudflare/vitest-plugin`), and the web app end to end on `wrangler dev`.
- The app is tied to Cloudflare. The parts that would move with it are small: the routes use the standard `Request`, `Response` and Web Crypto APIs; the Cloudflare-specific parts are D1, the rate limiters, the assets binding and the cron.
- Deployment is phase 7.7; the plan is two environments, staging and production, each with its own Worker and D1 database. In `worker/wrangler.jsonc` the D1 ids are still placeholders (`00000000-0000-0000-0000-000000000000`) until the real databases are created; local development does not need them.

## Alternatives considered

- **Rust on Workers (workers-rs)**: considered on 11/11 and rejected for now. Two languages, no shared types with the front end, and the Rust tooling for Workers and D1 was less mature.
- **A Durable Object for rate limits**: see [ADR 0003](0003-personal-code-instead-of-passwords.md). The Rate Limiting binding is enough.
- **Content bundled in the Worker or in KV**: kept as fallbacks in case static assets behind `run_worker_first` were not allowed on the free plan. The Cloudflare docs show that they are (such requests count as Worker requests), so the content stays as static files ([ADR 0005](0005-content-behind-login-and-private-repo.md)).

## Where it lives in the code

- `worker/wrangler.jsonc`: Worker, assets, D1 binding, rate limiters, variables, cron.
- `worker/src/index.ts`: the Hono app and its middleware order.
- `worker/src/env.ts`: bindings and secrets.
- `worker/src/routes/`: `auth.ts`, `progress.ts`, `content.ts`, `account.ts`.
- `worker/src/lib/`: body limits, brake, crypto, CSRF guard, headers, stored rows, sessions.
- `worker/src/cron.ts`: nightly clean-up.
- `worker/migrations/0001_init.sql`: schema.
- `worker/vitest.config.ts` and `worker/test/`: tests in the Workers runtime.
- `dev/web-e2e-server.mjs`: `wrangler dev` with a fresh local D1 for the end-to-end suite.
