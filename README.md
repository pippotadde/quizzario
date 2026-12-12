# Quizzario

A study app for university exams: quizzes, chapters and exercises in one place, with progress synced across devices.

[![CI](https://github.com/pippotadde/quizzario/actions/workflows/ci.yml/badge.svg)](https://github.com/pippotadde/quizzario/actions/workflows/ci.yml)

## What it is and who it is for

Quizzario helps a class prepare for two exams: Computer Networks (Reti) and Physics 2 (Fisica 2).
It is free and non-profit, and it is not open to the public.
Students join with an invite link and sign in with a personal code.
The app is in Italian; the code and the documentation are in English.

The screenshots use the original sample content of this repository, not the real course material.

| Quiz (light) | Chapter (light) | Quiz (dark) | Chapter (dark) |
| --- | --- | --- | --- |
| <img src="docs/images/quiz-phone-light.png" width="190" alt="A quiz question with formulas, answered, on a phone"> | <img src="docs/images/course-phone-light.png" width="190" alt="A chapter of the course on a phone"> | <img src="docs/images/quiz-phone-dark.png" width="190" alt="The same quiz in the dark theme"> | <img src="docs/images/course-phone-dark.png" width="190" alt="The same chapter in the dark theme"> |

<img src="docs/images/quiz-desktop-light.png" width="800" alt="On a PC: a quiz with the explanation of every option and the related theory on the side">

<img src="docs/images/course-desktop-dark.png" width="800" alt="On a PC, dark theme: a chapter with formulas and the chapter outline">

All eight screenshots (phone and PC, light and dark) are in `docs/images/`.

## Features

- **Quizzes that teach.** After each answer the app explains why every option is right or wrong, and links to the related theory.
- **Course.** Chapters of theory, with formulas, linked to the quizzes on each topic.
- **Exercises with step-by-step help** (Physics 2). Type a result and the app checks it. If you are stuck, open a hint, then one step at a time, then the full solution.
- **Exam simulation.** A timed test with the exam's scoring rules.
- **Progress per subject**, synced between phone and PC.
- **Works offline.** The web app is an installable PWA with a service worker.
- **Easier reading.** One switch turns on a more readable font (Atkinson Hyperlegible) with larger, more spaced text.
- **Accessibility.** Light and dark themes, reduced motion, keyboard shortcuts, touch targets of at least 44 px, WCAG AA text contrast.
- **For Computer Networks** also an interactive concept map (Mappa) and animated scenes.

## Technical highlights

- **Conflict-free sync.** Progress merges like a CRDT: answers given offline on two devices are never lost or counted twice. The browser and the server run the same `mergeState` (`shared/state.ts`). Property tests with `fast-check` check that it is idempotent, commutative and associative, and that no answer is lost (`tests/unit/state.test.ts`). The server writes with optimistic concurrency on a revision number.
- **No passwords.** Registration needs the class invite link. Each student gets a personal code `QR-XXXX-XXXX-XXXX` with 60 random bits. The server stores only its HMAC-SHA256 with a secret key. The session cookie `__Host-qz` is `HttpOnly`, `Secure` and `SameSite=Strict` and lasts 180 days.
- **Zero cost.** One Cloudflare Worker (Hono) with a D1 database, on the free plan. A daily brake keeps usage under the free limits ([ADR 0001](docs/adr/0001-cloudflare-free-plan.md)).
- **Course content behind the login.** The app ships without the content; the Worker serves it only with a valid session.
- **Math rendered at build time.** LaTeX in the content becomes MathML during the build (Temml). No math library runs in the browser.
- **No UI framework.** Hand-written HTML, CSS and TypeScript, built with Vite.
- **One codebase, two outputs.** The web app, and a single HTML file the owner (Filippo Taddei) used as a claude.ai artifact. That claude.ai copy is a frozen past version and is no longer part of the project; the single-file build is still in the repository for now.
- **Strict security headers.** A Content Security Policy with `default-src 'self'`, `script-src 'self'` (no inline scripts), `object-src 'none'` and `frame-ancestors 'none'`. The API checks the request origin and accepts bodies up to 512 KB.
- **Security checks in CI.** CodeQL on the code and the workflows, `osv-scanner` on both lock files (it fails on any known vulnerability) and gitleaks on the whole history (`.github/workflows/security.yml`).
- **Tested end to end.** Unit tests (Vitest), Worker tests in the Workers runtime with a local D1, and Playwright suites on phone and PC. An in-house audit checks every screen for horizontal scroll, touch target size, controls without a name and text contrast, and axe (WCAG 2.1 AA) checks the web app's main screens in light and dark theme (`tests/web/a11y.spec.js`).

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (phone or PC)"]
    App["Web app<br/>HTML + TypeScript"]
    SW["Service worker<br/>offline cache"]
  end
  subgraph CF["Cloudflare (free plan)"]
    Assets["Static assets<br/>app, fonts, legal pages"]
    Worker["Worker (Hono)<br/>/api and /content"]
    D1[("D1<br/>users, sessions, progress")]
  end
  App --> SW
  SW -->|HTTPS| Assets
  App -->|"JSON + session cookie"| Worker
  Worker --> D1
```

The browser and the Worker share the merge code in `shared/`. The details are in [docs/architecture.md](docs/architecture.md).

## Run it locally

You need Node.js 22. Without access to the private content, everything runs on the sample in `content-sample/`.
A plain clone skips the private `content` submodule; you do not need it.

```sh
git clone https://github.com/pippotadde/quizzario.git
cd quizzario
npm ci
npm ci --prefix worker
npx playwright install chromium
npm test
```

`npm test` runs the type check, lint, unit tests, a build, the end-to-end suite (the smoke suite, on the sample) and the web app suite on `wrangler dev`.
The Worker has its own tests: `npm test --prefix worker`.

To use the app in a browser:

```sh
npm run serve
```

It builds the single-file version and serves it at `http://127.0.0.1:5173`, with a local stand-in for the claude.ai runtime.
If the private `content/` is checked out, `QZ_CONTENT=sample` forces the sample content, for example `QZ_CONTENT=sample npm run serve`.

### Run the web version locally

The web version needs a Worker and a local database, which `wrangler dev` provides.
It uses the sample content and fixed test secrets (never real ones):

```sh
QZ_CONTENT=sample npm run build:web
node dev/web-e2e-server.mjs
```

The server listens on `http://localhost:8787` (use `localhost`, not `127.0.0.1`: the secure session cookie needs it) and starts with an empty database every time.
To register, open the invite link `http://localhost:8787/#invito=e2e-invite-code-0123456789`.
Stop it with Ctrl+C.

Deployment and operations: [docs/runbook.md](docs/runbook.md) (see [the phases](docs/architecture.md#phases-of-the-web-publication-plan)).

## Contributing

Improvements to the code, speed, graphics and ease of use are welcome: read the [contributing rules](CONTRIBUTING.md) first.
The course content has its own private repository and its own rules: classmates who want to work on it should ask the owner for access.

## Project layout

| Folder | What it holds |
| --- | --- |
| `src/` | The app: screens (`src/ui/`), store and sync (`src/store/`), web-only code (`src/web/`), service worker (`src/sw/`) |
| `shared/` | Code used by both the app and the Worker: state and merge, content types, exercise checking |
| `worker/` | The Cloudflare Worker: API routes, sessions, nightly cleanup, D1 migrations and its tests |
| `dev/` | Build plugins (MathML, web build, service worker, legal pages) and dev tools (local server, leak check, screenshots) |
| `tests/` | Unit tests (`tests/unit/`) and Playwright suites: full, smoke (`tests/smoke/`) and web (`tests/web/`) |
| `content-sample/` | Original sample content, so the public repository builds and tests on its own |
| `content` | The real course content: a private git submodule, not available here |
| `docs/` | Architecture, decision records (`docs/adr/`), threat model (`docs/security/`) and screenshots (`docs/images/`) |
| `.github/` | CI and security workflows, Dependabot, issue forms and the pull request template |

## Why the course content is not here

The real quizzes, chapters and exercises are built on course material that is not ours to publish.
They live in a private repository, mounted as `content/`, and reach students only after they sign in.
This repository has the code and an original sample in its place (see [content-sample/README.md](content-sample/README.md)).

## Documentation

- [Architecture overview](docs/architecture.md)
- [Architecture decision records](docs/adr/README.md), for example [ADR 0001: Cloudflare free plan limits and the daily brake](docs/adr/0001-cloudflare-free-plan.md)
- [The sample content](content-sample/README.md)
- [Contributing rules](CONTRIBUTING.md)
- [Security policy](SECURITY.md) and the [threat model](docs/security/threat-model.md)
- [License](LICENSE)

## Credits

Designed by Filippo Taddei, developed with Claude Code.

## License

The code is released under the [MIT License](LICENSE).
The course content is not published and is not covered by this license.
