// Measures how big a subject's saved progress gets when every quiz was answered once by N device ids
// (B19: the web build makes a new device id at every sign-in). The size is the Worker's measure:
// UTF-8 bytes of JSON.stringify(merged state), compared with MAX_PROGRESS_BYTES (worker/src/routes/progress.ts).
// Local only, never talks to a server. Needs the real content (content/ submodule).
// Run: node --experimental-strip-types dev/progress-size.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addSession, defaultState, mergeState, recordAnswer, setExercise, setReport, setSaved } from "../shared/state.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CAP = 512 * 1024; // = MAX_PROGRESS_BYTES
const NS = [1, 10, 30, 100];
const T0 = Date.UTC(2026, 8, 1);

/** Same shape as randomId() in src/store/store.ts: 9 characters of [0-9a-z]. */
const deviceId = i => ("d" + i.toString(36)).padEnd(9, "x");
const bytes = s => new TextEncoder().encode(JSON.stringify(s)).byteLength;
const quizKeys = subject => JSON.parse(readFileSync(join(ROOT, "content", subject, "quiz.json"), "utf8")).map(q => q.n);

/** One sign-in = a new device id that answers every quiz once (one wrong in four), then the server merges it in. */
function onlyAnswers(keys, n) {
  let server = defaultState();
  for (let i = 0; i < n; i++) {
    const s = mergeState(server, defaultState()), d = deviceId(i);
    keys.forEach((q, j) => recordAnswer(s, q, (i + j) % 4 !== 0, d, T0 + i * 86400000 + j * 1000));
    server = mergeState(server, s);
  }
  return server;
}

/** The rest of a heavy state: 200 sessions (the cap), every chapter and Mappa page seen, 30 saved quizzes,
 *  10 reports with a 200-character note, 48 class exercises. Fixed size, whatever N is. */
function extras(keys) {
  const s = defaultState(), d = deviceId(0);
  for (let i = 0; i < 200; i++) addSession(s, { at: T0 + i * 3600000, label: "Allenamento · 20 domande · argomento " + (i % 19), sim: i % 10 === 0 ? 1 + (i % 3) : 0, n: 20, g: 15, w: 4, b: 1, pts: 26.25, min: 18 }, d + "-" + deviceId(1000 + i));
  for (let i = 0; i < 40; i++) s.cs["c" + String(i).padStart(2, "0")] = T0 + i;
  for (let i = 0; i < 109; i++) s.ms["page-" + i] = T0 + i;
  keys.slice(0, 30).forEach(q => setSaved(s, q, true, d));
  keys.slice(0, 10).forEach(q => setReport(s, q, "unclear", "x".repeat(200), d, T0));
  for (let i = 0; i < 48; i++) setExercise(s, "9." + i, "aiuto", d, T0);
  return s;
}

const kb = b => (b / 1024).toFixed(1);
const pct = b => ((100 * b) / CAP).toFixed(0) + "%";

for (const subject of ["reti", "fisica2"]) {
  const keys = quizKeys(subject), extra = extras(keys);
  console.log(`\n${subject}: ${keys.length} quiz, extras alone ${kb(bytes(extra))} KB`);
  console.log("N device ids | answers only | with extras | share of 512 KB");
  for (const n of NS) {
    const h = onlyAnswers(keys, n), full = mergeState(h, extra);
    console.log(`${String(n).padStart(12)} | ${kb(bytes(h)).padStart(9)} KB | ${kb(bytes(full)).padStart(8)} KB | ${pct(bytes(full))}`);
  }
  // Bytes one more sign-in adds (linear in N), and where the cap is crossed.
  const a = bytes(mergeState(onlyAnswers(keys, 10), extra)), b = bytes(mergeState(onlyAnswers(keys, 11), extra));
  let n = 1;
  while (bytes(mergeState(onlyAnswers(keys, n), extra)) <= CAP) n++;
  console.log(`one sign-in adds ${kb(b - a)} KB; the cap is passed at sign-in ${n} (with extras)`);
}
