// Saved state S, version 2 (ARCHITECTURE.md §6).
// Stored in localStorage "quizReti.v1" and in the claude.ai document data/users/<id>/quizRetiProgress.
// mergeState gives the same result in any order and any number of times (a CRDT join):
// per-device answer counters, values ordered by a version counter + device id (no clocks),
// sessions by stable id, chapters and Mappa pages as sets, and an epoch for the reset.

export const S_VER = 2;
export const MAX_SESSIONS = 200;
/** Device id given to everything converted from version 1. */
export const LEGACY = "legacy";

export type Theme = "auto" | "light" | "dark";
export type DeviceId = string;

/** Version (Lamport counter of that value) + device that wrote it: a total, clock-free order. */
export interface Stamp { v: number; d: DeviceId }
export interface Counts { ok: number; ko: number }
export interface LastAnswer extends Stamp { r: "ok" | "ko"; at: number }
export interface QuizHist {
  /** Answers per device: each device only ever increases its own counters. */
  n: Record<DeviceId, Counts>;
  last: LastAnswer;
}

export interface Session {
  id: string;
  at: number;
  label: string;
  /** Simulation number (0 = not a simulation), or "corso" for an exam-like course checkpoint. */
  sim: number | "corso";
  n: number;
  g: number;
  w: number;
  b: number;
  pts: number;
  min: number;
}
export type NewSession = Omit<Session, "id">;

/** A quiz marked "da rivedere". */
export interface SavedFlag extends Stamp { on: boolean }
/** A quiz reported by the student ("segnala domanda"): k "" = report removed. Added inside v2:
 *  a copy without rp reads as {}, no version change. */
export type ReportKind = "" | "err" | "unclear";
export interface Report extends Stamp { k: ReportKind; note: string; at: number }
export const NOTE_MAX = 500;
/** Result of a class exercise: "" = not done / cleared. */
export type ExResult = "" | "solo" | "aiuto" | "rifare";
/** Progress on one class exercise (key = exercise id, e.g. "3.5"). Added inside v2:
 *  a copy without ex reads as {}, no version change. */
export interface ExMark extends Stamp { r: ExResult; at: number }
/** easy = "Lettura facilitata" (6.6d); added inside v2: a missing value reads as false, no version change. */
export interface PrefValues { count: number; onlyVer: boolean; keepSim: boolean; theme: Theme; easy: boolean }
export type Prefs = PrefValues & Stamp;

export interface State {
  ver: 2;
  /** Reset counter: h and sessions of a lower epoch are dropped when merging. */
  epoch: number;
  /** Answers by quiz number. Cleared by reset. */
  h: Record<string, QuizHist>;
  /** Finished quiz runs by id. Cleared by reset. */
  sessions: Record<string, Session>;
  /** Course chapters read {id: first time}. */
  cs: Record<string, number>;
  /** Mappa pages seen {id: first time}. */
  ms: Record<string, number>;
  sv: Record<string, SavedFlag>;
  /** Reported quizzes by number (kept by reset, like saved quizzes). */
  rp: Record<string, Report>;
  /** Class exercise progress by exercise id. Cleared by reset, like h. */
  ex: Record<string, ExMark>;
  prefs: Prefs;
}

/** What the screens read about one quiz: totals over all devices and the latest answer. */
export interface HistEntry { ok: number; ko: number; last: "ok" | "ko"; at: number }

export const DEFAULT_PREFS: PrefValues = { count: 10, onlyVer: true, keepSim: true, theme: "auto", easy: false };

export const defaultState = (): State => ({
  ver: S_VER, epoch: 0, h: {}, sessions: {}, cs: {}, ms: {}, sv: {}, rp: {}, ex: {}, prefs: { ...DEFAULT_PREFS, v: 0, d: "" },
});

/* ---------- order and merge ---------- */

/** JSON with sorted keys: equal values give equal strings whatever the key order. */
function canon(x: unknown): string {
  if (x === null || typeof x !== "object") return JSON.stringify(x);
  if (Array.isArray(x)) return "[" + x.map(canon).join(",") + "]";
  const o = x as Record<string, unknown>;
  return "{" + Object.keys(o).sort().map(k => JSON.stringify(k) + ":" + canon(o[k])).join(",") + "}";
}

/** True when the two values are the same state (key order ignored). */
export const sameState = (a: unknown, b: unknown): boolean => canon(a) === canon(b);

/** The larger of two stamped values: version, then device id, then content. */
export function newer<T extends Stamp>(a: T, b: T): T {
  if (a.v !== b.v) return a.v > b.v ? a : b;
  if (a.d !== b.d) return a.d > b.d ? a : b;
  return canon(a) >= canon(b) ? a : b;
}

const byTime = (x: Session, y: Session) => x.at - y.at || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);

/** The last MAX_SESSIONS sessions, as a record in time order. */
function trimSessions(list: Session[]): Record<string, Session> {
  const out: Record<string, Session> = {};
  for (const x of list.sort(byTime).slice(-MAX_SESSIONS)) out[x.id] = x;
  return out;
}

