# ADR 0002: Conflict-free merge of progress (CRDT)

- Status: accepted
- Date: 2026-11-11
- Recorded: 2026-12-04

## Context

A student uses the app on a phone and on a PC, often offline (on a train, in a lecture hall with poor signal).
Each device keeps its own copy of the progress and sends it to a server later.
The first version of the app decided which copy won by comparing device clocks, and kept only one entry per quiz.
So the same quiz answered on two devices before syncing lost the answers of one of them, and old data from one device could undo a reset made on another.

The same rules must hold in both outputs (see [ADR 0008](0008-two-builds-one-codebase.md)).
In the claude.ai artifact the "server" is a plain document database that stores what it is sent: no server code can run there.
On the web the server is our Worker.
Requests can also arrive twice (a normal save and the save on page close) or out of order.

## Decision

The saved state (version 2) is made of data types that merge in any order and any number of times: a CRDT.
One function, `mergeState` in `shared/state.ts`, merges two copies. The browser and the Worker run the same code.

| Field | Merge rule |
| --- | --- |
| Answers per quiz (`h[q].n`) | One counter of right and wrong answers per device. Each device only increases its own counters; the merge takes the maximum per device. |
| Latest answer per quiz (`h[q].last`) | The larger stamp wins: a version counter (Lamport), then the device id. No clocks. |
| Finished runs (`sessions`) | A set by stable id; the last 200 are kept. |
| Chapters read, Mappa pages seen (`cs`, `ms`) | Sets by id; the first time is kept. |
| Saved quizzes, reports, exercise marks, preferences (`sv`, `rp`, `ex`, `prefs`) | The larger stamp wins. |
| Reset (`epoch`) | A counter. When epochs differ, answers, runs and exercise marks come only from the higher epoch, so old data from another device cannot undo a reset. |

The merge is idempotent, commutative and associative, and at equal epoch no answer is lost.
Property tests with `fast-check` check all four on random states.

Times (`at`) are kept only to show dates and plan reviews. They never decide which value wins.

`migrate` turns any input (an older format, a file, a corrupt row, a mix written by an old copy of the app) into a valid version 2 state and never throws.
It is also the validation of what reaches the server: the Worker runs `migrate` on every incoming body.

### On the web

- The browser writes every change to `localStorage` at once, and sends the whole state 800 ms after the last change (`PUT /api/progress/:subject`).
- The Worker stores one row per user and subject. On `PUT` it reads the row and its revision `rev`, merges, and writes with `UPDATE ... WHERE rev = ?`.
  If another write came first, it reads again and retries, up to 3 times, then answers 503 `busy` and the browser sends again at its next save.
  D1 has no interactive transactions, but a single statement is atomic: this is optimistic concurrency.
- If nothing changes, the Worker does not write and keeps `rev`. So the same `PUT` twice costs one read and no write.
- The Worker answers with the merged copy. The browser merges it into its own copy; if the server copy lacks something the browser has, it sends again.

## Consequences

- Offline answers on several devices are never lost or counted twice, whatever the order in which they arrive.
- Retries are safe everywhere: a repeated or late request does not change the result.
- The server needs no locks and no per-device logic, and the same merge works on claude.ai where no server code runs.
- Accepted limit: two devices that change the same value offline, starting from the same version, are concurrent. The device with the larger id wins that value. Answer counts are not affected, because they are per device.
- The state grows with the number of devices that answered each quiz. Runs are capped at 200. A body is capped at 512 KB (`worker/src/lib/body.ts`); bodies over 1 KB are sent gzipped when the browser supports `CompressionStream`.
- Every new field must come with a merge rule and be added to the property tests.

## Alternatives considered

- **Last write wins by device clock** (the first version): loses answers and depends on correct clocks.
- **Server timestamp instead of a version counter**: an answer given offline would get the time it reached the server and could overtake newer answers. It is also not available on claude.ai, where we run no server code.
- **Merging only on the client, with the server storing the last copy**: two devices saving at the same time would overwrite each other. The server-side merge with a conditional update closes that gap.

## How it evolved

- The original design (11/11) had one progress document per user, at `/api/progress`.
  The web publication design (27/11) made it one row per user and subject, at `/api/progress/:subject`, because the app now has two subjects.
  The D1 migration was rewritten (it had never been applied online) instead of adding a second one.
- The original design planned a Zod schema next to `migrate` for the progress body. The code validates the progress body with `migrate` alone; Zod checks only the small bodies of register, login and account deletion.
- The exercise marks (`ex`) and the reports (`rp`) were added inside version 2: a copy without them reads as empty.

## Where it lives in the code

- `shared/state.ts`: state format, `mergeState`, `migrate`, the changes made on a device.
- `src/store/store.ts`: local writes, debounce, send on page hide, merge of the server copy.
- `src/store/worker-remote.ts`: `GET` and `PUT` of the web build, gzip, `keepalive`.
- `src/store/claude-remote.ts`: the same contract on the claude.ai database.
- `worker/src/routes/progress.ts`: server merge with optimistic concurrency (`saveProgress`).
- `worker/src/lib/rows.ts`: a corrupt stored row is read as the empty state.
- `worker/migrations/0001_init.sql`: the `progress` table.
- Tests: `tests/unit/state.test.ts` (properties), `tests/unit/store.test.ts`, `worker/test/progress.test.ts` (parallel writes, lost races, repeated `PUT`, gzip bombs).
