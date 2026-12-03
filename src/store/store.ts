// The only owner of the saved state S (ARCHITECTURE.md §5): memory + localStorage at once,
// the remote copy 800 ms after the last change, and right away when the page is hidden or closed.
// No DOM here except the two lifecycle events, so it runs in unit tests with a fake Remote.
import {
  addSession, defaultState, mergeState, migrate, recordAnswer, resetProgress, sameState, setExercise, setPrefs, setReport, setSaved,
  type ExResult, type NewSession, type PrefValues, type ReportKind, type State,
} from "../../shared/state";
import type { Remote, SyncStatus } from "./remote";

type KV = Pick<Storage, "getItem" | "setItem">;

export interface StoreOptions {
  /** localStorage, or null when it is not available. */
  storage: KV | null;
  key: string;
  /** Key of this browser's device id, kept outside S so it is never copied to other devices. */
  deviceKey: string;
  delay?: number;
  now?: () => number;
  randomId?: () => string;
  onStatus?: (s: SyncStatus) => void;
  /** S changed because of data from elsewhere (another device). */
  onChange?: () => void;
}

export function randomId(): string {
  const b = new Uint8Array(9); crypto.getRandomValues(b);
  return Array.from(b, x => (x % 36).toString(36)).join("");
}

export function createStore(o: StoreOptions) {
  const delay = o.delay ?? 800, now = o.now ?? Date.now, newId = o.randomId ?? randomId;
  const status = (s: SyncStatus) => { if (o.onStatus) o.onStatus(s); };
  const S: State = defaultState();
  let device = "", remote: Remote | null = null, ready = false;
  let timer: ReturnType<typeof setTimeout> | undefined, pushing = false, again = false;
  /** Logout in progress (web build): nothing is written to localStorage or sent, see suspend(). */
  let suspended = false;
  /** Local changes made so far, and how many of them were last handed to the remote. */
  let changes = 0, sent = 0;

  /** Replaces the content of S, keeping the object every module imported. */
  function adopt(next: State): void {
    for (const k of Object.keys(S)) delete (S as unknown as Record<string, unknown>)[k];
    Object.assign(S, next);
  }
  function saveLocal(): void { if (suspended) return; try { if (o.storage) o.storage.setItem(o.key, JSON.stringify(S)); } catch (e) { /* full or blocked: memory only */ } }

  function load(): void {
    try { device = (o.storage && o.storage.getItem(o.deviceKey)) || ""; } catch (e) { device = ""; }
    if (!device) { device = newId(); try { if (o.storage) o.storage.setItem(o.deviceKey, device); } catch (e) { /* this session only */ } }
    let saved: unknown;
    try { saved = JSON.parse((o.storage && o.storage.getItem(o.key)) || "null"); } catch (e) { saved = null; }
    adopt(migrate(saved));
  }

  async function push(): Promise<void> {
    if (!ready || !remote || suspended) return;
    if (pushing) { again = true; return; }
    pushing = true;
    const n = changes;
    try { await remote.push(S); sent = Math.max(sent, n); status("synced"); } catch (e) { status("failed"); }
    pushing = false;
    if (again) { again = false; void push(); }
  }

  /** Push after `delay` ms without other changes. */
  function schedule(): void { clearTimeout(timer); timer = setTimeout(() => { void push(); }, delay); }

  /** Every local change: localStorage now, the remote later. */
  function save(): void {
    changes++;
    saveLocal();
    if (ready) schedule();
  }

  /** Page hidden or closing: send what is not sent yet, once even if both events arrive. */
  function flush(): void {
    if (!ready || !remote || suspended || sent >= changes) return;
    clearTimeout(timer);
    sent = changes;
    remote.flush(S);
  }

  function onRemote(raw: unknown): void {
    if (suspended) return; // e.g. the answer to a push that was in flight when logout began
    const theirs = migrate(raw), before = JSON.parse(JSON.stringify(S)) as State;
    adopt(mergeState(S, theirs)); saveLocal();
    const behind = !sameState(theirs, S); // the server copy lacks something we have
    if (!ready) {
      ready = true;
      if (behind) void push(); else { sent = changes; status("synced"); }
    } else if (behind) schedule(); // e.g. a device that was behind overwrote it: put the union back
    else status("synced");
    if (!sameState(S, before) && o.onChange) o.onChange();
  }

  async function connect(r: Remote): Promise<void> {
    remote = r;
    try { await r.connect(onRemote, status); } catch (e) { status("local"); }
  }

  /** Sends on visibilitychange (hidden) and pagehide; never unload (it breaks the back/forward cache). */
  function attach(doc: Pick<Document, "addEventListener" | "visibilityState">, win: Pick<Window, "addEventListener">): void {
    doc.addEventListener("visibilitychange", () => { if (doc.visibilityState === "hidden") flush(); });
    win.addEventListener("pagehide", flush);
  }

  return {
    S, load, save, flush, connect, attach,
    get device() { return device; },
    /** Logout began: cancels the scheduled push; from now on nothing reaches localStorage or the remote,
     *  so a late answer cannot write the data back after logout cleared them. */
    suspend(): void { suspended = true; clearTimeout(timer); },
    /** Logout did not happen (cancelled or failed): saves and sends again what changed meanwhile. */
    resume(): void {
      if (!suspended) return;
      suspended = false;
      saveLocal();
      if (ready && changes > sent) schedule();
    },
    /** For tests: local changes not yet handed to the remote. */
    get unsent() { return changes - sent; },
    setPref(patch: Partial<PrefValues>): void { setPrefs(S, patch, device); save(); },
    report(n: number, k: ReportKind, note: string): void { setReport(S, n, k, note, device, now()); save(); },
    markExercise(id: string, r: ExResult): void { setExercise(S, id, r, device, now()); save(); },
    markSaved(n: number, on: boolean): void { setSaved(S, n, on, device); save(); },
    /** Records one answer; the caller saves. */
    recordOne(n: number, ok: boolean): void { recordAnswer(S, n, ok, device, now()); },
    addRun(x: NewSession): void { addSession(S, x, device + "-" + newId()); save(); },
    resetAll(): void { resetProgress(S); save(); },
    /** First time a chapter or a Mappa page is seen. */
    markSeen(set: "cs" | "ms", id: string): void { if (!S[set][id]) { S[set][id] = now(); save(); } },
    /** Merges another copy (an imported file): never overwrites. */
    mergeIn(other: unknown): void { adopt(mergeState(S, migrate(other))); save(); },
  };
}
export type Store = ReturnType<typeof createStore>;
