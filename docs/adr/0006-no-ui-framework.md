# ADR 0006: No UI framework

- Status: accepted
- Date: 2026-11-11
- Update (2026-12-11): the claude.ai copy is no longer part of the project, so the single-file requirement below no longer binds new work ([ADR 0008](0008-two-builds-one-codebase.md)).
- Recorded: 2026-12-04

## Context

The app started as one hand-written HTML file of about 7,100 lines: markup, CSS, scripts and content together, with Playwright tests that drove it on a phone and a PC viewport.
In November 2026 it was converted to TypeScript modules built with Vite.
The conversion had firm rules: the same screens, the same URL hashes, the same saved data, and every existing test green at each step.
One of the outputs must stay a single self-contained HTML file that runs as a claude.ai artifact ([ADR 0008](0008-two-builds-one-codebase.md)).

## Decision

No UI framework. The screens stay hand-written HTML, CSS and TypeScript.

- `index.html` holds the markup of the screens. Modules under `src/ui/` fill and update it.
- Dynamic markup is built as strings. Every piece of text goes through `esc()`, or through `rich()` when it may contain formulas:
  `rich()` keeps only `<math>` elements whose tags and attributes are on an allow list, and escapes everything else (`src/ui/dom.ts`).
- Event handlers are attached from the code. The HTML has no inline handlers, so the web build can use a Content Security Policy with `script-src 'self'` and no `unsafe-inline`.
- Vite only bundles. In the browser there is no framework and no runtime library: the root `package.json` has development dependencies only.
- Tests reach the app internals through one object, `window.__qz`, set in `src/boot.ts`, instead of global variables.

## Consequences

- The conversion could move code module by module while the existing end-to-end tests kept passing.
- The single-file build stays small enough for a claude.ai artifact, and the web app downloads only its own code.
- No framework upgrades to follow.
- Updating the DOM by hand takes care: each screen redraws its own parts, and escaping is a rule that the code review must enforce.
- Some files (the Computer Networks scenes and the Mappa) write `innerHTML`. Trusted Types would need changes there, and those files are finished and not touched, so the web build does not enforce Trusted Types.
  The CSP still forbids inline and external scripts.
- Accessibility is done by hand too: an in-house check (`tests/audit-lib.js`, run by `tests/e1.spec.js` and `tests/e1f2.spec.js`) looks at every screen for horizontal scroll, touch target size, controls without a name and text contrast.

## Alternatives considered

- **Rewriting the screens in a UI framework** (React, Svelte or similar): it would have changed every screen at once, against the rule that the app must not change during the conversion. It would also add a runtime library to the single file.

## Where it lives in the code

- `index.html`: markup of the screens, shared by both builds.
- `src/ui/`: the screens (home, quiz, course, exercises, Mappa frame, navigation, theme).
- `src/ui/dom.ts`: `esc()`, `rich()` and small DOM helpers.
- `src/boot.ts`: wiring of every screen and the `window.__qz` test hook.
- `dev/vite-web.mjs`: the Content Security Policy of the web build (`APP_CSP`) in the `_headers` file.
- Tests: `tests/unit/rich.test.ts`, `tests/audit-lib.js` with `tests/e1.spec.js`, `tests/web/web.spec.js` (security headers, no request leaves the origin).
