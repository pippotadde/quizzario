# Threat model

This document lists what Quizzario protects, who might attack it, and how.
It uses STRIDE: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.
Every countermeasure names the code that implements it and, where there is one, the test that checks it.
"Not verified" marks a measure that is planned but has no code or test in this repository yet.

How to report a problem: [SECURITY.md](../../SECURITY.md).
Phase numbers such as 7.7 and 7.9 are explained in the [architecture overview](../architecture.md#phases-of-the-web-publication-plan).

## 1. Scope

- **In scope:** the web app (`dist/web/`, built from `src/` and `dev/`), the Worker (`worker/src/`), its D1 database and the public CI (`.github/workflows/ci.yml`, `.github/workflows/security.yml`).
- **Not in scope here:** the single-file build. It runs inside claude.ai for the owner only and stores progress there ([ADR 0008](../adr/0008-two-builds-one-codebase.md)).
- **Deployment status.** The headers that Cloudflare adds to static files, and the behaviour of the deployed instance, are measured on staging in phases 7.7 and 7.9.
  Until then, rows that depend on deployment say "to verify on staging".
  Deployment and operations: [runbook](../runbook.md).

The parts, the data flows and the sign-in are described in the [architecture overview](../architecture.md).
The numbers (code length, session length, limits) are in its table "Facts, with their source".

Trust boundaries:

| Boundary | Between | What crosses it |
| --- | --- | --- |
| Internet | Browser and Cloudflare | `/api/*` JSON with the session cookie, `/content/*`, static files |
| Worker and storage | Worker and D1, Worker and the static assets | SQL with bound parameters; content files fetched only after the session check |
| Frame | App and the Mappa iframe | `postMessage` messages |
| Repositories | Public code repository and private content repository | Built content (never in this repository); CI notifications |

## 2. Assets

| Asset | Where it lives | Why it matters |
| --- | --- | --- |
| Progress | D1 table `progress`; `localStorage` on each device | Weeks of a student's study. Losing it or mixing two students' data breaks the app's purpose. |
| Personal codes | Shown once to the student; D1 stores only an HMAC | A code is the whole credential of an account. |
| Sessions | Cookie `__Host-qz` in the browser; D1 stores only a SHA-256 | A stolen session is a signed-in account for up to 180 days. |
| Private course content | Private repository; hashed JSON files behind the session check; the service worker cache | It is built on course material that is not ours to publish ([ADR 0005](../adr/0005-content-behind-login-and-private-repo.md)). |
| Free plan quota | Cloudflare account limits | Going over the free limits stops the app or costs money ([ADR 0001](../adr/0001-cloudflare-free-plan.md)). |
| Secrets `HMAC_PEPPER` and `INVITE_CODE` | Worker secrets | With the pepper, a copy of the database can be used to test guessed codes offline. With the invite, anyone can register. |

## 3. Attackers

| Attacker | Has | Might try to |
| --- | --- | --- |
| Outsider without an invite | The public URL and this public repository | Read the content, guess codes or the invite, use up the quota, attack the API |
| Classmate with an account | A valid session and the app | Read or change other students' progress, send hostile data, copy the content |
| Anyone with the invite link | The class invite (forwarded, posted online) | Register accounts, fill the 300 places, read the content |
| Someone with another student's phone | The unlocked device, maybe only for a moment | Read the progress and the personal code, keep access later from another device |

## 4. Threats and countermeasures

Each row is one threat. Paths are files in this repository. Test names are quoted.

### Spoofing

| # | Threat | Countermeasure | Code and test |
| --- | --- | --- | --- |
| S1 | Guess a personal code by brute force | 60 random bits per code. Login limits: 5 per minute per code tried, 300 per minute per IP. | `worker/src/lib/crypto.ts`, `worker/src/routes/auth.ts`, `worker/wrangler.jsonc`. Tests: `worker/test/crypto.test.ts`; `worker/test/login.test.ts` "rate-limits repeated attempts on one code", "consults the per-IP limiter first" |
| S2 | Register without the invite, or guess it | The invite is a secret of at least 16 characters, compared in constant time for equal lengths (only the length can leak). Registration is closed if it is unset or shorter. 60 registrations per minute per IP. | `worker/src/routes/auth.ts`, `worker/src/lib/crypto.ts` (`safeEqual`). Tests: `worker/test/register.test.ts` "rejects a wrong invite", "fails closed when INVITE_CODE is unset or too short", "rate-limits registrations per IP" |
| S3 | Steal a session cookie | 32 random bytes in a cookie with `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` and the `__Host-` prefix. HSTS on Worker responses and in the static `_headers`. | `worker/src/lib/session.ts`, `worker/src/lib/headers.ts`, `dev/vite-web.mjs` (`headersFile`). Tests: `worker/test/register.test.ts` "registers with the invite and returns a code once, logged in" (cookie attributes); `worker/test/headers.test.ts`. HSTS on static files: to verify on staging (phase 7.7/7.9) |
| S4 | Reuse a session after logout or account deletion | Logout deletes the session row; so does a login for the session of the cookie it arrives with. Every session check joins the user, so a deleted user's cookie is refused. | `worker/src/lib/session.ts`, `worker/src/routes/account.ts`. Tests: `worker/test/login.test.ts` "ends the session: me is 401 afterwards", "ends the session of the cookie it arrives with: the old token is 401 afterwards", "a cookie for a deleted user is 401, not 500"; `worker/test/account.test.ts` "delete removes user, sessions and progress; the old cookie is 401" |
| S5 | Learn from the error messages whether a code exists | The app shows one message for a malformed and for an unknown code. | `src/web/api.ts`. Tests: `tests/unit/web.test.ts` "login maps 401 and 400 to invalid_code"; `tests/web/web.spec.js` "a wrong code shows the generic message" |

### Tampering

| # | Threat | Countermeasure | Code and test |
| --- | --- | --- | --- |
| T1 | Cross-site request forgery | `SameSite=Strict` cookie. Every `/api/*` request other than `GET` and `HEAD` must carry the app's own `Origin` and a JSON `Content-Type`. | `worker/src/lib/guard.ts`. Tests: `worker/test/guard.test.ts` |
| T2 | Hostile or oversized progress data from a signed-in client | Bodies capped at 512 KB, before and after gzip; only identity or gzip encoding. `migrate` turns any input into a valid state and never throws. A corrupt stored row is read as the empty state. | `worker/src/lib/body.ts`, `shared/state.ts`, `worker/src/lib/rows.ts`. Tests: `worker/test/progress.test.ts` "rejects a body over 512 KB with 413", "rejects a gzip bomb with 413", "garbage inside data is sanitised by migrate, not stored raw", "a corrupt stored row never 500s: GET returns a valid state, PUT merges over it"; `tests/unit/state.test.ts` |
| T3 | Lost answers when two devices write at once | The server merges every write and updates with optimistic concurrency on a revision number ([ADR 0002](../adr/0002-crdt-progress-merge.md)). | `worker/src/routes/progress.ts`, `shared/state.ts`. Tests: `worker/test/progress.test.ts` "two parallel PUTs from two devices lose no answers" and the "optimistic concurrency" group; property tests in `tests/unit/state.test.ts` |
| T4 | Script injection (XSS) | Content Security Policy on the app: `script-src 'self'` without `unsafe-inline`, `object-src 'none'`, `base-uri 'none'`. Content text goes through `rich()`, which escapes everything except the MathML the build produces. Content comes only from the private repository, where every change is a pull request approved by the owner (a repository setting: not verified here). | `dev/vite-web.mjs` (`APP_CSP`), `src/ui/dom.ts` (`rich`). Tests: `tests/unit/rich.test.ts`; `tests/web/web.spec.js` "security headers on the page, the Mappa and assets" (on `wrangler dev`). On the deployed instance: to verify on staging (phase 7.7/7.9) |
| T5 | Clickjacking | `frame-ancestors 'none'` on the app and on Worker responses; the Mappa page allows only `'self'`. | `dev/vite-web.mjs` (`headersFile`), `worker/src/lib/headers.ts`. Tests: `worker/test/headers.test.ts`; `tests/web/web.spec.js` "security headers on the page, the Mappa and assets" (the app's CSP, on `wrangler dev`). On the deployed instance: to verify on staging (phase 7.7/7.9) |
| T6 | Forged messages between the app and the Mappa frame | The app accepts messages only from the Mappa frame's window and only of known types. The Mappa accepts messages only from its parent. | `src/ui/mappa.ts`, `src/mappa/mappa.html`. Tests: `tests/web/web.spec.js` "messages that do not come from the Mappa frame are ignored", "malformed messages from the Mappa frame do not break the app" |
| T7 | A compromised dependency or CI action | Exact versions in the lock files, installed with `npm ci`. Dependabot for npm and GitHub Actions. Actions pinned by commit SHA; the Playwright container image pinned by digest; gitleaks and osv-scanner run from their official release binaries, checked against their sha256 (updated by hand: Dependabot does not see them). The workflow token can only read the repository; the CodeQL job can also upload its results (`security-events: write`). | `package-lock.json`, `worker/package-lock.json`, `.github/workflows/ci.yml`, `.github/dependabot.yml`. `.github/workflows/security.yml`, on every push to `main`, every pull request and weekly: CodeQL on the JavaScript/TypeScript code and on the workflows; `osv-scanner` (the official release binary, checked against its sha256) on both lock files, which fails on any known vulnerability (exceptions only in `osv-scanner.toml`, each with its reason) |

### Repudiation

| # | Threat | Countermeasure | Code and test |
| --- | --- | --- | --- |
| R1 | A user denies an action, and there is no record to check | None, by design: there is no per-user audit log. The Worker logs only the method, the route and the error type, never the URL, headers, body, IP, code or token. See accepted risk A6. | `worker/src/index.ts` (`onError`). Test: `worker/test/health.test.ts` "an internal error answers 500 internal and logs no URL, headers or IP" |

### Information disclosure

| # | Threat | Countermeasure | Code and test |
| --- | --- | --- | --- |
| I1 | Read the course content without an invite | The app bundle carries no content: the build fails if a content module ends up in a JavaScript file. `/content/*` runs through the Worker, which checks the session before it fetches the file and accepts only names like `reti.<hash>.json`. | `dev/vite-web.mjs`, `worker/src/routes/content.ts`, `worker/wrangler.jsonc` (`run_worker_first`). Tests: `worker/test/content.test.ts` "content needs a session", "content rejects odd names"; `tests/web/web.spec.js` "content is served only with a session", "the app bundle carries no course content". Path variants such as `/%63ontent/…`, `//content/…`, `/Content/…` never answering 200 without a session: `dev/check-deploy.mjs`, tested on `wrangler dev` by `tests/web/deploy-check.spec.js` "the deploy check passes on wrangler dev" and run after every deploy by the private repository's deploy workflow. On the deployed instance: to verify on staging (phase 7.7/7.9) |
| I2 | Real content leaks into this public repository or its CI logs | The public CI runs only on the sample content. `dev/leak-check.mjs` looks for sentences of the real content in every blob and commit message; the private repository runs it on this repository. | `.github/workflows/ci.yml` (`submodules: false`), `dev/leak-check.mjs`. Test: `tests/unit/leak-check.test.ts`. The run itself is in the private repository's CI, not visible here |
| I3 | Read another student's progress | No request carries a user id. Every query uses the user id of the session; the only parameter is a subject, checked against the list of subjects. | `worker/src/routes/progress.ts`, `worker/src/routes/account.ts`, `shared/subjects.ts`. Tests: `worker/test/progress.test.ts` "users are separate", "unknown subject is 404 unknown_subject" |
| I4 | Codes or sessions read from a copy of the database | D1 stores the HMAC-SHA256 of each code, keyed with `HMAC_PEPPER`, and the SHA-256 of each session token. The export contains neither. | `worker/src/routes/auth.ts`, `worker/src/lib/session.ts`, `worker/src/routes/account.ts`. Tests: `worker/test/register.test.ts` "stores only the HMAC of the code"; `worker/test/account.test.ts` "export contains every subject's progress and no code or token" |
| I5 | The invite or a code leaks through URLs, the `Referer` header or logs | The invite is in the URL fragment, which never reaches the server, and the app removes it from the address bar. `Referrer-Policy: no-referrer`. Logs hold no IP, code or token (R1). | `src/web/invite.ts`, `worker/src/lib/headers.ts`, `dev/vite-web.mjs`. Tests: `tests/unit/web.test.ts` "takeInvite reads and strips the fragment"; `tests/web/web.spec.js` "invite link registers, shows the code once and strips the fragment"; `worker/test/headers.test.ts` (`Referrer-Policy` on Worker responses). `Referrer-Policy` on static files: to verify on staging (phase 7.7/7.9) |
| I6 | The next person on a shared browser sees the previous student's data | A marker of the local owner: when another account signs in, the previous account's local data, or data without an owner, are deleted first. Account deletion cannot start while a logout is uploading or ending the session. Logout sends unsent progress, ends the session, then clears local data and the content cache. Logout and account deletion answer `Clear-Site-Data: "cache"`. After a 401 the store stops writing, so the old account's answers are not uploaded to the new one. The device id written into the progress is an HMAC of the account's creation time keyed with a random secret of the browser that never leaves it, so the server cannot tell that two accounts used the same browser; logout and deletion remove the id, the secret stays. | `src/web/owner.ts`, `src/web/device.ts`, `src/web/logout.ts`, `src/web/content-cache.ts`, `worker/src/routes/auth.ts`, `worker/src/routes/account.ts`. Tests: `tests/web/web.spec.js` "another account on the same browser does not inherit local progress", "logout clears local progress and the code", "an expired session signed in as someone else does not upload the old account's answers", "while a logout uploads or ends the session, the account deletion cannot start"; `tests/unit/web.test.ts` "clears data that have no owner (left behind by a logout that raced a deletion)", "two accounts on one browser get different ids; another browser gets another id", "the secret never leaves the browser: no request carries it"; `tests/web/pwa.spec.js` "logout empties the content cache and an offline start shows the network error"; `worker/test/login.test.ts`, `worker/test/account.test.ts` (`Clear-Site-Data`). Limits: accepted risks A2 to A4 |
| I7 | Third parties learn who uses the app | Fonts are served from the app's own domain. No external scripts. `connect-src 'self'`. | `dev/web-fonts.mjs`, `dev/vite-web.mjs` (`APP_CSP`). Tests: `tests/web/web.spec.js` "no request leaves the origin"; `tests/unit/web-fonts.test.ts` |
| I8 | Shared caches keep private responses | `/api/*` answers `Cache-Control: no-store`; content files `private`. The service worker never caches `/api/*`. | `worker/src/lib/headers.ts`, `worker/src/routes/content.ts`, `src/sw/policy.ts`. Tests: `worker/test/headers.test.ts` "content gets the security headers but keeps its own cache policy"; `tests/unit/sw-policy.test.ts` "passes the API, non-GET requests and other origins" |
| I9 | A secret is committed to the repository | Secrets are read only from the Worker environment. The repository holds only fake test values (`worker/vitest.config.ts`, `dev/web-e2e-server.mjs`). Without `HMAC_PEPPER`, register and login fail instead of hashing with an empty key. | `worker/src/env.ts`, `worker/src/routes/auth.ts`. Tests: `worker/test/register.test.ts`, `worker/test/login.test.ts` "fails closed with 500 internal when HMAC_PEPPER is missing". Secret scanning: gitleaks on the whole history in `.github/workflows/security.yml`, with the official release binary checked against its sha256. Setting the secrets with `wrangler secret`: deployment, not verified (phase 7.7) |

### Denial of service

| # | Threat | Countermeasure | Code and test |
| --- | --- | --- | --- |
| D1 | Use up the free plan quota | A per-IP limit (600 requests a minute) in front of a daily brake: at most 27,000 requests per UTC day in production (3,000 in staging) reach the routes; after that `/api/*` and `/content/*` answer 503 with `Retry-After`. Static files never run the Worker. An invalid `DAILY_LIMIT` falls back to 27,000 and never turns the brake off. | `worker/src/lib/ip-limit.ts`, `worker/src/lib/brake.ts`, `worker/wrangler.jsonc`. Tests: `worker/test/ip-limit.test.ts`, `worker/test/brake.test.ts`. Limit: accepted risk A1. The limiters key IPv6 addresses by their /64 (`worker/src/lib/ip-key.ts`), so one person with a /64 gets one bucket, as with IPv4. Tests: `worker/test/ip-key.test.ts`, and "two addresses in one IPv6 /64 share one bucket" in `ip-limit.test.ts`, `register.test.ts`, `login.test.ts` |
| D2 | Fill the user table | Registration needs the invite. At most 300 users, enforced in the insert itself. Accounts unused for 90 days are deleted every night. | `worker/src/routes/auth.ts`, `worker/wrangler.jsonc` (`MAX_USERS`), `worker/src/cron.ts`. Tests: `worker/test/register.test.ts` "never exceeds MAX_USERS, even with parallel requests"; `worker/test/cron.test.ts` |
| D3 | Large or compressed request bodies | 512 KB for progress, 4 KB for register, login and deletion, checked while reading, before and after gzip. | `worker/src/lib/body.ts`. Tests: `worker/test/progress.test.ts` "readJson" group; "rejects a 1 MB body with 413 too_large" in `worker/test/register.test.ts`, `worker/test/login.test.ts`, `worker/test/account.test.ts` |
| D4 | Lock a classmate out by burning the login limit of their code | The per-code limit is keyed by the HMAC of the code tried, so it can only be burned by someone who already knows the code. | `worker/src/routes/auth.ts`. Test: `worker/test/login.test.ts` "rate-limits repeated attempts on one code" |
| D5 | Many concurrent writes to one row | Three merge attempts, then `503 busy`. The answers stay in the browser's `localStorage`. | `worker/src/routes/progress.ts`. Test: `worker/test/progress.test.ts` "after 3 lost attempts the route answers 503 busy" |
| D6 | Loss of the database | D1 Time Travel (point-in-time restore, see [ADR 0001](../adr/0001-cloudflare-free-plan.md)). A restore tested once on staging: not verified (phase 7.7) | Not in this repository |
| D7 | Fill the database: a signed-in client sends PUT after PUT with made-up keys, and the merge (a union) keeps them all, until the free D1 database is full and every write fails for everyone | After the merge, a saved progress row may not exceed `MAX_PROGRESS_BYTES` (512 KB per subject, the value chosen by the owner on 10 December 2026): a write that would pass it answers `413 too_large` and the row stays as it was. The answers stay in the browser's `localStorage`, as for any failed save. With at most 300 users and two subjects, the database holds at most about 300 MB of progress. | `worker/src/routes/progress.ts`, `src/store/worker-remote.ts`. Tests: `worker/test/progress.test.ts` "a PUT that would grow the saved row past MAX_PROGRESS_BYTES is 413 and leaves the row unchanged", "a first PUT whose state alone is over MAX_PROGRESS_BYTES writes no row"; `tests/unit/worker-remote.test.ts` "push rejects on 413 too_large like any failed PUT: no onExpired, no merged state" |

### Elevation of privilege

| # | Threat | Countermeasure | Code and test |
| --- | --- | --- | --- |
| E1 | Act as another account by editing requests | Identity comes only from the session cookie. There is no admin role and no admin route. | `worker/src/lib/session.ts`, `worker/src/index.ts`. Tests: `worker/test/progress.test.ts` "users are separate", "PUT without a session is 401" |
| E2 | Code in the Mappa reaches the app | The Mappa is a separate page, `/mappa`, in an iframe with `sandbox="allow-scripts"` only: it runs with an opaque origin, without the app's cookies or storage. Its own CSP allows one script, by hash, and carries `sandbox allow-scripts` too, so the page has an opaque origin even when opened on its own. | `src/platform-web.ts`, `dev/vite-web.mjs` (`mappaPage`, `headersFile`). Tests: `tests/web/web.spec.js` "the Mappa loads from /mappa in a sandboxed iframe", "/mappa opened on its own runs with an opaque origin, without the app's storage"; `tests/unit/web.test.ts` "the Mappa CSP carries the script hash", "the Mappa CSP sandboxes the page even when it is opened on its own" |

## 5. Accepted risks

| # | Risk | Why it is accepted |
| --- | --- | --- |
| A1 | **Many clients can still use up the daily brake.** A per-IP limit (600 requests a minute to `/api/*` and `/content/*`, checked before the brake) stops one client from using up the day alone, but an attacker with many IPs, even without an account, can still reach the daily limit and stop the app for everyone until the next UTC day. | The brake protects the free plan, so an attack costs a day of service, never money. The limit lives in the Worker because Cloudflare documents WAF rate-limiting rules for zones, not for `*.workers.dev` (phase 7.7, task 1). Rate limiting counts are approximate and local to each Cloudflare location, so the limit is a guard against one noisy client, not an exact quota. A request refused by the limit is not counted by the brake. A normal group stays under it: a session makes 3 requests at start (4 the first time a subject opens after a sign-in) and about 6 progress saves a minute while answering (one save after each pause of 0.8 seconds; `src/store/store.ts`, `src/store/worker-remote.ts`, `src/main-web.ts`), so 30 students behind one school NAT make about 200 to 300 requests in their busiest minute, at most half the limit. The whole class is different: up to 300 students can share one public IP (university NAT), and at about 6 saves a minute each they could exceed 600 a minute. Then a 429 on a progress save only delays it: the answers stay on the device and are sent with the next change. A 429 on `/api/me` at start-up shows the «Troppi tentativi. Aspetta un minuto e riprova.» screen with a «Riprova» button (`session()` in `src/main-web.ts` calls `showLoadError`, `src/web/gate.ts`; the text is `ERROR_TEXT.rate_limited` in `src/web/api.ts`): nothing is lost, the student retries after a minute and the local data stay. Content is only a few requests per student. 600 a minute is a deliberate trade-off: one abusive IP needs about 45 minutes to use up the 27,000 daily brake. IPv6 is keyed by its /64, so one person with a /64 gets one bucket like an IPv4 client; a shared campus IPv6 /64 counts as one client, the same trade-off as IPv4 NAT. Many real IPs are still a way to reach the brake |
| A2 | **The content copy in the service worker cache is readable until logout.** It is served from the cache without a session check, for example after the session expired on the server but nobody logged out of that browser. | It is what makes the app work offline. Only someone who was signed in on that browser had access to it. Logout and account deletion delete the cache. |
| A3 | **Browsers that ignore `Clear-Site-Data`** (for example older Safari on iOS) keep the content JSON in their HTTP cache after logout. | The app still deletes its own content cache. The HTTP cache entry is `private` and stays on that device only. |
| A4 | **Offline start with an old owner, until the first 401.** If the browser has a local owner and `/api/me` does not answer within 4 seconds, the app starts from local data, even if the account was deleted or the session ended elsewhere. | Offline use is a feature. The data shown are that account's own local data on that device. The first answer from the server (a 401) brings the sign-in screen. |
| A5 | **A progress `PUT` that races the deletion of the same account can answer 500.** The window is a few milliseconds. | The account is being deleted, so there is nothing to save. Closing the window would add complexity for no gain. |
| A6 | **No audit log** (R1). | For a study app for one class, not collecting IPs and identifiers is worth more than being able to trace an action. |
| A7 | **The personal code is the whole credential.** It is kept in the settings of a signed-in device so the student can find it again, and it cannot be changed. Someone who sees it can sign in from another device. | There are no passwords by design ([ADR 0003](../adr/0003-personal-code-instead-of-passwords.md)). A student whose code leaked can export the data and delete the account. If the class invite leaks, it is replaced. |
| A8 | **`style-src 'unsafe-inline'` in the app and in the Mappa, and the test hook `window.__qz` in the web build.** | Accepted by the owner on 10 December 2026. The inline styles live in the page shared with the claude.ai build, and the Mappa uses them too: removing them would change files that are not touched. A CSS injection needs an HTML injection first, and `rich()`/`esc` prevent that. Scripts stay limited to `'self'`. |
| A9 | **The leak check finds a phrase of the private content only after the push.** The check in the content repository's `full.yml` runs on what is already public. | Accepted by the owner on 10 December 2026. One person publishes, and the leak check runs locally before every push (runbook, section 3). The check in `full.yml` is the safety net. |
| A10 | **One Cloudflare token for staging and production, used after `npm ci`.** The staging job starts by itself after every green suite, and `wrangler` runs from the installed `node_modules` (with their install scripts). | Accepted by the owner on 10 December 2026. The free GitHub plan has no protected environments in private repositories, and a Workers permission limited to one script does not exist. What reduces the risk: a lockfile with exact versions, osv-scanner, Dependabot, the token only on the `wrangler` steps, and a token limited to one account. |
| A11 | **Whoever has the invite can fill the 300 places.** Registration is limited to 60 a minute per IP, so a class is full in 5 minutes. The register and login limiters key IPv6 by its /64, so a single /64 does not get extra buckets. | Accepted by the owner on 10 December 2026: the limit stays at 60 a minute. The per-IP limit must let a whole classroom behind one NAT register. The remedy is to change the invite and delete the empty accounts created in bulk (runbook). |
| A12 | **Sessions that are already open cannot be closed without deleting the account.** There is no "sign out of all devices" button. | Accepted by the owner on 10 December 2026. The accounts are anonymous and the data are study progress. A student who fears a theft can export the data and delete the account, as in A7. Signing in again on a browser replaces that browser's session only: other devices stay signed in. |
| A13 | **Each browser adds its own answer counters to the saved progress, and they are never removed.** The same browser and account always reuse one device id, but a student who signs in on many different browsers (for example a different lab PC each time) still adds one id per browser, and could one day reach the 512 KB cap of D7: then every save of that subject answers 413. | Accepted by the owner on 11 December 2026 (B19). Measured: about 8.6 KB per full pass of Reti and 16.8 KB of Fisica 2 for each new id. The 413 shows a text that tells the student whom to write to; the answers stay in the browser. A real fix needs a new saved format. |

## 6. Out of scope

- **Cloudflare itself:** its platform, network, D1 and the security of its accounts.
- **GitHub itself**, beyond the settings of these repositories.
- **A compromised device:** malware, a malicious browser extension, or a device under someone else's control for a long time.
  The app cannot protect data that the device itself gives away.

## 7. Updates

Update this document when a route, a header, a limit or a storage location changes.
Phase 7.7 adds the headers measured on staging and the decision on A1. Phase 7.9 rechecks the rows marked "not verified".
