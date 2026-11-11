// Saved state S, version 1 (unchanged by the conversion; v2 comes in step 3.1).
// Stored in localStorage "quizReti.v1" and in the claude.ai document data/users/<id>/quizRetiProgress.

export const S_VER = 1;

export interface HistEntry {
  ok: number;
  ko: number;
  last: "ok" | "ko";
  /** Time of the last answer (ms). */
  at: number;
}

export interface Session {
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

/** A quiz marked "da rivedere". */
export interface SavedEntry {
  on: boolean | number;
  at?: number;
}

export type Theme = "auto" | "light" | "dark";

export interface State {
  /** Answers by quiz number. */
  h: Record<string, HistEntry>;
  sv?: Record<string, SavedEntry>;
  /** Mappa pages seen {id: time}. */
  ms?: Record<string, number>;
  /** Course chapters read {id: time}. */
  cs: Record<string, number>;
  sessions: Session[];
  /** Time of the last reset: older answers and sessions are dropped when merging. */
  reset?: number;
  /** Time of the last local change (picks whose preferences win). */
  u?: number;
  ver: number;
  count: number;
  onlyVer: boolean;
  keepSim: boolean;
  theme: Theme;
}

export const defaultState = (): State => ({
  h: {}, count: 10, onlyVer: true, keepSim: true, theme: "auto", sessions: [], cs: {}, ver: S_VER,
});

/* Migrations of S. Every format change bumps S_VER and adds a step here.
   v0 -> v1: adds ver and cs (course chapters read, {id: timestamp}). Old data stays valid.
   Mutates and returns its argument, as the app has always done. */
export function migrate<T extends object>(s: T | null | undefined): T & { ver: number; cs: Record<string, number> } {
  const o = (s || {}) as T & { ver?: number; cs?: unknown };
  if (!o.ver) o.ver = 1;
  if (!o.cs || typeof o.cs !== "object") o.cs = {};
  return o as T & { ver: number; cs: Record<string, number> };
}

type Prefs = "count" | "onlyVer" | "keepSim" | "theme";
export type Merged = Omit<State, Prefs> & Partial<Pick<State, Prefs>> & { reset: number; u: number };

/** Union of two copies of S (this device and the server). Newest answer per quiz wins;
 *  sessions are de-duplicated by time and label; preferences come from the copy changed last. */
export function mergeState(a: Partial<State>, b: Partial<State>): Merged {
  const reset = Math.max(a.reset || 0, b.reset || 0);
  const h: Record<string, HistEntry> = {};
  for (const src of [a.h || {}, b.h || {}]) for (const [n, e] of Object.entries(src)) {
    if (!e || (e.at || 0) < reset) continue;
    if (!h[n] || (e.at || 0) > (h[n].at || 0)) h[n] = e;
  }
  const seen = new Set<string>(), sessions: Session[] = [];
  for (const x of (a.sessions || []).concat(b.sessions || [])) {
    if (!x || (x.at || 0) < reset) continue;
    const k = x.at + "|" + x.label; if (seen.has(k)) continue; seen.add(k); sessions.push(x);
  }
  sessions.sort((x, y) => x.at - y.at);
  const sv: Record<string, SavedEntry> = {};
  for (const src of [a.sv || {}, b.sv || {}]) for (const [n, e] of Object.entries(src)) {
    if (e && (!sv[n] || (e.at || 0) > (sv[n].at || 0))) sv[n] = e;
  }
  const pref = (b.u || 0) > (a.u || 0) ? b : a;
  const ms: Record<string, number> = Object.assign({}, a.ms || {}); for (const [k, t] of Object.entries(b.ms || {})) ms[k] = Math.max(ms[k] || 0, t || 0);
  const cs: Record<string, number> = Object.assign({}, a.cs || {}); for (const [k, t] of Object.entries(b.cs || {})) cs[k] = Math.max(cs[k] || 0, t || 0);
  return { h, sv, ms, cs, ver: Math.max(a.ver || 0, b.ver || 0, S_VER), sessions: sessions.slice(-200), reset, u: Math.max(a.u || 0, b.u || 0),
    count: pref.count ?? a.count, onlyVer: pref.onlyVer ?? a.onlyVer, keepSim: pref.keepSim ?? a.keepSim, theme: pref.theme ?? a.theme };
}
