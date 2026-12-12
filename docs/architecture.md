# Architecture

This document describes how Quizzario is built: the two outputs, the parts of the web app, how progress is saved,
how a student signs in, how the app works offline, and where the course content comes from.
The reasons behind each choice are in the [decision records](adr/README.md).

## Context

One codebase produces two outputs.

| Output | Built by | What it is | Who uses it |
| --- | --- | --- | --- |
| `dist/claude/index.html` | `npm run build` (`vite.config.mjs`) | One self-contained HTML file with the content inside. It ran as a claude.ai artifact and saved progress in the artifact's database. The owner's claude.ai copy is frozen and no longer part of the project; this build stays in the repository for now. | The owner (past copy) |
| `dist/web/` | `npm run build:web` (`vite.web.config.mjs`) | A web app (PWA) without the content. A Cloudflare Worker serves it, signs students in, stores progress and hands out the content after sign-in. | The class |

Both outputs share the screens (`src/ui/`), the store (`src/store/store.ts`) and the saved-state format with its merge (`shared/state.ts`).
What differs is set by a small `Platform` object (`src/platform.ts`) chosen by the entry point: `src/main-claude.ts` or `src/main-web.ts`.
See [ADR 0008](adr/0008-two-builds-one-codebase.md).

The rest of this document is about the web app.

## Components

```mermaid
flowchart LR
  subgraph Browser["Browser (phone or PC)"]
    App["App: screens and store"]
    LS[("localStorage: progress per subject")]
    SW["Service worker"]
    Caches[("Cache Storage: app shell and content")]
  end
  subgraph Cloudflare["Cloudflare (free plan)"]
    Assets["Static assets: dist/web"]
    subgraph Worker["Worker (Hono)"]
      Brake["Daily brake"]
      Auth["auth routes"]
      Progress["progress routes"]
      Content["content route"]
      Account["account routes"]
      Cron["Nightly cron"]
    end
    D1[("D1: users, sessions, progress, usage")]
  end
  App --> LS
  App --> SW
  SW --> Caches
  SW -->|"app shell, pages"| Assets
  SW -->|"/content/*"| Brake
  App -->|"/api/*, JSON and cookie"| Brake
  Brake --> Auth
  Brake --> Progress
  Brake --> Content
  Brake --> Account
  Content -->|"after the session check"| Assets
  Auth --> D1
  Progress --> D1
  Account --> D1
  Brake --> D1
  Cron --> D1
```

| Part | Code | What it does |
| --- | --- | --- |
| Web entry | `src/main-web.ts` | Checks the session, shows the sign-in screen if needed, lets the student pick a subject, downloads its content, sets the platform, then starts the screens (`src/boot.ts`). |
| Store | `src/store/store.ts` | The only owner of the saved state. Writes to `localStorage` at once and to the server 800 ms after the last change. |
| Web remote | `src/store/worker-remote.ts` | Talks to `/api/progress/:subject`. |
| API client | `src/web/api.ts` | Register, login, logout, export, delete. |
| Service worker | `src/sw/sw.ts`, `src/sw/policy.ts` | Offline use: caches the app shell and the downloaded content. |
| Static assets | `dist/web/`, built by `dev/vite-web.mjs` | The app, fonts, icons, the Mappa page, the legal pages (`/privacy`, `/termini`, `/crediti`) and the `_headers` file with the security headers and the cache rules. |
| Worker | `worker/src/index.ts` | One Hono app. Middleware order: security headers, daily brake, CSRF guard, routes. |
| Auth routes | `worker/src/routes/auth.ts` | `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`. |
| Progress routes | `worker/src/routes/progress.ts` | `GET` and `PUT /api/progress/:subject`. The server merges every `PUT`. |
| Content route | `worker/src/routes/content.ts` | `GET /content/<subject>.<hash>.json`, only with a valid session. |
| Account routes | `worker/src/routes/account.ts` | `GET /api/export` and `DELETE /api/me`. |
| Daily brake | `worker/src/lib/brake.ts` | A per-day request counter in D1 that keeps the app under the free plan ([ADR 0001](adr/0001-cloudflare-free-plan.md)). |
| Nightly cron | `worker/src/cron.ts` | At 03:17 UTC: deletes accounts unused for 90 days, expired sessions and old usage rows. |
| Database | `worker/migrations/0001_init.sql` | Tables `users`, `sessions`, `progress` (one row per user and subject) and `usage`. |

