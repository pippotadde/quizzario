// Saved state S, local save and sync with the claude.ai database (moves to src/store/ in step 3.2).
// Every change to S goes through the functions below, which stamp it with this device's id.
import {
  addSession, defaultState, histView, mergeState, migrate, recordAnswer, resetProgress, sameState, sessionList, setPrefs, setSaved,
  type HistEntry, type NewSession, type PrefValues, type Session, type State,
} from "../../shared/state";
import type { Quiz } from "../../shared/content-types";
import type { DocRef } from "./globals";
import { pool as poolOf } from "../core/pool";
import { challengePick as pickChallenge } from "../core/challenge";
import { QUIZ } from "./data";
import { $ } from "./dom";
import { renderHome } from "./home";

export const KEY = "quizReti.v1";
const DEVICE_KEY = "quizReti.device";
export const S: State = defaultState();
/** Random id of this browser, kept outside S so it is never copied to other devices. */
export let DEVICE = "";
function randomId(): string {
  const b = new Uint8Array(9); crypto.getRandomValues(b);
  return Array.from(b, x => (x % 36).toString(36)).join("");
}
function loadDevice(): string {
  try { const d = localStorage.getItem(DEVICE_KEY); if (d) return d; } catch (e) {}
  const d = randomId();
  try { localStorage.setItem(DEVICE_KEY, d); } catch (e) {}
  return d;
}
/** Replaces the content of S, keeping the object every module imported. */
function adopt(next: State): void {
  for (const k of Object.keys(S)) delete (S as unknown as Record<string, unknown>)[k];
  Object.assign(S, next);
}
export const saveLocal = (): void => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
/* ---------- sync tra dispositivi ---------- */
let REMOTE: DocRef | null = null, pushTimer: ReturnType<typeof setTimeout> | undefined, pushing = false, pushAgain = false;
export function setSync(t: string): void { const el = $("syncNote"); if (el) el.textContent = t; }
export async function push(): Promise<void> {
  if (!REMOTE) return;
  if (pushing) { pushAgain = true; return; }
  pushing = true;
  try { await REMOTE.set(JSON.parse(JSON.stringify(S))); setSync("Progressi sincronizzati su tutti i tuoi dispositivi."); }
  catch (e) { setSync("Sincronizzazione non riuscita, i progressi restano salvati su questo dispositivo."); }
  pushing = false;
  if (pushAgain) { pushAgain = false; push(); }
}
export const save = (): void => { saveLocal(); if (REMOTE) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 800); } };
export async function connectSync(): Promise<void> {
  try {
    if (!window.claude || !window.claude.use) { setSync("Progressi salvati solo su questo dispositivo."); return; }
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    const id = user && await user.id();
    if (!db || !id) { setSync("Progressi salvati solo su questo dispositivo (accedi a claude.ai per sincronizzarli)."); return; }
    // Document paths need an even number of segments: data/users/<id>/<doc>.
    const ref = db.doc("data/users/" + id + "/quizRetiProgress");
    setSync("Sincronizzazione in corso…");
    let first = true;
    const timer = setTimeout(() => setSync("Server non raggiungibile per ora, i progressi restano salvati su questo dispositivo."), 10000);
    ref.onSnapshot(snap => {
      if (!snap.metadata || !snap.metadata.fromCache) clearTimeout(timer);
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      const remote = migrate(snap.exists ? snap.data() : null);
      const before = JSON.parse(JSON.stringify(S)) as State;
      adopt(mergeState(S, remote)); saveLocal();
      const changedLocal = !sameState(S, before);
      if (first) { first = false; REMOTE = ref; if (!sameState(remote, S)) push(); else setSync("Progressi sincronizzati su tutti i tuoi dispositivi."); }
      else setSync("Progressi sincronizzati su tutti i tuoi dispositivi.");
      if (changedLocal && !$("home").hidden) { renderHome(); document.dispatchEvent(new Event("themesync")); }
    }, () => { clearTimeout(timer); setSync("Sincronizzazione non disponibile, i progressi restano salvati su questo dispositivo."); });
  } catch (e) { setSync("Progressi salvati solo su questo dispositivo."); }
}
// Bridges: same names and signatures as before (used by the app, __qz and the tests).
export const pool = (extra?: (q: Quiz) => boolean): Quiz[] => poolOf(QUIZ, S.prefs, extra);
export const hist = (n: number): HistEntry | undefined => histView(S, n);
export const isSaved = (n: number): boolean => !!S.sv[n]?.on;
export const sessions = (): Session[] => sessionList(S);
/* ---------- changes (each one followed by save()) ---------- */
export const setPref = (patch: Partial<PrefValues>): void => { setPrefs(S, patch, DEVICE); save(); };
export const markSaved = (n: number, on: boolean): void => { setSaved(S, n, on, DEVICE); save(); };
/** Records one answer; the caller saves. */
export const recordOne = (n: number, ok: boolean): void => recordAnswer(S, n, ok, DEVICE, Date.now());
export const addRun = (x: NewSession): void => { addSession(S, x, DEVICE + "-" + randomId()); save(); };
export const resetAll = (): void => { resetProgress(S); save(); };
/** First time a chapter or a Mappa page is seen. */
export function markSeen(set: "cs" | "ms", id: string): void { if (!S[set][id]) { S[set][id] = Date.now(); save(); } }
/** Merges another copy (an imported file): never overwrites. */
export const mergeIn = (other: unknown): void => { adopt(mergeState(S, migrate(other))); save(); };
/* ---------- modalità sfida ---------- */
export const challengePick = (all: readonly Quiz[], k: number) => pickChallenge(all, k, hist);
export const isWrongNow = (n: number): boolean => { const h = hist(n); return !!h && h.last === "ko"; };


/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initStore() {
  DEVICE = loadDevice();
  let saved: unknown = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  adopt(migrate(saved));
  setTimeout(connectSync, 0);
}
