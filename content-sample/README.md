# content-sample

A tiny stand-in for the course content, so the public repository builds, type-checks and runs its tests without the real material.

## What it is

The app reads its content (quizzes, chapters, topics, scene links, Mappa titles, Fisica 2 exercises) through the `@content/<subject>/…` alias. When the private `content/` directory is checked out, the alias points there; otherwise it points here (see `dev/content-dir.mjs`). `QZ_CONTENT=sample` forces this directory even when `content/` exists:

```sh
npm run test:unit:sample
npm run build:sample
```

The files mirror the module names and exports of `content/`, and satisfy the types in `shared/content-types.ts`:

- `reti/`: one chapter, 10 quizzes, two topics, five Mappa titles (ids that exist in `src/mappa/mappa.html`), two links to the `incaps` scene.
- `fisica2/`: one chapter with inline and display formulas, 10 quizzes, one exercise, one link to the `f01Linee` figure.

Unit tests that check facts of the real content (counts, specific ids, specific sources) are skipped in sample mode (`tests/unit/content-mode.ts`); the generic consistency checks run on this sample too.

## It is original

Every text here was written from scratch for this sample, in Italian, on generic topics (basic networking ideas, basic electrostatics). Nothing is copied, translated or paraphrased from the course material or from `content/`.

## Why the real content is private

The real quizzes, chapters and exercises are built on course material (slides, notes, past exam questions) that is not ours to publish. They live in a private repository, mounted as `content/`; the code, the Mappa, the scenes and the figures stay public.
