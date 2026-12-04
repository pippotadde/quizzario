# ADR 0007: Formulas converted to MathML at build time

- Status: accepted
- Date: 2026-11-17
- Recorded: 2026-12-04

## Context

Physics 2 needs formulas almost everywhere: in questions, answers, explanations, chapters and exercise solutions.
The quiz collections of the course already write them in LaTeX between dollar signs.
The app must work offline, load fast on a phone, fit in a single HTML file for the claude.ai artifact, and run under a strict Content Security Policy.
Current Chrome, Safari and Firefox render MathML natively.

## Decision

- Content authors write LaTeX between `$...$` (inline) and `$$...$$` (display). `\$` is a literal dollar sign.
- A Vite plugin (`dev/vite-math.mjs`) converts every formula to MathML during the build, with the Temml library.
  It runs on the Physics 2 content only (`fisica2/` under `content/` or `content-sample/`): string values of JSON files and string literals of TypeScript files.
  The Computer Networks content has no formulas and is left alone.
- Both builds use the same plugin. The web build's content JSON goes through it too (`dev/content-json.mjs`).
- Errors stop the build: invalid TeX, an unmatched `$`, or a formula inside a template literal with substitutions (it could not be converted at build time).
  A unit test converts every string of the Physics 2 content in use.
- On screen, `rich()` (`src/ui/dom.ts`) keeps only `<math>` elements made of the tags and attributes Temml emits, and escapes everything else.
- Fonts: the single-file build uses the system math font. The web build hosts STIX Two Math itself, as it does every font (no Google Fonts, no request to another origin); this was chosen in phase 7.4 after comparing the rendering on a phone.

## Consequences

- No math library runs in the browser: no extra script and nothing to download for formulas, so they work offline.
- A broken formula is a failed build, never raw LaTeX on a student's screen.
- The strict Content Security Policy needs no exception for formulas.
- Temml is a development dependency only.
- Rendering depends on the browser's MathML support and on the math font, so formulas can look slightly different between browsers.
- Formulas must sit in plain strings. Content that builds text with template substitutions cannot hold a formula.

## Alternatives considered

- **A math library in the browser** (for example MathJax or KaTeX): adds a script and its fonts to the app and makes the single file larger. The requirement was "no formula code in the app".

## How it evolved

- The design of 17/11 left the exact library open ("Temml or similar, at build time"). The plugin uses Temml 0.14.0.
- The choice of a self-hosted STIX Two Math for the web build was added in phase 7.4. The single-file build keeps the system font.

## Where it lives in the code

- `dev/vite-math.mjs`: the plugin and `texToMathml`.
- `vite.config.mjs`, `vite.web.config.mjs`, `dev/content-json.mjs`: where the plugin is used.
- `src/ui/dom.ts`: `rich()` and its MathML allow list.
- `src/styles/math.css`, `src/styles/web.css`: formula styles and the math font of each build.
- `dev/web-fonts.mjs`: self-hosted fonts of the web build, STIX Two Math included.
- Tests: `tests/unit/math.test.ts`, `tests/unit/rich.test.ts`, `tests/math.spec.js`, `tests/web/web.spec.js` (own fonts load and formulas use STIX Two Math).
