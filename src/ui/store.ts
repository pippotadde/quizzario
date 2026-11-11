// Saved state S, local save and sync with the claude.ai database (moves to src/store/ in step 3.2).
import { S_VER, migrate, mergeState, type HistEntry, type State } from "../../shared/state";
import type { Quiz } from "../../shared/content-types";
import type { DocRef } from "./globals";
import { pool as poolOf } from "../core/pool";
import { challengePick as pickChallenge } from "../core/challenge";
import { QUIZ } from "./data";
import { $ } from "./dom";
import { renderHome } from "./home";

export const KEY = "quizReti.v1";
export const S: State = { h: {}, count: 10, onlyVer: true, keepSim: true, theme: "auto", sessions: [], cs: {}, ver: S_VER };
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
export const save = (): void => { S.u = Date.now(); saveLocal(); if (REMOTE) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 800); } };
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
      const remote = (snap.exists ? (snap.data() || {}) : {}) as Partial<State>;
      const before = JSON.stringify(S);
      Object.assign(S, mergeState(S, remote)); saveLocal();
      const changedLocal = JSON.stringify(S) !== before;
      if (first) { first = false; REMOTE = ref; if (JSON.stringify(remote) !== JSON.stringify(S)) push(); else setSync("Progressi sincronizzati su tutti i tuoi dispositivi."); }
      else setSync("Progressi sincronizzati su tutti i tuoi dispositivi.");
      if (changedLocal && !$("home").hidden) { renderHome(); document.dispatchEvent(new Event("themesync")); }
    }, () => { clearTimeout(timer); setSync("Sincronizzazione non disponibile, i progressi restano salvati su questo dispositivo."); });
  } catch (e) { setSync("Progressi salvati solo su questo dispositivo."); }
}
// Bridges: same names and signatures as before (used by the app, __qz and the tests).
export const pool = (extra?: (q: Quiz) => boolean): Quiz[] => poolOf(QUIZ, S, extra);
export const hist = (n: number): HistEntry | undefined => S.h[n];
export const isSaved = (n: number): boolean => !!(S.sv && S.sv[n] && S.sv[n].on);
/* ---------- modalità sfida ---------- */
export const challengePick = (all: readonly Quiz[], k: number) => pickChallenge(all, k, hist);
export const isWrongNow = (n: number): boolean => { const h = hist(n); return !!h && h.last === "ko"; };


/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initStore() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) Object.assign(S, s); } catch (e) {}
  migrate(S);
  setTimeout(connectSync, 0);
}
