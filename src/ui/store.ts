// The app's store (src/store/store.ts) wired to the page: sync line, redraw on data from
// another device, lifecycle events. Same names as before for the screens, __qz and the tests.
import { histView, sessionList, type ExResult, type HistEntry, type NewSession, type PrefValues, type Report, type ReportKind, type Session } from "../../shared/state";
import type { Quiz } from "../../shared/content-types";
import { createStore } from "../store/store";
import { claudeRemote } from "../store/claude-remote";
import type { SyncStatus } from "../store/remote";
import { pool as poolOf } from "../core/pool";
import { challengePick as pickChallenge } from "../core/challenge";
import { QUIZ } from "./data";
import { $ } from "./dom";
import { renderHome } from "./home";
import { SUBJECT } from "./subject";

export const KEY = SUBJECT.storageKey;
const SYNC_TEXT: Record<SyncStatus, string> = {
  local: "Progressi salvati solo su questo dispositivo.",
  login: "Progressi salvati solo su questo dispositivo (accedi a claude.ai per sincronizzarli).",
  connecting: "Sincronizzazione in corso…",
  synced: "Progressi sincronizzati su tutti i tuoi dispositivi.",
  unreachable: "Server non raggiungibile per ora, i progressi restano salvati su questo dispositivo.",
  failed: "Sincronizzazione non riuscita, i progressi restano salvati su questo dispositivo.",
  unavailable: "Sincronizzazione non disponibile, i progressi restano salvati su questo dispositivo.",
};
function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }
export function setSync(s: SyncStatus): void { const el = $("syncNote"); if (el) el.textContent = SYNC_TEXT[s]; }

export const store = createStore({
  storage: safeStorage(), key: KEY, deviceKey: "quizReti.device", // one device id for every subject
  onStatus: setSync,
  onChange: () => { if (!$("home").hidden) { renderHome(); document.dispatchEvent(new Event("themesync")); } },
});
export const S = store.S;
export const save = (): void => store.save();

// Reading
export const pool = (extra?: (q: Quiz) => boolean): Quiz[] => poolOf(QUIZ, S.prefs, extra);
export const hist = (n: number): HistEntry | undefined => histView(S, n);
export const isSaved = (n: number): boolean => !!S.sv[n]?.on;
/** The active report on a quiz, if any. */
export const reportOf = (n: number): Report | undefined => (S.rp[n]?.k ? S.rp[n] : undefined);
/** Result marked on a class exercise ("" when none). */
export const exMark = (id: string): ExResult => S.ex[id]?.r ?? "";
export const sessions = (): Session[] => sessionList(S);
export const challengePick = (all: readonly Quiz[], k: number) => pickChallenge(all, k, hist);
export const isWrongNow = (n: number): boolean => { const h = hist(n); return !!h && h.last === "ko"; };

// Changes
export const setPref = (patch: Partial<PrefValues>): void => store.setPref(patch);
export const markSaved = (n: number, on: boolean): void => store.markSaved(n, on);
export const markExercise = (id: string, r: ExResult): void => store.markExercise(id, r);
export const report = (n: number, k: ReportKind, note: string): void => store.report(n, k, note);
export const recordOne = (n: number, ok: boolean): void => store.recordOne(n, ok);
export const addRun = (x: NewSession): void => store.addRun(x);
export const resetAll = (): void => store.resetAll();
export const markSeen = (set: "cs" | "ms", id: string): void => store.markSeen(set, id);
export const mergeIn = (other: unknown): void => store.mergeIn(other);

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initStore() {
  store.load();
  store.attach(document, window);
  setTimeout(() => { void store.connect(claudeRemote(window.claude, 10000, SUBJECT.remoteDoc)); }, 0);
}