Only `/api/*` and `/content/*` reach the Worker (`run_worker_first` in `worker/wrangler.jsonc`).
Every other path is a static file, served by Cloudflare without running the Worker.
Unknown paths get a plain 404 from the static assets.

The threats against these parts and their countermeasures are in the [threat model](security/threat-model.md).

## Saving an answer

The browser keeps the state in memory and in `localStorage` (key `quizWeb.<subject>.v1`), so the app works without a network.
The server keeps one copy per user and subject and merges every copy it receives.
The merge (`mergeState` in `shared/state.ts`) is the same code in the browser and in the Worker. See [ADR 0002](adr/0002-crdt-progress-merge.md).

```mermaid
sequenceDiagram
  participant UI as Quiz screen
  participant Store as Store
  participant LS as localStorage
  participant Remote as worker-remote
  participant W as Worker
  participant DB as D1
  UI->>Store: record the answer, save
  Store->>LS: write the whole state now
  Note over Store: waits 800 ms without other changes
  Store->>Remote: push(state)
  Remote->>W: PUT /api/progress/reti (gzip if large)
  W->>DB: brake: count the request
  W->>W: guard: same Origin, JSON body
  W->>DB: session check
  W->>W: read body (max 512 KB), migrate
  W->>DB: read saved row and rev
  W->>W: mergeState(saved, incoming)
  W->>DB: UPDATE ... WHERE rev = saved rev
  alt another write came first
    W->>DB: read again and retry (3 attempts, then 503 busy)
  end
  W-->>Remote: 200, merged state and new rev
  Remote->>Store: merged state
  Store->>Store: mergeState(local, server), save locally
  Note over Store: if the server copy lacks a local change, push again
```

Details:

- **Leaving the page.** On `visibilitychange` (hidden) and `pagehide` the store sends what is not sent yet with `fetch` `keepalive`.
  Bodies over 60,000 bytes are gzipped first. If the page closes before the request leaves, the data stay in `localStorage` and go out at the next start.
- **Coming back.** The web remote reads the server copy again when the tab becomes visible and when the browser goes back online.
- **Session gone.** A 401 shows the sign-in screen over the app. The store stops writing first, so another person signing in on the same browser cannot upload this account's progress.
- **Validation.** `migrate` (`shared/state.ts`) turns any input into a valid state and never throws. A corrupt row in D1 is read as the empty state (`worker/src/lib/rows.ts`).

## Signing in with an invite

There are no passwords and no emails. See [ADR 0003](adr/0003-personal-code-instead-of-passwords.md).

```mermaid
sequenceDiagram
  participant S as Student
  participant App as Web app
  participant W as Worker
  participant DB as D1
  S->>App: opens the invite link
  App->>App: reads the invite, removes it from the address bar
  App->>W: GET /api/me
  W-->>App: 401, no session
  App->>S: sign-in screen with a Registrati button
  S->>App: taps Registrati
  App->>W: POST /api/register with the invite
  W->>W: rate limit per IP, compare invite in constant time (equal lengths)
  W->>W: new code QR-XXXX-XXXX-XXXX, HMAC with the secret pepper
  W->>DB: insert user if fewer than MAX_USERS
  W->>DB: insert session (SHA-256 of the token)
  W-->>App: 201 with the code, cookie __Host-qz
  App->>S: shows the code once (Copy, Download)
  S->>App: confirms the code is saved
  App->>App: pick a subject
  App->>W: GET /content/reti.HASH.json
  W-->>App: content JSON
```

The invite link has the form `/#invito=<class invite>`. The invite sits in the URL fragment, so it never reaches the server logs or the `Referer` header.

On another device the student types the code. `POST /api/login` applies a rate limit per IP, normalizes the code, computes its HMAC, applies a second rate limit per code tried, looks the user up and starts a new session.

Facts, with their source:

