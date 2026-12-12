# ADR 0008: Two builds from one codebase

- Status: accepted
- Date: 2026-11-11 (two outputs); 2026-11-27 (shared start-up and platform for the web build)
- Recorded: 2026-12-04
- Update (2026-12-11): the owner decided that the claude.ai copy stays as it is and is no longer part of the project. The rules below that keep the single-file build working and unchanged no longer bind new work; the build and its tests stay in the repository until their removal is decided separately.

## Context

The app has two kinds of users with different needs.

- The owner uses it as a claude.ai artifact: one HTML file, uploaded by hand, with the content inside and progress saved in the artifact's own database.
  This version stays, always up to date with the latest release.
- The class uses a web app on Cloudflare. It must not touch the artifact or the owner's progress: separate data, no redirect, no notice on the artifact.

Maintaining two copies of the screens would double every fix and let them drift apart.

## Decision

One codebase, two Vite builds.

| | Single-file build | Web build |
| --- | --- | --- |
| Command and config | `npm run build`, `vite.config.mjs` | `npm run build:web`, `vite.web.config.mjs` with `dev/vite-web.mjs` |
| Output | `dist/claude/index.html`, everything inlined | `dist/web/`, hashed files |
| Entry point | `src/main-claude.ts` | `src/main-web.ts` |
| Content | bundled | downloaded after sign-in ([ADR 0005](0005-content-behind-login-and-private-repo.md)) |
| Progress in `localStorage` | `quizReti.v1`, `quizFis2.v1` | `quizWeb.<subject>.v1` |
| Remote copy of progress | a document per subject in the artifact database (`src/store/claude-remote.ts`) | the Worker API (`src/store/worker-remote.ts`) |
| Mappa | inlined in an iframe with `srcdoc` | its own page `/mappa` in an iframe with `sandbox="allow-scripts"` |
| Fonts | Google Fonts | self-hosted under `/fonts` |
| Security headers | set by claude.ai | `_headers` and the Worker |
| Offline | progress kept in `localStorage`; the page comes from claude.ai | progress in `localStorage`; a service worker caches the app and the content |

What the two builds share: `index.html`, the screens (`src/ui/`), the pure logic (`src/core/`), the store (`src/store/store.ts`), the start-up (`src/boot.ts`) and everything in `shared/`, including the state format and its merge.

What differs is set in one place, the `Platform` interface (`src/platform.ts`): the storage key, the remote, and how the Mappa frame gets its page.

- `src/main-claude.ts` sets the claude.ai platform, then imports `src/boot.ts`.
- `src/main-web.ts` first checks the session, lets the student pick a subject and downloads its content. Then it sets the web platform and imports `src/boot.ts`.

The web build's plugin (`dev/vite-web.mjs`) swaps the entry script in `index.html`, replaces the content registry with an empty one, removes the Google Fonts links, and adds the manifest, icons, fonts, Mappa page, legal pages, `_headers` and the service worker.

**Safety rule:** work on the web build must not change the single-file build's behaviour.
The full end-to-end suite runs on the single-file build, and the design required it to stay green without changes when the web build was added.
During the web phases the hash of `dist/claude/index.html` was checked to stay the same whenever a change was meant to touch only the web build.

## Consequences

- A fix to a screen or to the merge reaches both outputs at once.
- The web build can add what it needs (sign-in, service worker, account panel, legal pages) in `src/web/`, `src/sw/` and its own entry, without touching the screens.
- The device id (`quizReti.device`) is outside the saved state and shared by every subject, so it is never copied to another device. The web build writes it before each start: the same id for the same browser and account (`src/web/device.ts`).
- Every change to shared code is tested on both builds: the single-file build by the full suite (smoke suite on the sample), the web build by the web suite on `wrangler dev`.
- The screens read the platform when their modules load, so each entry point must set it before importing `src/boot.ts`. `src/main-claude.ts` imports its platform first on purpose.

## Alternatives considered

- **Two separate apps**: double maintenance and a growing gap between them.
- **Only the web app, with the owner as one more user**: against the owner's decision of 10/11. The artifact is the owner's own version and must keep working on its own, with its own data.

## How it evolved

- The original design (11/11) kept the web app usable without signing in, with local progress merged into the server at the first sign-in.
  The web build now asks for a session before anything else, because the content itself is behind the sign-in. A browser that already has an owner can still start offline.
- The original design named the web storage key `quizRetiWeb.v1`. With two subjects it became `quizWeb.<subject>.v1`.
- The design of 27/11 planned a Vite alias to pick the web content registry. The code does it in the `resolveId` hook of `dev/vite-web.mjs`, which also replaces the Physics 2 exercise module with its list of ids.
- The design of 11/11 had the Mappa as a third build entry imported as text. It is now `src/mappa/mappa.html`, imported as text by the single-file build and emitted as `/mappa` by the web build, with a Content Security Policy that allows only the hash of its one inline script.

## Where it lives in the code

- `vite.config.mjs`, `vite.web.config.mjs`, `dev/vite-web.mjs`: the two builds.
- `src/main-claude.ts`, `src/platform-claude.ts`: single-file entry and platform.
- `src/main-web.ts`, `src/platform-web.ts`: web entry and platform.
- `src/platform.ts`: the `Platform` interface.
- `src/boot.ts`: shared start-up.
- `src/store/remote.ts`: the `Remote` interface, with `src/store/claude-remote.ts` and `src/store/worker-remote.ts`.
- `shared/subjects.ts`: storage key and remote document of each subject in the single-file build.
- `dev/serve.js`, `dev/claude-stub.js`: local server for the single-file build with a stand-in for the claude.ai runtime.
- Tests: `tests/unit/platform.test.ts`, `tests/*.spec.js` (single-file build), `tests/web/` (web build).