function mergeHist(a: State["h"], b: State["h"]): State["h"] {
  const out: State["h"] = { ...a };
  for (const [q, y] of Object.entries(b)) {
    const x = out[q];
    if (!x) { out[q] = y; continue; }
    const n: Record<DeviceId, Counts> = { ...x.n };
    for (const [d, c] of Object.entries(y.n)) {
      const p = n[d];
      n[d] = p ? { ok: Math.max(p.ok, c.ok), ko: Math.max(p.ko, c.ko) } : c;
    }
    out[q] = { n, last: newer(x.last, y.last) };
  }
  return out;
}

function mergeSessions(a: State["sessions"], b: State["sessions"]): State["sessions"] {
  const all: Record<string, Session> = { ...a };
  for (const [id, y] of Object.entries(b)) {
    const x = all[id];
    all[id] = x && canon(x) >= canon(y) ? x : y; // same id = same session; content tie-break keeps it symmetric
  }
  return trimSessions(Object.values(all));
}

/** Sets by id: the first time wins. */
function unionMin(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...a };
  for (const [k, t] of Object.entries(b)) out[k] = k in out ? Math.min(out[k], t) : t;
  return out;
}

function mergeFlags<T extends Stamp>(a: Record<string, T>, b: Record<string, T>): Record<string, T> {
  const out = { ...a };
  for (const [k, y] of Object.entries(b)) out[k] = out[k] ? newer(out[k], y) : y;
  return out;
}

/** Union of two copies of S (this device, the server, an imported file). Both must come from migrate().
 *  Idempotent, commutative and associative; the result shares no objects with the inputs. */
export function mergeState(a: State, b: State): State {
  const same = a.epoch === b.epoch, aWins = a.epoch > b.epoch;
  const h = same ? mergeHist(a.h, b.h) : aWins ? a.h : b.h;
  const sessions = same ? mergeSessions(a.sessions, b.sessions) : trimSessions(Object.values(aWins ? a.sessions : b.sessions));
  const ex = same ? mergeFlags(a.ex, b.ex) : aWins ? a.ex : b.ex;
  const out: State = {
    ver: S_VER, epoch: Math.max(a.epoch, b.epoch), h, sessions,
    cs: unionMin(a.cs, b.cs), ms: unionMin(a.ms, b.ms), sv: mergeFlags(a.sv, b.sv), rp: mergeFlags(a.rp, b.rp), ex, prefs: newer(a.prefs, b.prefs),
  };
  return JSON.parse(JSON.stringify(out)) as State;
}

/* ---------- changes made on this device ---------- */

export function recordAnswer(s: State, q: number | string, ok: boolean, d: DeviceId, now: number): void {
  const k = String(q), e = s.h[k], c = e?.n[d] ?? { ok: 0, ko: 0 };
  s.h[k] = {
    n: { ...e?.n, [d]: { ok: c.ok + (ok ? 1 : 0), ko: c.ko + (ok ? 0 : 1) } },
    last: { r: ok ? "ok" : "ko", at: now, v: (e?.last.v ?? 0) + 1, d },
  };
}

export function setSaved(s: State, q: number | string, on: boolean, d: DeviceId): void {
  const k = String(q);
  s.sv[k] = { on, v: (s.sv[k]?.v ?? 0) + 1, d };
}

export function setReport(s: State, q: number | string, k: ReportKind, note: string, d: DeviceId, now: number): void {
  const key = String(q);
  s.rp[key] = { k, note: note.trim().slice(0, NOTE_MAX), at: now, v: (s.rp[key]?.v ?? 0) + 1, d };
}

export function setExercise(s: State, id: string, r: ExResult, d: DeviceId, now: number): void {
  s.ex[id] = { r, at: now, v: (s.ex[id]?.v ?? 0) + 1, d };
}

export function setPrefs(s: State, patch: Partial<PrefValues>, d: DeviceId): void {
  s.prefs = { ...s.prefs, ...patch, v: s.prefs.v + 1, d };
}

export function addSession(s: State, x: NewSession, id: string): void {
  s.sessions = trimSessions([...Object.values(s.sessions), { ...x, id }]);
}

/** Clears answers, sessions and exercise progress on every device (chapters, Mappa, saved quizzes and preferences stay). */
export function resetProgress(s: State): void {
  s.epoch += 1; s.h = {}; s.sessions = {}; s.ex = {};
}

/* ---------- reading ---------- */

export function histView(s: State, q: number | string): HistEntry | undefined {
  const e = s.h[String(q)];
  if (!e) return undefined;
  let ok = 0, ko = 0;
  for (const c of Object.values(e.n)) { ok += c.ok; ko += c.ko; }
  return { ok, ko, last: e.last.r, at: e.last.at };
}

/** Sessions in time order. */
export const sessionList = (s: State): Session[] => Object.values(s.sessions).sort(byTime);

/* ---------- migration and validation ---------- */

