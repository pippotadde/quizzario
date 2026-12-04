# ADR 0005: Course content behind the sign-in and in a private repository

- Status: accepted
- Date: 2026-11-15 (content only after sign-in); 2026-11-27 (public code, private content repository)
- Recorded: 2026-12-04

## Context

The quizzes, chapters and exercises are the core of the app, and they are built on course material that is not ours to publish.
They are meant for one class only.
At the same time the code should be public: it is a portfolio project, and a public repository with a real history shows how it was built.
Before this decision code and content lived in one private repository, and its history contained the content in many places.

## Decision

**Two repositories.**

- The public repository holds the code, under the MIT license.
- The real content lives in a private repository, `quizzario-content`, mounted as the git submodule `content/`.
  New internal notes go there too.
- An original sample, written from scratch, sits in `content-sample/`.
  The import alias `@content` points at `content/` when the submodule is checked out, and at `content-sample/` otherwise (`QZ_CONTENT=sample` forces the sample).
  So a clone without access to the private repository builds and passes its tests on its own.
- The public history was imported once, from an explicit list of code paths, and checked with `dev/leak-check.mjs` before the first push:
  every 8-word sentence of the real content was searched in every blob and commit message. One match would have blocked the push.

**The public CI never sees the real content.**
Logs and Playwright traces of a public repository are public, and traces contain screenshots.
The public workflow runs on the sample only. The private repository runs the full suite and the leak check on each green commit of the public `main`.

**In the web app, the content is behind the sign-in.**

- The web bundle carries no content. The build replaces the content registry with an empty one and fails if any content module ends up in a JavaScript file.
- Each subject's content is built into one JSON file named by its hash, in `dist/web/content/`.
- `GET /content/<subject>.<hash>.json` runs the Worker first. The Worker checks the session before anything else, then checks the file name, then reads the file from the static assets.
  Without a session the answer is 401, and the file is never read.
- The response is `Cache-Control: private, max-age=31536000, immutable`, and never carries a new session cookie.
- The service worker keeps downloaded files for offline use. Logout and account deletion clear that cache and the HTTP cache.

**The single-file build keeps the content inside.** It is the owner's private claude.ai artifact ([ADR 0008](0008-two-builds-one-codebase.md)).

## Consequences

- Without the invite and a personal code, nobody gets the content: not from the app, not from the public repository, not from the public CI.
- A signed-in student can still copy the content. This is accepted: access is limited to the class, as it would be with a file shared in the class group.
- A copy in the service worker cache can be read on that browser without a new session check until logout. The threat model lists such risks in [its accepted risks](../security/threat-model.md#5-accepted-risks): A2 to A4.
- Every change to the content is a pull request in the private repository, and the public repository records the new submodule commit.
- Examples, screenshots and issue templates in the public repository use only the sample.
- The legal pages, the sign-in screen and the app shell are public; they contain no course content. `robots.txt` asks search engines to stay away.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Make the old private repository public after rewriting its history | High risk of leaking content through one forgotten file, and the rewrite is irreversible |
| Keep working in a private repository and publish a copy made by a script | A public history of generated "sync" commits, and a script to maintain |
| Leave the content out of the web app | Without the exam questions and chapters the app would be a demo, not a study tool |
| Bundle the content in the Worker or in KV | Kept as fallbacks; static assets behind `run_worker_first` work on the free plan and keep the Worker small |

## How it evolved

- The original design (11/11) served the content from `GET /api/content/:part`. The web publication design (27/11) made it a static file per subject behind `run_worker_first`, at `/content/<subject>.<hash>.json`.
- The design of 27/11 placed the JSON files in a separate `dist/web-content/` folder. The static assets binding serves only `dist/web/`, so phase 7.4 builds them into `dist/web/content/`.
- The exercise module of Physics 2 is imported by the exercises screen for its list of ids. In the web build that import gets a generated module with the list only, so the exercise texts stay out of the bundle.

## Where it lives in the code

- `.gitmodules`: the `content` submodule.
- `dev/content-dir.mjs`: content mode and the `@content` alias.
- `content-sample/README.md`: what the sample is.
- `src/content/reti.ts`, `src/content/fisica2.ts`: each subject's content, from `@content`.
- `src/content/index.ts`, `src/content/index-web.ts`: the registry of each build.
- `dev/content-json.mjs`: one hashed JSON per subject.
- `dev/vite-web.mjs`: registry swap, content check on the bundle, files in `dist/web/content/`.
- `worker/src/routes/content.ts`, `worker/wrangler.jsonc`: the content route and `run_worker_first`.
- `src/main-web.ts`: download after sign-in.
- `src/sw/policy.ts`, `src/web/content-cache.ts`: offline copy and its removal.
- `dev/leak-check.mjs`: the leak check.
- `.github/workflows/ci.yml`: public CI on the sample, then a notice to the private repository.
- Tests: `worker/test/content.test.ts`, `tests/web/web.spec.js` (content only with a session; no content in the bundle), `tests/unit/content-dir.test.ts`, `tests/unit/leak-check.test.ts`, `tests/smoke/smoke.spec.js`.