| Fact | Value | Source |
| --- | --- | --- |
| Personal code | `QR-XXXX-XXXX-XXXX`, 12 Crockford base32 characters, 60 random bits | `worker/src/lib/crypto.ts` |
| Stored for the code | HMAC-SHA256 with the secret `HMAC_PEPPER` | `worker/src/routes/auth.ts` |
| Invite | the secret `INVITE_CODE`, at least 16 characters, else registration is closed | `worker/src/routes/auth.ts` |
| Session | 32 random bytes in the cookie `__Host-qz` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`); D1 stores only its SHA-256 | `worker/src/lib/session.ts` |
| Session length | 180 days (`SESSION_MS`), renewed on use when under 90 days are left | `worker/src/lib/session.ts` |
| Users | at most 300 (`MAX_USERS`) | `worker/wrangler.jsonc` |
| Inactive accounts | deleted after 90 days without use (`INACTIVE_MS`) | `worker/src/cron.ts` |
| Rate limits | login: 5 per minute per code tried, 300 per minute per IP; register: 60 per minute per IP | `worker/wrangler.jsonc` |
| Daily brake | 27,000 requests per UTC day in production, 3,000 in staging (`DAILY_LIMIT`) | `worker/wrangler.jsonc`, `worker/src/lib/brake.ts` |
| Request body | at most 512 KB, before and after gzip | `worker/src/lib/body.ts` |
| Saved progress per subject | at most 512 KB after the merge, else `413 too_large` | `worker/src/routes/progress.ts` |

The browser keeps one marker of who owns the local data (`quizWeb.owner`, the account's creation time, in `src/web/owner.ts`).
When another account signs in on the same browser, the local progress of the previous one is deleted first.
Logout (`src/web/logout.ts`) first sends unsent progress, then ends the session, then clears the local data and the content cache.

## Service worker and the content cache

The service worker (`src/sw/sw.ts`) is built on its own by `dev/sw-build.mjs`.
The build writes `dist/web/sw.js` with the list of shell files, the list of content files and a version derived from the shell files.
The caching rules are pure functions in `src/sw/policy.ts`, tested in `tests/unit/sw-policy.test.ts`.

| Request | What the service worker does |
| --- | --- |
| Not `GET`, another origin, or `/api/*` | Nothing: it goes to the network. Progress is never cached by the service worker. |
| A page navigation | Network first. After 4 seconds without an answer, or with no network, the cached copy of this version. |
| A shell file (scripts, styles, fonts, icons, legal pages) | Cache first, from `qz-shell-<version>`, filled at install. |
| `/content/*` | Cache first, from `qz-content`. Filled the first time a subject is downloaded, with a valid session. |

- A new version does not take over a running app (no `skipWaiting`). It takes over at the next start.
  At install it downloads the new content files only for subjects already in the cache. At activation it deletes old shell caches and old content files.
- The files under `/assets/` have a content hash in their name (the web build fails otherwise), so `_headers` serves them with `Cache-Control: public, max-age=31536000, immutable`. `/sw.js` stays `no-cache`, so a new deploy (new hashed names, new `qz-shell-<version>` precache) is always picked up.
- The content files have a hash in their name, so the Worker serves them with `Cache-Control: private, max-age=31536000, immutable` and never renews the session cookie on them.
- Logout and account deletion delete `qz-content` in the browser (`src/web/content-cache.ts`). The Worker also answers with `Clear-Site-Data: "cache"`, which clears the HTTP cache.
- Offline start: if the browser already has an owner and `/api/me` does not answer within 4 seconds, the app starts from the local data. A later 401 brings the sign-in screen.

## Where the content lives

The real content (quizzes, chapters, exercises) is in a private repository, mounted as the git submodule `content/`.
This repository has an original sample in its place, in `content-sample/`.
See [ADR 0005](adr/0005-content-behind-login-and-private-repo.md).

- **The `@content` alias.** The code imports content from `@content/...`, for example `src/content/reti.ts`.
  `dev/content-dir.mjs` points the alias at `content/` when the submodule is checked out, and at `content-sample/` otherwise.
  `QZ_CONTENT=sample` forces the sample.
- **Single-file build.** `src/content/index.ts` bundles every subject into `dist/claude/index.html`.
- **Web build.** `dev/vite-web.mjs` replaces `src/content/index.ts` with `src/content/index-web.ts`, an empty registry.
  `dev/content-json.mjs` turns each subject into one JSON file named by its hash, written to `dist/web/content/`.
  The build fails if any content module ends up in a JavaScript bundle.
  After sign-in, `src/main-web.ts` downloads the file of the chosen subject and registers it with `setContent`.
- **Formulas.** `dev/vite-math.mjs` converts the LaTeX in the Physics 2 content to MathML during both builds. See [ADR 0007](adr/0007-mathml-at-build-time.md).
- **Leak check.** `dev/leak-check.mjs` looks for sentences of the real content in every blob and commit message of a git history. The private repository runs it on this repository.

## Folder map

| Path | What it holds |
| --- | --- |
| `index.html` | The page shared by both builds (markup and the entry script) |
| `src/boot.ts` | Start-up of the screens, shared by both builds |
| `src/main-claude.ts`, `src/platform-claude.ts` | Entry and platform of the single-file build |
| `src/main-web.ts`, `src/platform-web.ts` | Entry and platform of the web build |
| `src/ui/` | Screens: home, quiz, course, exercises, Mappa frame, scenes (`src/ui/scenes/`), figures (`src/ui/figures/`) |
| `src/core/` | Pure logic: quiz pool, scoring, challenge pick, theory links |
| `src/store/` | Store and the two remotes (`claude-remote.ts`, `worker-remote.ts`) |
| `src/content/` | Content registry of each build and the per-subject `ContentSource` |
| `src/web/` | Web-only code: API client, sign-in screen, invite, owner, logout, account panel, legal page sources (`src/web/pages/`), icons |
| `src/sw/` | Service worker and its caching policy |
| `src/mappa/mappa.html` | The interactive concept map of Computer Networks, run in an iframe |
| `src/styles/` | CSS of the app, of the formulas and of the web build |
| `shared/` | Code used by the app and the Worker: saved state and merge, subjects, content types, exercise checking |
| `worker/src/` | Worker entry, routes (`worker/src/routes/`), helpers (`worker/src/lib/`), cron |
| `worker/migrations/` | D1 schema |
| `worker/test/` | Worker tests |
| `dev/` | Build plugins and tools: content alias, MathML, web build, service worker, fonts, legal pages, local servers, leak check, screenshots |
| `tests/unit/` | Vitest unit tests |
| `tests/smoke/`, `tests/web/`, `tests/*.spec.js` | Playwright suites (see below) |
| `content-sample/` | Original sample content |
| `docs/` | This document, the decision records (`docs/adr/`), the threat model (`docs/security/`) and the README screenshots (`docs/images/`) |
| `.github/` | Public CI (`.github/workflows/ci.yml`, which also runs the axe accessibility scan in `tests/web/a11y.spec.js`) and security workflow (`.github/workflows/security.yml`: CodeQL, osv-scanner, gitleaks), Dependabot, issue forms and the pull request template |

## Phases of the web publication plan

Phases 7.x are the steps of the plan that put the web app online. The docs name them in a few places:
7.4 = the web app, 7.5 = PWA and offline use, 7.6 = privacy pages and account export and deletion, 7.7 = staging and deployment (the runbook), 7.8 = this documentation, 7.9 = final checks, 7.10 = production.

## Tests

| Suite | Command | What it runs | Where it runs |
| --- | --- | --- | --- |
| Unit | `npm run test:unit` | Vitest on `tests/unit/`: merge properties with `fast-check`, migrate, store, content shape, MathML, service worker policy, API client, docs | Public CI (sample content) and locally |
| Worker | `npm test --prefix worker` | Vitest inside the Workers runtime with a local D1 (`worker/test/`): auth, sessions, rate limits, progress merge and races, body limits, content, account, brake, cron, headers | Public CI and locally |
| Smoke | `npm run test:smoke` | Playwright on the single-file build of the sample content (`tests/smoke/`), phone and PC | Public CI and locally |
| Web | `npm run test:web` | Playwright on `dist/web` served by `wrangler dev` with a fresh local D1 (`tests/web/`): sign-in, sync, logout, account, PWA and offline | Public CI (sample content) and locally |
| Full | `npm run test:e2e` | Playwright on the single-file build with the real content (`tests/*.spec.js`), phone and PC, including a per-screen accessibility check (`tests/audit-lib.js`, used by `tests/e1.spec.js` and `tests/e1f2.spec.js`) | Only where the private content is available: locally and in the private repository's CI |

`npm test` runs the type check, lint, unit tests, the single-file build, then the full suite (or the smoke suite when only the sample is available), then the web suite.
The public CI (`.github/workflows/ci.yml`) never sees the real content: its logs and Playwright traces are public.
When it passes on `main`, it notifies the private repository, which runs the full suite and the leak check.

Deployment and operations: [runbook](runbook.md).