type Obj = Record<string, unknown>;
const obj = (x: unknown): Obj => (x && typeof x === "object" && !Array.isArray(x) ? x as Obj : {});
const num = (x: unknown, def = 0): number => (typeof x === "number" && Number.isFinite(x) ? x : def);
const nat = (x: unknown): number => Math.max(0, Math.floor(num(x)));
const str = (x: unknown, def = ""): string => (typeof x === "string" ? x : def);

/** FNV-1a, 32 bit, as 8 hex digits: a stable id for version 1 sessions. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}
export const legacySessionId = (at: number, label: string): string => `legacy-${at}-${hash(label)}`;

function readSession(x: unknown, id?: string): Session | null {
  const o = obj(x);
  if (typeof o.at !== "number" || !Number.isFinite(o.at)) return null;
  const label = str(o.label);
  return {
    id: id || str(o.id) || legacySessionId(o.at, label), at: o.at, label,
    sim: o.sim === "corso" ? "corso" : nat(o.sim),
    n: nat(o.n), g: nat(o.g), w: nat(o.w), b: nat(o.b), pts: num(o.pts), min: nat(o.min),
  };
}

function readPrefs(o: Obj): PrefValues {
  const count = nat(o.count);
  return {
    count: count >= 1 ? count : DEFAULT_PREFS.count,
    onlyVer: typeof o.onlyVer === "boolean" ? o.onlyVer : DEFAULT_PREFS.onlyVer,
    keepSim: typeof o.keepSim === "boolean" ? o.keepSim : DEFAULT_PREFS.keepSim,
    theme: o.theme === "light" || o.theme === "dark" || o.theme === "auto" ? o.theme : DEFAULT_PREFS.theme,
    easy: typeof o.easy === "boolean" ? o.easy : DEFAULT_PREFS.easy,
  };
}

function readTimes(x: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, t] of Object.entries(obj(x))) if (typeof t === "number" && Number.isFinite(t)) out[k] = t;
  return out;
}

/** Any saved copy (version 0, 1 or 2, a file, the server, or a mix written by an old copy of the site)
 *  becomes a valid version 2 state. Never throws; drops only what it cannot read. Returns a new object.
 *  Version 1 → 2 (ARCHITECTURE.md §6): answers and sessions older than `reset` are dropped once,
 *  answers become counters of the device "legacy" with version 1, sessions get an id from time + label,
 *  so the same data converted on two devices merges without doubling. */
export function migrate(raw: unknown): State {
  const o = obj(raw), reset = num(o.reset), s = defaultState();
  s.epoch = nat(o.epoch);
  for (const [q, x] of Object.entries(obj(o.h))) {
    const e = obj(x);
    if ("n" in e && "last" in e) { // version 2
      const n: Record<DeviceId, Counts> = {};
      for (const [d, c] of Object.entries(obj(e.n))) n[d] = { ok: nat(obj(c).ok), ko: nat(obj(c).ko) };
      const l = obj(e.last);
      s.h[q] = { n, last: { r: l.r === "ko" ? "ko" : "ok", at: num(l.at), v: nat(l.v), d: str(l.d) } };
    } else { // version 1
      const at = num(e.at);
      if (at < reset) continue;
      s.h[q] = { n: { [LEGACY]: { ok: nat(e.ok), ko: nat(e.ko) } }, last: { r: e.last === "ko" ? "ko" : "ok", at, v: 1, d: LEGACY } };
    }
  }
  const list: Session[] = [];
  if (Array.isArray(o.sessions)) {
    for (const x of o.sessions) { const y = readSession(x); if (y && y.at >= reset) list.push(y); }
  } else {
    for (const [id, x] of Object.entries(obj(o.sessions))) { const y = readSession(x, id); if (y) list.push(y); }
  }
  s.sessions = trimSessions(list);
  s.cs = readTimes(o.cs);
  s.ms = readTimes(o.ms);
  for (const [q, x] of Object.entries(obj(o.sv))) {
    const e = obj(x);
    s.sv[q] = typeof e.v === "number" ? { on: !!e.on, v: nat(e.v), d: str(e.d) } : { on: !!e.on, v: 1, d: LEGACY };
  }
  for (const [q, x] of Object.entries(obj(o.rp))) {
    const e = obj(x);
    s.rp[q] = { k: e.k === "err" || e.k === "unclear" ? e.k : "", note: str(e.note).slice(0, NOTE_MAX), at: num(e.at), v: nat(e.v), d: str(e.d) };
  }
  for (const [id, x] of Object.entries(obj(o.ex))) {
    const e = obj(x);
    s.ex[id] = { r: e.r === "solo" || e.r === "aiuto" || e.r === "rifare" ? e.r : "", at: num(e.at), v: nat(e.v), d: str(e.d) };
  }
  const p = obj(o.prefs);
  if (typeof p.v === "number") s.prefs = { ...readPrefs(p), v: nat(p.v), d: str(p.d) };
  else if (["count", "onlyVer", "keepSim", "theme"].some(k => k in o)) s.prefs = { ...readPrefs(o), v: 1, d: LEGACY };
  return s;
}
