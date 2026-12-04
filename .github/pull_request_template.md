<!-- Read CONTRIBUTING.md first. Never include real course content: use the sample in content-sample/. -->

## What changes and why

<!-- One or two sentences. -->

Closes #

## How it was tested

<!-- The commands you ran, and what you checked by hand. -->

```sh
npm test
```

## Screenshots

<!-- Only if the interface changes: before and after, phone and PC, light and dark. Sample content only. -->

## AI tools

<!-- Did you use AI tools? For what? (CONTRIBUTING Art. 13) -->

## Checklist

- [ ] `npm test` passes (and `npm test --prefix worker` if the Worker changed).
- [ ] No real course content in the code, the screenshots or the logs.
- [ ] No new dependency, or it was agreed in the issue.
- [ ] The Reti files are not touched (`src/mappa/mappa.html`, `src/ui/scenes/`, `src/content/reti.ts`).
- [ ] The single-file claude.ai build still works (`npm test` builds it and its end-to-end suite passes, on the sample build without private content).
