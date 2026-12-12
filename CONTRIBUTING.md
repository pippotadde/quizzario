# Contributing to Quizzario

This document says how to propose a change to the code of Quizzario and what a change needs before it is merged.
How the app is built is described in the [architecture overview](docs/architecture.md) and the [decision records](docs/adr/README.md).
Clauses are cited as Art. N.M: Art. 2.1 is the first clause of Art. 2.

## Art. 1 — Scope

1. These rules cover contributions to this repository: code, efficiency, graphics, features and ease of use.
2. The course content (quizzes, chapters, exercises) is not in this repository. See Art. 10.

## Art. 2 — Code of conduct

1. Be respectful. Criticise the code, never the person.
2. No personal attacks, harassment, insults or discriminatory language.
3. No spam, advertising or off-topic messages.
4. Filippo Taddei, the owner, decides on every contribution and may close issues, pull requests or discussions that break this article.

## Art. 3 — Before you start

1. Open an issue, or comment on an existing one, and say what you want to change.
2. For a large change (a new feature, a new screen, a change to the data or the Worker), wait for an ok in the issue before you write code.
3. Small fixes (a typo, an obvious bug) can go straight to a pull request.

## Art. 4 — Setup

1. You need Node.js 22 and git.
2. Clone the repository and install the dependencies, as in the README section [Run it locally](README.md#run-it-locally): `npm ci`, then `npm ci --prefix worker`.
3. You do not need the course content. Without it the build and the tests switch to the sample in `content-sample/` by themselves.

## Art. 5 — Branches and commits

1. Create a branch from `main`. Never push to `main`.
2. Write commit messages in English, in the Conventional Commits style the history already uses, for example `feat(web): ...`, `fix(sw): ...`, `test: ...`, `docs: ...`, `chore: ...`, `ci: ...`.
3. Keep commits small: one change per commit, with a message that says what it does.

## Art. 6 — Code rules

1. TypeScript in strict mode. `npm run typecheck` and `npm run lint` must pass.
2. No UI framework: hand-written HTML, CSS and TypeScript ([ADR 0006](docs/adr/0006-no-ui-framework.md)).
3. No new dependency without an ok in the issue first.
4. Nothing external in the browser: no scripts, fonts, images or services loaded from other sites. The Content Security Policy blocks them anyway.
5. Code and comments in English. Text shown in the app in plain, simple Italian.
6. Keep it accessible: every control works with the keyboard, text meets WCAG AA contrast, touch targets are at least 44 px, and animations respect `prefers-reduced-motion`.

## Art. 7 — Design and UX changes

1. Attach screenshots before and after the change.
2. Show it on a phone and on a PC, in the light and the dark theme, and with easier reading turned on.
3. Take screenshots with the sample content only (Art. 10).

## Art. 8 — Tests

1. Run `npm test` before you open a pull request. The first time, install the browser with `npx playwright install chromium`.
2. If you change the Worker, also run `npm test --prefix worker`.
3. Every bug fix comes with a test that fails without the fix.
4. Every new feature comes with unit tests, and with end-to-end tests if it touches the interface.
5. On your computer and in the public CI, the tests run on the sample content. The full suite on the real content runs in the private content repository after the merge.

## Art. 9 — Things that must not change

1. The owner's claude.ai copy is a frozen past version. It is not part of this project and this project does not maintain it. The single-file build, `dist/claude/index.html`, and its end-to-end suite are still part of `npm test` today, so you may keep them passing while they exist. Removing them is a separate decision.
2. The Computer Networks (Reti) part is finished. Do not change `src/mappa/mappa.html`, the scenes in `src/ui/scenes/` or `src/content/reti.ts`.
3. The format of saved progress (`shared/state.ts`) does not change without a migration in `migrate()` that reads every older copy, and a test for it in `tests/unit/state.test.ts`.

## Art. 10 — Course content

1. Real course content never goes into this repository, or into issues, pull requests, screenshots or logs.
2. Use the sample in `content-sample/` for examples, tests and screenshots. If a bug needs real content to show, describe it in words.
3. The real content lives in a private repository with its own rules in CONTRIBUIRE.md. Access is granted by the owner.

## Art. 11 — Pull requests

1. Fill in the pull request template, and link the issue.
2. The CI must be green.
3. Only the owner reviews and merges. The owner chooses squash or merge commit.
4. Answer review comments with new commits on the same branch.

## Art. 12 — Security

1. Never report a vulnerability in a public issue or pull request.
2. Follow the [security policy](SECURITY.md).

## Art. 13 — AI-assisted contributions

1. Code written with the help of AI tools is welcome.
2. The person who opens the pull request answers for all of it: they have read it, understood it and tested it.
3. Say in the pull request that AI tools were used, and for what.

## Art. 14 — License

1. By contributing you agree that your contribution is released under the [MIT License](LICENSE), like the rest of the code.
